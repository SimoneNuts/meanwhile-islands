// There is no list of inventions here. There is matter, with properties, and there are hands that try things.
// A stone is hard. Dry grass burns. Two hard stones make a spark. If someone strikes them next to the grass, that is fire:
// nobody wrote "they discover fire" anywhere, and a people can live and die without ever finding it.
//
// Four ideas keep it going:
// 1. What is made becomes something to make things with.
// 2. Needs are not fixed. What was beautiful gets boring, and every useful thing makes someone want it a little different.
// 3. Some pairs of substances, heated together, become a new one. Which pairs, and what comes out, depends on the world
//    and on the dice: there is no table of it, not even here.
// 4. Things are forgotten, taught, copied from ruins, and carried by boat.

// only for scripts/novelty.mjs, which needs to see what happens without them
export const SWITCH = { needs: true, chemistry: true };
const cl = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
const hash = (s) => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
  return (h ^ (h >>> 15)) >>> 0;
};
const unit = (s) => hash(s) / 4294967296;

// ---------- what the islands are made of: [shape, colour, properties, where it can be found] ----------
const RAW = {
  stone: ['rock', '#b9b2a6', { hard: 0.8, heavy: 0.6, flat: 0.35 }],
  flint: ['rock', '#7c7a80', { hard: 0.95, heavy: 0.4, sharp: 0.2, spark: 0.8 }],
  branch: ['stick', '#a9805c', { long: 0.7, strong: 0.5, burn: 0.6, float: 0.6, hard: 0.4 }, (w) => w.tree > 0.15],
  log: [
    'log',
    '#9a7350',
    { long: 0.8, heavy: 0.8, float: 0.8, burn: 0.5, strong: 0.7, hard: 0.4, big: 0.8 },
    (w) => w.tree > 0.35,
  ],
  'dry grass': ['bundle', '#d9c27e', { burn: 0.95, bend: 0.75, long: 0.5, warm: 0.4, strong: 0.2 }, (w) => w.fern > 0.2],
  vine: ['rope', '#7f9a5c', { bend: 0.9, long: 0.9, strong: 0.6, burn: 0.5 }, (w) => w.fern > 0.35],
  clay: ['lump', '#b9785a', { soft: 0.9, heavy: 0.4, stick: 0.6, leak: 0.5 }, (w) => !!w.geo.riv || w.geo.b !== 'desert'],
  shell: ['shell', '#f0d3c6', { hard: 0.5, hold: 0.5, shine: 0.5, sound: 0.3 }],
  sand: ['heap', '#ecd9a8', { grain: 0.9, melt: 1.3, heavy: 0.4 }],
  bone: ['stick', '#efe6d0', { hard: 0.65, long: 0.45, strong: 0.55 }, (w) => w.dead.length > 1],
  hide: [
    'sheet',
    '#c79a72',
    { bend: 0.8, cover: 0.65, warm: 0.8, strong: 0.6 },
    (w) => w.L.some((l) => l.g.land > 0.5 && l.g.fur > 0.3),
  ],
  resin: ['lump', '#d99a3f', { stick: 0.9, burn: 0.8, shine: 0.4, clear: 0.3 }, (w) => w.tree > 0.4],
  seeds: ['heap', '#c9a35a', { grow: 0.9, food: 0.3, grain: 0.3, sound: 0.2 }, (w) => w.fern > 0.4],
  acorns: ['heap', '#9c7444', { grow: 0.7, tree: 1, food: 0.2, hard: 0.2 }, (w) => w.tree > 0.5],
  berries: ['heap', '#c0506a', { food: 0.5, mark: 0.7 }, (w) => w.flow > 0.3],
  leaf: ['sheet', '#86a860', { flat: 0.7, cover: 0.45, bend: 0.6, float: 0.4 }, (w) => w.tree > 0.2],
  reed: [
    'tube',
    '#b7b06a',
    { long: 0.6, hold: 0.25, sound: 0.45, float: 0.7, bend: 0.65, strong: 0.35 },
    (w) => !!w.geo.riv && w.fern > 0.3,
  ],
  feather: ['sheet', '#dfe5ea', { warm: 0.6, long: 0.3, bend: 0.5, mark: 0.2 }, (w) => w.flow > 0.2],
  salt: ['heap', '#f2f2ee', { grain: 0.6, shine: 0.3 }],
  'green stone': ['rock', '#6f9d84', { hard: 0.6, heavy: 0.8, melt: 1.5, metal: 1 }, (w) => !!w.geo.hill],
  'black stone': [
    'rock',
    '#4d4b57',
    { hard: 0.6, heavy: 0.9, pull: 0.7, melt: 1.9, metal: 1 },
    (w) => !!w.geo.hill && w.geo.k % 3 !== 1,
  ],
};

// ---------- what a thing is good for ----------
// each need: how well something answers it, how much it is felt, what people say about it
const NEEDS = {
  cut: [(p) => p.sharp * (0.7 + p.long * 0.3), () => 1, 'It cuts what teeth cannot.'],
  dark: [(p) => p.glow * (p.hold > 0.3 ? 1.2 : 0.9), () => 0.8, 'The evenings are longer now.'],
  cold: [
    (p) => Math.max(p.hot * 0.8, p.cover > 0.3 ? p.warm * (0.3 + p.cover) : 0),
    (w) => 0.5 + cl(-w.T) * 1.5,
    'Nobody is cold any more.',
  ],
  rain: [
    (p) => (p.big > 0.5 && p.cover > 0.5 ? p.cover * 0.55 + p.tall * 0.35 + p.strong * 0.35 - p.leak * 0.2 : 0),
    () => 1,
    'It stays dry inside.',
  ],
  hunger: [(p) => p.food, () => 0.8, 'It tastes better than it looks.'],
  carry: [(p) => p.hold * (0.5 + p.strong * 0.5), () => 0.8, 'It holds more than two hands.'],
  water: [(p) => p.hold * p.hard * (1 - p.leak), () => 0.8, 'Water stays in it.'],
  sea: [(p) => (p.big > 0.6 ? p.float * p.hold : 0), (w, t) => 0.4 + t.sea * 1.6, 'It floats, even with someone in it.'],
  span: [
    (p) => (p.big > 0.4 && p.hard > 0.3 && p.bend < 0.5 ? p.long * p.strong * (0.2 + p.flat) : 0),
    (w) => (w.geo.br ? 1 : 0.1),
    'You can walk across it.',
  ],
  reach: [(p) => p.tall, () => 0.5, 'From the top you can see further.'],
  load: [(p) => p.turn * p.strong, () => 0.6, 'Heavy things follow you, if you pull.'],
  wind: [(p) => p.work, (w, t) => 0.4 + t.soil, 'The wind does the work.'],
  words: [(p) => p.writ, () => 0.7, 'Whoever was not there can know it too.'],
  call: [(p) => (p.sound > 0.56 ? p.sound : 0), () => 0.6, 'You can hear it from the other side of the island.'],
  beauty: [
    (p) => p.shine * 0.7 + p.clear * 0.35 + p.mark * 0.25 + p.sound * 0.15,
    () => 0.45,
    'It is not for anything. They all want one.',
  ],
  far: [(p) => p.far, () => 0.6, 'Look through it, and far away is here.'],
  way: [
    (p) => (p.metal > 0.5 && p.long > 0.5 && p.big < 0.5 ? p.pull * (0.4 + p.long) : 0),
    (w, t) => 0.2 + t.sea * 0.6,
    'It always points the same way.',
  ],
  home: [
    (p) => (p.cover > 0.6 && p.tall > 0.6 && p.strong > 0.3 && p.big > 0.6 ? 0.6 + p.warm * 0.4 : 0),
    (w) => 0.8 + cl(-w.T),
    'Now there is an inside and an outside.',
  ],
  lamp: [(p) => (p.hold > 0.4 ? p.glow : 0), () => 0.7, 'They can take the light with them.'],
  wall: [(p) => (p.wall || 0) * p.strong, () => 0.6, 'It will still be there after them.'],
  beacon: [(p) => (p.tall > 0.8 ? p.glow : 0), (w, t) => 0.2 + t.sea * 0.7, 'Whoever is out at sea knows where home is.'],
  farm: [(p) => p.farm || 0, () => 0.9, 'They have understood that you only need to wait.'],
  grove: [(p) => p.grove || 0, () => 0.6, 'Whoever comes next will eat from it.'],
  fly: [(p) => p.rise, (w, t) => 0.3 + t.sky, 'It wants to go up.'],
  sky: [(p) => p.thrust, (w, t) => 0.3 + t.sky, 'It leaves the ground with a roar.'],
};
const KEYS = Object.keys(NEEDS);
// what the rest of the world understands of all this: a people "has boats" when something of theirs floats well enough, and so on
const MEANS = {
  fire: (b) => b.hot >= 0.9,
  tools: (b) => b.cut >= 0.6,
  tent: (b) => b.rain >= 0.5,
  hut: (b, S) => b.home >= 0.6 && S.tools,
  field: (b) => b.farm >= 1,
  boats: (b) => b.sea >= 0.5,
  crossing: (b) => b.span >= 0.6,
  orchard: (b) => b.grove >= 1,
  lanterns: (b, S) => b.lamp >= 0.45 && S.fire,
  mill: (b, S) => b.wind >= 0.45 && S.field,
  masonry: (b) => b.wall >= 0.8,
  writing: (b) => b.words >= 0.45,
  market: (b, S, c) => S.field && c.pop > 24 && c.made >= 14,
  tower: (b, S) => b.reach >= 0.9 && b.call >= 0.9 && S.masonry,
  lighthouse: (b, S) => b.beacon >= 0.6 && S.masonry && S.boats,
  festival: (b, S, c) => b.call >= 0.8 && c.pop > 18,
  stars: (b) => b.far >= 0.6,
  flight: (b) => b.fly >= 0.6,
  rocket: (b) => b.sky >= 1,
};

// ---------- things ----------
const P0 = {};
for (const k of 'hard sharp heavy long flat bend hold float burn hot glow stick strong food sound warm cover turn clear rise shine grow tree mark pull soft big tall leak grain melt metal spark work writ far thrust'.split(
  ' ',
))
  P0[k] = 0;
const raws = {};
const raw = (k) =>
  (raws[k] ??= { key: k, name: k, raw: 1, form: RAW[k][0], col: RAW[k][1], p: { ...P0, ...RAW[k][2] }, deep: 0 });
// something from elsewhere, brought by the sea or written by the AI: properties and a name, the rest is up to them
export const strange = (name, col, p) => ({
  key: name,
  name,
  raw: 1,
  form: p.soft > 0.5 ? 'lump' : p.grain > 0.5 ? 'heap' : p.bend > 0.5 ? 'sheet' : 'rock',
  col,
  p,
  deep: 0,
});
const make = (act, parts, form, col, p, name) => ({
  key:
    `${act}(${parts.map((t) => t.key).join()})`.length > 90
      ? `${act}#${hash(parts.map((t) => t.key).join()).toString(36)}`
      : `${act}(${parts.map((t) => t.key).join()})`,
  act,
  parts,
  form,
  col,
  p: { ...P0, ...p },
  name,
  deep: 1 + Math.max(...parts.map((t) => t.deep)),
});
const both = (a, b) => {
  const p = {};
  for (const k in P0) p[k] = Math.max(a[k], b[k]);
  return p;
};
const mix = (a, b, u) => {
  const f = (i) => parseInt(a.slice(i, i + 2), 16) * (1 - u) + parseInt(b.slice(i, i + 2), 16) * u;
  return '#' + [1, 3, 5].map((i) => Math.round(f(i)).toString(16).padStart(2, '0')).join('');
};
const A = (n) =>
  /^(the|two|some|a|an) /.test(n) || /s$|grass|clay|sand|salt|resin|leather|^woven|^melted|^burnt|^cooked/.test(n)
    ? n
    : (/^[aeiou]/.test(n) ? 'an ' : 'a ') + n;
const FIRE = (how, parts) => ({ ...make('fire', parts, 'fire', '#f0a04b', { hot: 1, glow: 0.8 }, 'fire'), key: 'fire', how });

// ---------- what hands can do. Each gives back a thing, or nothing: most attempts give nothing ----------
// t: {r, pick, tool, cord, heat, glue, near}: chance, and what is lying around
const ACTS = {
  strike(a, b, t) {
    if (a.p.hard < 0.5 || b.p.hard < 0.5 || a.p.soft > 0.3 || a.p.sharp > 0.45) return;
    if (Math.max(a.p.spark, b.p.spark) > 0.5 && t.near((o) => o.p.burn > 0.85) && t.r() < 0.5)
      return FIRE('Two stones, a spark, and dry grass too close. Nobody meant to.', [a, b]);
    if (a.p.big > 0.5 || a.act === 'strike' || a.p.hold > 0.5) return;
    return make(
      'strike',
      [a],
      'blade',
      a.col,
      {
        hard: a.p.hard,
        sharp: 0.3 + a.p.hard * 0.5 + a.p.sharp * 0.5,
        heavy: a.p.heavy * 0.4,
        long: 0.2,
        strong: a.p.strong * 0.6,
        shine: a.p.shine,
        clear: a.p.clear,
        metal: a.p.metal,
        pull: a.p.pull,
      },
      `sharp piece of ${a.name}`,
    );
  },
  rub(a, b, t) {
    if (a.p.burn > 0.45 && b.p.burn > 0.45 && a.p.hard > 0.3 && b.p.hard > 0.3 && a.p.big < 0.5)
      return t.r() < 0.25 ? FIRE('Someone rubbed two sticks together for a whole evening, to win a bet.', [a, b]) : undefined;
    if (b.p.hard < 0.5 || a.p.hard < 0.4 || /^polished/.test(a.full || a.name) || a.p.big > 0.5) return;
    const p = { ...a.p, shine: a.p.shine + 0.3 };
    if (a.p.sharp > 0.4) p.sharp = a.p.sharp + 0.18;
    if (a.p.clear > 0.6) p.far = a.p.clear * 0.6 + a.p.shine * 0.3;
    if (a.p.metal > 0.5 && b.p.pull > 0.5) p.pull = Math.max(p.pull, 0.8);
    return make('rub', [a], a.p.clear > 0.6 ? 'lens' : a.form, mix(a.col, '#ffffff', 0.2), p, `polished ${a.name}`);
  },
  tie(a, b, t) {
    if (
      a.p.grain > 0.5 ||
      b.p.grain > 0.5 ||
      a.p.soft > 0.5 ||
      b.p.soft > 0.5 ||
      a.p.hot ||
      b.p.hot ||
      (a === b && a.p.flat < 0.5)
    )
      return;
    // a handle and something to put at the end of it, or two of the same side by side
    const pair = a.form === b.form && (a.p.flat > 0.5 || a.form === 'log' || a.p.float > 0.6) && a.p.long > 0.5,
      end =
        b.p.sharp > 0.35 ||
        b.p.heavy > 0.5 ||
        b.p.glow > 0.2 ||
        b.p.sound > 0.6 ||
        b.p.pull > 0.5 ||
        b.p.hold > 0.6 ||
        b.form === 'cloth' ||
        b.p.stick > 0.6;
    if (a.p.long < 0.4 || a.act === 'tie' || b.act === 'tie' || a.p.bend > 0.6 || !(pair || (end && b.p.big < 0.6)) || !t.cord())
      return;
    const p = both(a.p, b.p);
    p.food = 0;
    p.heavy = a.p.heavy + b.p.heavy;
    p.long = a.p.long + b.p.long * 0.5;
    p.strong = cl((a.p.strong + b.p.strong) / 2 + 0.15, 0, 1.2);
    p.float = (a.p.float + b.p.float) / 2;
    p.bend = Math.min(a.p.bend, b.p.bend);
    p.big = cl(Math.max(a.p.big, b.p.big) + (pair ? 0.3 : 0.05), 0, 1.2);
    p.flat = Math.min(1, Math.max(a.p.flat, b.p.flat) + (a.p.flat > 0.5 && b.p.flat > 0.5 ? 0.2 : 0));
    return make(
      'tie',
      [a, b],
      pair ? 'raft' : 'tied',
      a.col,
      p,
      pair && a.key === b.key ? `${a.name} and ${a.name}, side by side` : `${b.name} ${pair ? 'next' : 'tied'} to ${A(a.name)}`,
    );
  },
  cut(a, b, t) {
    const k = t.tool();
    if (
      !k ||
      k.p.sharp < a.p.hard * 0.9 ||
      a.p.bend > 0.5 ||
      a.p.soft > 0.5 ||
      (a.p.big < 0.5 && a.p.long < 0.6) ||
      (a.act && a.act !== 'brew')
    )
      return;
    if (a.act === 'cut' || a.p.metal > 0.5) return;
    if (a.form === 'log' && t.r() < 0.35)
      return make(
        'slice',
        [a],
        'disc',
        a.col,
        { turn: 0.8, flat: 0.5, heavy: 0.5, strong: a.p.strong, float: 0.7, burn: 0.4, hard: a.p.hard },
        `round slice of ${a.name}`,
      );
    return make(
      'cut',
      [a],
      'plank',
      mix(a.col, '#f0dcae', 0.3),
      {
        flat: 0.9,
        long: a.p.long,
        strong: a.p.strong,
        float: a.p.float,
        burn: a.p.burn,
        hard: a.p.hard,
        cover: 0.35,
        big: a.p.big * 0.7,
        heavy: 0.3,
      },
      `plank of ${a.name}`,
    );
  },
  hollow(a, b, t) {
    const k = t.tool(),
      burnt = t.heat() > 0.8 && a.p.burn > 0.4;
    if (a.p.big < 0.5 || a.p.hold > 0.5 || a.form !== 'log' || (!burnt && (!k || k.p.sharp < 0.6))) return;
    return make(
      'hollow',
      [a],
      'hull',
      a.col,
      { ...a.p, hold: 0.85, float: a.p.float + 0.2, heavy: a.p.heavy * 0.6, big: 1, turn: 0 },
      `hollow ${a.name}`,
    );
  },
  weave(a) {
    if (
      a.p.bend < 0.6 ||
      a.p.long < 0.3 ||
      !['rope', 'bundle', 'sheet', 'tube', 'lump'].includes(a.form) ||
      (a.act && a.act !== 'brew')
    )
      return;
    return make(
      'weave',
      [a],
      'cloth',
      mix(a.col, '#f0dcae', 0.25),
      {
        bend: 0.75,
        cover: 0.45 + a.p.long * 0.3,
        hold: 0.45,
        strong: a.p.strong + 0.25,
        warm: a.p.warm + 0.2,
        leak: 0.6,
        burn: a.p.burn * 0.8,
        float: a.p.float,
        long: 0.5,
        shine: a.p.shine,
      },
      `woven ${a.name}`,
    );
  },
  sew(a, b, t) {
    const k = t.tool();
    if (!k || a.p.bend < 0.5 || a.p.cover < 0.5 || a.act === 'sew') return;
    return make(
      'sew',
      [a],
      'bag',
      a.col,
      { ...a.p, hold: 0.85, cover: a.p.cover + 0.3, warm: a.p.warm + 0.2, bag: 1, big: 0.4 },
      `bag of ${a.name}`,
    );
  },
  shape(a, b, t) {
    if (a.p.soft < 0.6 || a.act === 'shape') return;
    const u = t.r(),
      m = a.p.metal > 0.5 || a.p.clear > 0.6;
    const [f, n, q] =
      u < 0.3
        ? ['bowl', 'bowl', { hold: 0.8, sound: m ? 0.95 : 0.2 }]
        : u < 0.48
          ? ['brick', 'brick', { flat: 0.6, heavy: 0.5 }]
          : u < 0.62
            ? ['tube', 'tube', { long: 0.8, hold: 0.5, sound: 0.5 }]
            : u < 0.74
              ? ['lens', 'round plate', { flat: 0.8, turn: 0.5 }]
              : u < 0.88
                ? ['stick', 'rod', { long: 0.8 }]
                : ['figure', 'small figure', { shine: a.p.shine + 0.3, mark: 0.4 }];
    return make(
      'shape',
      [a],
      f,
      a.col,
      { ...a.p, ...q, soft: m ? 0 : a.p.soft, melt: 0, big: m && t.r() < 0.4 ? 0.7 : 0.1 },
      `${n} of ${a.name}`,
    );
  },
  heat(a, b, t) {
    const h = t.heat();
    if (h < 0.8 || a.p.hot || a.form === 'sprout') return;
    if (a.p.melt > 0 && h >= a.p.melt && a.p.soft < 0.5)
      return a.p.grain > 0.5
        ? make('melt', [a], 'lump', '#bfe3e0', { clear: 0.9, hard: 0.6, soft: 0.7, shine: 0.6, sharp: 0.3, sound: 0.4 }, 'glass')
        : make(
            'melt',
            [a],
            'lump',
            a.p.pull > 0.5 ? '#8f98a6' : '#d08a58',
            {
              hard: 0.8 + (h - 1.5) * 0.2,
              strong: 1,
              soft: 0.7,
              shine: 0.8,
              metal: 1,
              heavy: 0.7,
              sound: 0.7,
              pull: a.p.pull * 0.8,
            },
            a.p.pull > 0.5 ? 'grey metal' : 'red metal',
          );
    if (a.p.soft > 0.6 && a.p.metal < 0.5 && a.p.clear < 0.6 && a.act !== 'heat')
      return make(
        'heat',
        [a],
        a.form,
        mix(a.col, '#d9774f', 0.5),
        { ...a.p, soft: 0, stick: 0, hard: 0.6 + h * 0.1, leak: 0, strong: 0.5 },
        `fired ${a.name}`,
      );
    if (a.p.food > 0.2 && (a.raw || a.matter))
      return make(
        'heat',
        [a],
        a.form,
        mix(a.col, '#7a4a2c', 0.4),
        { ...a.p, food: a.p.food + 0.35, grow: 0 },
        `cooked ${a.name}`,
      );
    if (a.p.burn > 0.45 && a.p.hard > 0.3 && a.act !== 'heat')
      return make('heat', [a], 'lump', '#4a4750', { burn: 1.05, mark: 0.85, fuel: 1, grain: 0.3 }, `burnt ${a.name}`);
  },
  feed(a, b, t) {
    const f = t.fire();
    if (!f || a.p.burn < 1 || f.p.hot > 1.9) return;
    return make(
      'feed',
      [f, a],
      f.form,
      f.col,
      { ...f.p, hot: Math.max(f.p.hot + 0.35, 1.35) },
      f.form === 'fire' ? 'big fire' : `${f.name} that burns hotter`,
    );
  },
  fill(a, b) {
    if (a.p.hold < 0.45 || b.form === 'sprout' || a === b || b.p.big > 0.5 || b.p.hold > 0.5 || a.act === 'fill') return;
    if (b.p.hot) {
      if (a.p.bag && a.p.cover > 0.8)
        return make(
          'fill',
          [a, b],
          'balloon',
          a.col,
          { ...a.p, rise: a.p.cover * 0.75 * b.p.hot - a.p.leak * 0.2, hot: 0 },
          `${a.name} full of hot air`,
        );
      if (a.p.burn > 0.45 || a.p.hard < 0.4) return;
      return make(
        'fill',
        [a, b],
        a.p.clear > 0.5 ? 'lamp' : 'oven',
        a.col,
        { ...a.p, hot: b.p.hot + (a.p.clear > 0.5 ? 0 : 0.3 + a.p.hard * 0.2), glow: b.p.glow * (a.p.clear > 0.5 ? 1.2 : 0.7) },
        `${b.name} inside ${A(a.name)}`,
      );
    }
    if (b.p.burn > 1.15 && a.p.strong > 0.9 && a.p.long > 0.6)
      return make(
        'fill',
        [a, b],
        'rocket',
        a.col,
        { ...a.p, thrust: b.p.burn * a.p.strong * a.p.long, big: 1 },
        `${a.name} packed with ${b.name}`,
      );
    if (b.p.grain > 0.25 || b.p.food > 0.3 || b.p.burn > 0.7)
      return make(
        'fill',
        [a, b],
        'filled',
        a.col,
        {
          ...a.p,
          food: b.p.food,
          sound: a.p.sound + (b.p.grain > 0.5 || b.p.sound > 0.1 ? 0.35 : 0),
          burn: b.p.burn,
          heavy: a.p.heavy + 0.3,
          mark: b.p.mark,
        },
        `${a.name} full of ${b.name}`,
      );
  },
  stack(a, b, t) {
    if (
      a.p.hard < 0.45 ||
      a.p.soft > 0.4 ||
      a.p.hold > 0.5 ||
      (a.p.flat < 0.3 && a.p.heavy < 0.5) ||
      a.act === 'stack' ||
      a.p.sharp > 0.4
    )
      return;
    const s = t.tool() && t.glue(),
      ok = s ? 0.95 : 0.35;
    return make(
      s ? 'build' : 'stack',
      s ? [a, s] : [a],
      'wall',
      a.col,
      {
        hard: a.p.hard,
        strong: ok,
        tall: (s ? 0.85 : 0.55) + a.p.flat * 0.2,
        cover: 0.2,
        big: 1,
        heavy: 1.5,
        leak: s ? 0 : 0.5,
        burn: a.p.burn * 0.6,
        clear: a.p.clear * 0.5,
        wall: s && a.p.burn < 0.3 ? 1 : 0.5,
      },
      s ? `wall of ${a.name} held by ${s.name}` : `pile of ${a.name}`,
    );
  },
  lean(a, b) {
    if (a.p.long < 0.6 || a.p.strong < 0.4 || a.p.bend > 0.5 || b.p.cover < 0.4 || b.p.bend < 0.5) return;
    return make(
      'lean',
      [a, b],
      'tent',
      b.col,
      {
        big: 1,
        tall: 0.5,
        cover: b.p.cover + 0.1,
        strong: a.p.strong * 0.7,
        warm: b.p.warm,
        leak: b.p.leak,
        burn: 0.7,
        hold: 0.2,
      },
      `${b.name} over ${A(a.name)}`,
    );
  },
  roof(a, b) {
    if (
      a.p.tall < 0.6 ||
      a.p.big < 0.8 ||
      a.act === 'roof' ||
      a.p.sound > 0.8 ||
      b.p.cover < 0.3 ||
      (b.p.flat < 0.6 && b.p.bend < 0.5)
    )
      return;
    return make(
      'roof',
      [a, b],
      'house',
      a.col,
      { ...a.p, cover: 0.95, warm: 0.6 + b.p.warm * 0.2, leak: b.p.leak * 0.4 },
      `${a.name} with a roof of ${b.name}`,
    );
  },
  top(a, b) {
    if (
      a.p.tall < 0.8 ||
      a.act === 'top' ||
      a.act === 'roof' ||
      b.p.big > 0.6 ||
      (b.p.glow < 0.4 && b.p.sound < 0.8 && b.p.far < 0.4 && b.p.turn < 0.7)
    )
      return;
    return make(
      'top',
      [a, b],
      'topped',
      a.col,
      { ...both(a.p, b.p), tall: a.p.tall + 0.15, hot: 0 },
      `${b.name} on top of ${A(a.name)}`,
    );
  },
  stretch(a, b) {
    if (a.p.cover < 0.4 || a.p.bend < 0.5 || a.p.strong < 0.5 || a.p.bag || b.p.hold < 0.5 || b.p.hard < 0.35 || b.p.bend > 0.5)
      return;
    return make(
      'stretch',
      [a, b],
      'drum',
      b.col,
      { ...b.p, sound: 0.75 + a.p.strong * 0.2 + b.p.hard * 0.15, hold: 0.2, float: 0 },
      `${a.name} stretched over ${A(b.name)}`,
    );
  },
  mount(a, b, t) {
    if (a === b || b.p.long < 0.5 || b.p.strong < 0.45 || b.p.bend > 0.5 || a.act === 'mount') return;
    if (a.p.turn > 0.45 && a.p.flat > 0.3)
      return make(
        'mount',
        [a, b],
        'wheel',
        a.col,
        { ...both(a.p, b.p), turn: 1, strong: (a.p.strong + b.p.strong) / 2 + 0.2 },
        `${a.name} turning on ${A(b.name)}`,
      );
    if (a.p.cover > 0.5 && a.p.bend > 0.5 && !a.p.bag && t.near((o) => o.form === 'wheel' || o.form === 'disc'))
      return make(
        'mount',
        [a, b],
        'sail',
        a.col,
        { ...P0, work: a.p.cover * (0.5 + b.p.strong * 0.5), turn: 1, big: 1, tall: 0.7, strong: b.p.strong },
        `${a.name} turning in the wind`,
      );
  },
  blow(a) {
    if ((a.form !== 'tube' && a.key !== 'bone') || a.p.long < 0.5 || a.p.big > 0.6 || a.act === 'blow' || a.p.bend > 0.8) return;
    return make('blow', [a], 'flute', a.col, { ...a.p, sound: a.p.sound + 0.4 }, `${a.name} with holes to blow into`);
  },
  draw(a, b) {
    if (a.p.mark < 0.5 || a === b || (b.p.flat < 0.5 && b.p.cover < 0.4) || b.p.big > 0.9 || b.act === 'draw') return;
    return make(
      'draw',
      [a, b],
      'page',
      b.col,
      { ...b.p, mark: 0.6, writ: 0.25 + a.p.mark * 0.2 + Math.max(b.p.flat, b.p.cover * 0.8) * 0.2 },
      `page of ${a.name} marks on ${A(b.name)}`,
    );
  },
  plant(a, b, t) {
    if (a.p.grow > 0.5 && a.raw && t.r() < 0.4)
      return make(
        'plant',
        [a],
        'sprout',
        '#8fae5c',
        { food: 0.6 + (a.p.tree ? 0.1 : 0), tree: a.p.tree, farm: a.p.tree ? 0 : 1, grove: a.p.tree ? 1 : 0 },
        `${a.p.tree ? 'row' : 'field'} of ${a.name}`,
      );
  },
  // two substances in the fire. Usually a mess. Sometimes something that did not exist
  brew(a, b, t) {
    if (!SWITCH.chemistry) return;
    const h = t.heat();
    if (
      h < 0.8 ||
      a.key === b.key ||
      !(a.raw || a.matter || a.act === 'heat' || a.act === 'melt') ||
      !(b.raw || b.matter || b.act === 'heat' || b.act === 'melt') ||
      a.deep + b.deep > 4 ||
      a.p.big > 0.5 ||
      b.p.big > 0.5 ||
      a.p.hot ||
      b.p.hot
    )
      return;
    const [x, y] = [a, b].sort((u, v) => (u.key < v.key ? -1 : 1)),
      id = `${t.world}|${x.key}+${y.key}`;
    if (unit(id + '?') > 0.16) return;
    const p = {};
    for (const k of [
      'hard',
      'heavy',
      'burn',
      'stick',
      'shine',
      'strong',
      'clear',
      'bend',
      'grain',
      'food',
      'metal',
      'pull',
      'sound',
      'float',
      'warm',
      'mark',
    ])
      p[k] = (a.p[k] + b.p[k]) / 2;
    for (let i = 0; i < 4; i++) {
      const k = [
        'hard',
        'stick',
        'shine',
        'burn',
        'clear',
        'sound',
        'mark',
        'bend',
        'strong',
        'soft',
        'pull',
        'warm',
        'float',
        'grain',
      ][hash(id + i) % 14];
      p[k] = 0.35 + unit(id + i + 'v') * (k === 'burn' || k === 'strong' ? 1 : 0.8);
    }
    if (unit(id + 'glow') < 0.06) p.glow = 0.3 + unit(id + 'g') * 0.4; // rare, as it is here
    p.sound = Math.min(p.sound, 0.55);
    p.heavy = Math.max(p.heavy, 0.1);
    const hue = ['#c9a0b8', '#8fb3c9', '#d9b56a', '#9dbb8f', '#b98f78', '#a79cc9', '#e3cfae', '#7f95a0', '#d98a6a', '#cfd8c4'][
        hash(id + 'c') % 10
      ],
      what =
        p.soft > 0.5
          ? 'paste'
          : p.grain > 0.45
            ? 'powder'
            : p.clear > 0.5
              ? 'crystal'
              : p.stick > 0.6
                ? 'glue'
                : p.bend > 0.6
                  ? 'fibre'
                  : 'stuff';
    return {
      ...make('brew', [x, y], p.grain > 0.45 ? 'heap' : 'lump', hue, p, `${what} from ${x.name} and ${y.name}`),
      matter: 1,
    };
  },
};
const TRY = Object.keys(ACTS);
// what can be held, hit, sewn, filled: the shape of a thing decides what hands can do with it
const solid = 'rock lump shell stick blade',
  soft = 'sheet cloth',
  pole = 'stick log plank tube';
const FIT = {
  strike: [solid, solid],
  rub: ['rock lump shell stick blade bowl figure lens tube', solid],
  tie: [pole, 'blade rock shell lump figure cloth bowl bag plank log tube disc'],
  cut: ['log stick lump', ''],
  hollow: ['log', ''],
  weave: ['rope bundle sheet tube lump', ''],
  sew: [soft, ''],
  shape: ['lump', ''],
  heat: ['rock lump heap bowl brick tube figure lens stick log sheet', ''],
  feed: ['lump heap', ''],
  fill: ['bowl bag tube cloth shell', 'fire heap lump rock shell'],
  stack: ['rock brick plank log lump', ''],
  lean: [pole, soft],
  roof: ['wall', 'sheet cloth plank bundle'],
  top: ['wall', 'fire lamp oven bowl lens disc flute wheel sail figure drum'],
  stretch: [soft, 'bowl hull tube shell'],
  mount: ['disc lens sheet cloth', pole],
  blow: ['tube stick', ''],
  draw: ['lump heap', 'sheet cloth plank bowl rock'],
  plant: ['heap', ''],
  brew: ['rock lump heap rope bundle sheet shell stick', 'rock lump heap rope bundle sheet shell stick'],
};
for (const k in FIT) FIT[k] = FIT[k].map((f) => f && f.split(' '));

// ---------- words of their own ----------
const BAD =
  /fuk|fuc|shi|cun|nig|kik|fag|cok|dik|pus|tit|ass|sex|rap|naz|jap|cum|pis|poo|hor|slu|wan|gok|coon|dag|kaf|kyk|hopi|sami|roma|maya|inca|zulu|hutu|thai|tibe|jude|yid|haiti|japa|mali|chin|iran|viet|irak/;
function word(c, r) {
  const t = c.tongue;
  for (let i = 0; i < 40; i++) {
    const syl = () => t.c[(r() * t.c.length) | 0] + t.v[(r() * t.v.length) | 0],
      w = syl() + (r() < 0.75 ? syl() : '') + (r() < 0.45 ? t.e[(r() * t.e.length) | 0] : '');
    if (w.length > 2 && !BAD.test(w) && !c.words.includes(w)) {
      c.words.push(w);
      return w;
    }
  }
  return 'thing';
}
const tongue = (r) => {
  const some = (a, n) => {
    const b = [...a];
    while (b.length > n) b.splice((r() * b.length) | 0, 1);
    return b;
  };
  return {
    c: some(['t', 'k', 'm', 'n', 'l', 'p', 'b', 'd', 'r', 'v', 'z', 'h', 'y', 'w', 'sh', 'th'], 7),
    v: some(['a', 'e', 'i', 'o', 'u', 'ee', 'ai'], 4),
    e: some(['n', 'm', 'l', 'k', 't', 'sh', 'r', 'p'], 4),
  };
};

// ---------- the hands and the memory of one people ----------
export function newCraft(r) {
  return {
    had: {},
    tongue: tongue(r),
    words: [],
    things: [],
    habit: {},
    best: {},
    seen: [],
    wish: null,
    made: 0,
    idle: 0,
    last: 0,
  };
}
const BORING = { beauty: 0.012, call: 0.004, hunger: 0.004 }; // a day
// parts are kept only as far as they can be drawn: a wheel remembers its stick, not the whole forest
const trim = (s, d) => ({
  f: s.f,
  c: s.c,
  ...(s.a ? { a: s.a } : {}),
  ...(s.p && d < 3 ? { p: s.p.map((o) => trim(o, d + 1)) } : {}),
});
const sketch = (t, d = 0) =>
  t.sk
    ? trim(t.sk, d)
    : {
        f: t.form,
        c: t.col,
        ...(t.act ? { a: t.act } : {}),
        ...(t.parts && d < 3 ? { p: t.parts.map((o) => sketch(o, d + 1)) } : {}),
      };
// in memory only what is not zero is written down
const keep = (t) => {
  const { parts, p, ...o } = t,
    q = {};
  for (const k in p) if (p[k]) q[k] = p[k];
  return { ...o, p: q, sk: sketch(t) };
};
const opened = new WeakMap();
const open = (t) => {
  let o = opened.get(t);
  if (!o) opened.set(t, (o = { ...t, p: { ...P0, ...t.p } }));
  return o;
};

const LIKE = [
  ['sharp', 'sharper'],
  ['float', 'it floats'],
  ['hold', 'it can hold things'],
  ['shine', 'it shines'],
  ['clear', 'you can see through it'],
  ['sound', 'louder'],
  ['strong', 'it does not break'],
  ['long', 'longer'],
  ['bend', 'it bends'],
  ['warm', 'warm to the touch'],
  ['glow', 'you can find it in the dark'],
  ['stick', 'it stays where you put it'],
  ['turn', 'it turns'],
  ['flat', 'flat'],
  ['pull', 'it pulls at other things'],
  ['mark', 'it leaves a colour on your hands'],
  ['food', 'you can eat it'],
  ['tall', 'taller'],
  ['heavy', 'heavier'],
];

// one attempt. Gives back what is worth telling: {t: thing, need, wish, first, accident}
export function attempt(w, people, c, r, extra) {
  const about = Object.keys(RAW).filter((k) => !RAW[k][3] || RAW[k][3](w)),
    stuff = [...about.map(raw), ...(extra || []).map(open), ...c.things.map(open)],
    pick = () => {
      // recent things are closer at hand
      const a = r() < 0.5 && c.things.length ? c.things : stuff,
        i = a === c.things ? Math.max((r() * a.length) | 0, (r() * a.length) | 0) : (r() * a.length) | 0;
      return a === c.things ? open(a[i]) : a[i];
    },
    top = (f, min) => {
      let o = null;
      for (const t of stuff) if (f(t) > (o ? f(o) : min)) o = t;
      return o;
    };
  const tools = {
    r,
    world: w.salt ?? 0,
    tool: () => top((t) => (t.p.big > 0.6 ? 0 : t.p.sharp), 0.5),
    cord: () => top((t) => (t.p.bend > 0.6 && t.p.long > 0.45 ? t.p.strong : 0), 0.35),
    fire: () => top((t) => t.p.hot, 0.8),
    heat: () => top((t) => t.p.hot, 0.8)?.p.hot || 0,
    glue: () => {
      const a = stuff.filter(
        (t) => t.p.stick > 0.5 && (t.form === 'lump' || t.form === 'heap') && t.p.hot === 0 && t.p.big < 0.5,
      );
      return a.length && r() < 0.6 ? a[(r() * a.length) | 0] : null;
    },
    near: (f) => r() < 0.8 && stuff.some(f),
  };
  // most of the time they are after something, and choose with some sense. The rest is play
  const total = TRY.reduce((n, k) => n + 1 + (c.habit[k] || 0), 0);
  let u = r() * total,
    act = TRY[0];
  for (const k of TRY) {
    act = k;
    u -= 1 + (c.habit[k] || 0);
    if (u < 0) break;
  }
  let a = pick(),
    b = pick();
  const [f, g] = FIT[act];
  if (!f.includes(a.form) || (g && !g.includes(b.form))) return null;
  let t = ACTS[act](a, b, tools);
  if (!t) return null;
  if (t.deep > 12 || c.things.some((o) => o.key === t.key) || c.seen.includes(t.key)) return null;
  const o = weigh(w, people, c, r, t);
  // gestures that gave something are repeated, the others are slowly lost
  if (o) c.habit[act] = Math.min(4, (c.habit[act] || 0) + 1);
  return o;
}

function weigh(w, people, c, r, t) {
  let need = null,
    gain = 0;
  for (const k of KEYS) {
    const [f, want] = NEEDS[k],
      g = (f(t.p) - (c.best[k]?.v || 0)) * want(w, people);
    if (f(t.p) > 0.25 && g > 0.07 && g > gain) {
      gain = g;
      need = k;
    }
  }
  const W = c.wish,
    wish = W && t.p[W.k] >= W.v && NEEDS[W.need][0](t.p) >= W.s && t.key !== W.key ? W : null;
  if (!need && !wish && !(t.matter && unlike(t, c))) {
    // not useful. Someone may keep it anyway, and one day it is a part of something
    c.seen.push(t.key);
    if (c.seen.length > 160) c.seen.shift();
    if (r() < 0.3) remember(c, keep(t));
    return null;
  }
  const first = need && !c.best[need],
    accident = !wish && r() < 0.5;
  const o = keep(t);
  o.word = t.form === 'fire' ? 'fire' : word(c, r);
  o.need = need || wish?.need || 'matter';
  o.full = t.name;
  // the same thing said without their words
  o.plain = t.name;
  for (const q of t.parts || []) if (q.word && q.plain && !q.matter) o.plain = o.plain.replace(q.word, q.plain);
  o.plain = o.plain.replace(/\ban? (?=woven|melted|burnt|cooked|\w+ metal|glass)/g, '').replace(/\ba (?=[aeiou])/g, 'an ');
  o.n = w.n;
  o.who = people.lineage;
  if (o.need === 'matter') o.feel = feel(t);
  o.first = !!first;
  o.accident = accident;
  // from now on it has a name, and whatever is made with it will be told with that name
  if (t.form !== 'fire') o.name = o.word;
  remember(c, o);
  c.made++;
  for (const k of KEYS) {
    const v = NEEDS[k][0](t.p);
    if (v > (c.best[k]?.v || 0)) c.best[k] = { v, key: t.key };
  }
  if (wish) c.wish = null;
  return { o, need, wish, first, accident };
}
// is this substance really different from everything they have?
const FEEL = {
  hard: 'It is harder than stone.',
  stick: 'Whatever touches it stays there.',
  shine: 'It shines, even at dusk.',
  burn: 'It burns for a whole night.',
  clear: 'You can see through it.',
  sound: 'It rings when you hit it.',
  mark: 'Its colour does not wash off.',
  bend: 'It bends, and goes back.',
  strong: 'Nobody has managed to break it.',
  soft: 'Warm hands can give it any shape.',
  pull: 'Small pieces of metal follow it.',
  warm: 'It stays warm for hours.',
  float: 'It floats, however big the piece.',
  glow: 'In the dark you can still find it.',
  grain: 'It is finer than sand.',
};
function unlike(t, c) {
  const all = [...Object.keys(RAW).map(raw), ...c.things.filter((o) => o.matter).map(open)];
  let near = 99;
  for (const o of all) {
    let d = 0;
    for (const k in FEEL) d += (o.p[k] - t.p[k]) * (o.p[k] - t.p[k]);
    near = Math.min(near, d);
  }
  return near > 0.75;
}
const REST = {
  hard: 0.6,
  stick: 0.4,
  shine: 0.4,
  burn: 0.5,
  clear: 0.3,
  sound: 0.2,
  mark: 0.4,
  bend: 0.4,
  strong: 0.5,
  soft: 0.4,
  pull: 0.2,
  warm: 0.4,
  float: 0.4,
  glow: 0,
  grain: 0.4,
};
const feel = (t) => {
  let k = 'hard',
    v = -9;
  for (const q in FEEL) if ((t.p[q] || 0) - REST[q] > v) [k, v] = [q, (t.p[q] || 0) - REST[q]];
  return FEEL[k];
};
function remember(c, o) {
  c.things.push(o);
  while (c.things.length > 44) {
    // what nobody needs any more is forgotten first
    const used = new Set(Object.values(c.best).map((b) => b.key));
    let i = c.things.findIndex((t) => !t.word && !used.has(t.key));
    if (i < 0) i = c.things.findIndex((t) => !used.has(t.key) && !(t.p.hot >= 0.8));
    c.things.splice(Math.max(0, i), 1);
  }
}
// the slow part, once a day: what was beautiful gets boring, and someone wants something a bit different
export function wonderWhy(w, c, r) {
  for (const k in c.habit) c.habit[k] *= 0.98;
  if (!SWITCH.needs) return;
  for (const k in BORING) if (c.best[k]) c.best[k].v *= 1 - BORING[k];
  if (c.wish && w.n - c.wish.n > 24 * 25) c.wish = null; // they gave up
  if (!c.wish && r() < 0.2) {
    const a = c.things.filter((t) => t.word && NEEDS[t.need]);
    if (a.length) {
      const t = a[Math.max((r() * a.length) | 0, (r() * a.length) | 0)],
        [k, say] = LIKE[(r() * LIKE.length) | 0];
      const p = open(t).p;
      if (p[k] < 0.75)
        c.wish = { key: t.key, word: t.word, need: t.need, k, say, v: p[k] + 0.25, s: NEEDS[t.need][0](p) * 0.6, n: w.n };
    }
  }
}
// what all their things together make possible
export function means(c, pop, S, geo) {
  const b = { hot: 0 },
    by = {};
  const up = (k, v, t) => {
    if (v > b[k]) {
      b[k] = v;
      by[k] = t;
    }
  };
  for (const k of KEYS) b[k] = 0;
  for (const t of c.things) {
    const p = open(t).p;
    for (const k of KEYS) up(k, NEEDS[k][0](p), t);
    up('hot', p.hot, t);
  }
  const KEY = {
    fire: 'hot',
    tools: 'cut',
    tent: 'rain',
    hut: 'home',
    field: 'farm',
    orchard: 'grove',
    boats: 'sea',
    crossing: 'span',
    lanterns: 'lamp',
    mill: 'wind',
    masonry: 'wall',
    writing: 'words',
    lighthouse: 'beacon',
    festival: 'call',
    stars: 'far',
    flight: 'fly',
    rocket: 'sky',
  };
  return Object.keys(MEANS)
    .filter((k) => !S[k] && (k !== 'crossing' || geo.br) && MEANS[k](b, S, { pop, made: c.made }))
    .map((k) => ({ k, t: by[KEY[k]], why: NEEDS[KEY[k]]?.[2] }));
}
// someone shows them how it is done, or they work it out from what others left behind
export function learn(c, from, r, pickOne) {
  const a = from.things.filter((t) => t.word && !c.things.some((o) => o.key === t.key) && (!pickOne || pickOne(t)));
  if (!a.length) return null;
  const t = structuredClone(a[(r() * a.length) | 0]);
  if (!c.words.includes(t.word)) c.words.push(t.word);
  remember(c, t);
  for (const k of KEYS) {
    const v = NEEDS[k][0](open(t).p);
    if (v > (c.best[k]?.v || 0)) c.best[k] = { v, key: t.key };
  }
  return t;
}
// those who leave take what they can carry in their heads, which is never all of it
export function inherit(from, r) {
  const c = { ...structuredClone(from), wish: null, seen: [], made: 0 };
  c.things = c.things.filter((t) => t.p.hot > 0.8 || (t.word && r() < 0.6));
  c.best = {};
  for (const t of c.things)
    for (const k of KEYS) {
      const v = NEEDS[k][0](open(t).p);
      if (v > (c.best[k]?.v || 0)) c.best[k] = { v, key: t.key };
    }
  c.made = c.things.length;
  // and words change in the mouth
  if (r() < 0.8) {
    const i = (r() * c.tongue.v.length) | 0;
    c.tongue.v[i] = ['a', 'e', 'i', 'o', 'u'][(r() * 5) | 0];
  }
  return c;
}
export const line = (o) => o.feel || NEEDS[o.need]?.[2] || 'Nobody knows yet what it is for.';
export const described = (o) => {
  const s = A(o.plain && o.plain.length < 54 ? o.plain : o.full || o.name);
  return s[0].toUpperCase() + s.slice(1);
};
// fire can also fall from the sky, and someone can be curious enough to carry a piece of it home
export function lightning(c, n, who) {
  if (c.things.some((t) => t.key === 'fire')) return;
  const o = keep(FIRE('Lightning hit a tree. Everyone ran away, and one came back for a burning branch.', [raw('branch')]));
  remember(c, { ...o, word: 'fire', name: 'fire', full: 'fire', need: 'dark', n, who });
}
