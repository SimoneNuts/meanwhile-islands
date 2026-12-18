// One island. Same seed + same hour = same world on every machine: that is why this file only uses + - * / and sqrt.
import { BIOMES, firm, rnd } from './shape.js';
import { invent, custom } from './words.js';
import { did, dig, way } from './legends.js';
import { LORE_FROM, HANDS_FROM, PLOT_FROM, ROOM_FROM, SKY_FROM } from './config.js';
import { attempt, described, inherit, learn, lightning, line, means, newCraft, strange, wonderWhy } from './matter.js';
export const DAY = 24; // simulation steps per real day: one step is one real hour
const cl = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const the = (n) => 'the ' + n,
  The = (n) => 'The ' + n;
const join = (a, b) => (a.at(-1) === b[0] ? a + b.slice(1) : a + b); // Claw + wicks = Clawicks
export const GENES = ['size', 'land', 'diet', 'brain', 'hand', 'soc', 'fur', 'neck', 'tail', 'ears', 'armor', 'hue', 'pat'];
// What can be discovered: [key, requirements, chance per day, when it is needed most]
export const TECH = [
  ['fire', [], 0.2, (w) => (w.T < -0.15 ? 2.4 : 1)],
  ['tools', ['fire'], 0.22],
  ['tent', ['fire'], 0.5],
  ['hut', ['tools', 'tent'], 0.28, (w) => (w.T < 0 ? 1.6 : 1)],
  ['field', ['tools'], 0.2, (w, p) => (p.pop > 15 ? 2 : 0.6)],
  ['boats', ['tools'], 0.12, (w, p) => 0.5 + p.sea * 2],
  ['crossing', ['hut'], 0.22],
  ['orchard', ['field'], 0.16],
  ['lanterns', ['hut'], 0.2],
  ['mill', ['field', 'hut'], 0.12, (w, p) => 0.6 + p.soil],
  ['masonry', ['hut'], 0.13],
  ['writing', ['lanterns'], 0.12],
  ['market', ['mill'], 0.2, (w, p) => (p.pop > 30 ? 1.5 : 0.3)],
  ['tower', ['masonry', 'writing'], 0.14],
  ['lighthouse', ['boats', 'masonry'], 0.14, (w, p) => 0.5 + p.sea],
  ['festival', ['market'], 0.25],
  ['stars', ['tower'], 0.1],
  ['flight', ['stars', 'festival'], 0.09],
  ['rocket', ['flight'], 0.035],
];
export const keyOf = (p) => `${p.lineage}.${p.born}`;
const HASTE = 2.5; // how often they try
export class Island {
  // `from`: the hour it is born. Most are as old as the world, some come out of the fog much later
  constructor(seed, geo, from = 0) {
    this.geo = geo;
    this.bt = BIOMES[geo.b].T;
    this.al = BIOMES[geo.b].al;
    this.r2 = [seed ^ 0x51ed27];
    this.s = [seed | 0, 0x9e3779b9 | 0, 0x243f6a88 | 0, 0xb7e15162 | 0];
    for (let i = 0; i < 15; i++) this.f();
    Object.assign(this, {
      n: from,
      ...(from ? { n0: from } : {}),
      T: 0,
      Tg: 0,
      dust: 0,
      snow: 0,
      moss: 0,
      fern: 0,
      tree: 0,
      flow: 0,
      air: 0,
      L: [],
      vis: [],
      peoples: [],
      history: [],
      B: [],
      names: [],
      nextId: 1,
      flag: {},
      meteor: from - 9999,
      eru: from - 9999,
      storm: from - 9999,
      dead: [],
    });
    this.lineage(
      {
        size: 0.05,
        land: 0,
        diet: 0.05,
        brain: 0.03,
        hand: 0,
        soc: 0.3,
        fur: 0,
        neck: 0.1,
        tail: 0.5,
        ears: 0,
        armor: 0.05,
        hue: this.f(),
        pat: this.f(),
      },
      30,
      -1,
    );
    this.say('beginning', 'Something moves', 'The island is bare rock. But in the sea, something has started to swim.');
  }
  f() {
    const q = this.s,
      t = (((q[0] + q[1]) | 0) + q[3]) | 0;
    q[3] = (q[3] + 1) | 0;
    q[0] = q[1] ^ (q[1] >>> 9);
    q[1] = (q[2] + (q[2] << 3)) | 0;
    q[2] = (q[2] << 21) | (q[2] >>> 11);
    q[2] = (q[2] + t) | 0;
    return (t >>> 0) / 4294967296;
  }
  // a roll of the dice: nothing that has happened changes, everything that comes after does
  stir(v) {
    for (let i = 0; i < 4; i++) this.s[i] = (this.s[i] ^ Math.imul(v[i], this.geo.k * 2 + 1)) | 0;
    this.r2[0] = (this.r2[0] ^ Math.imul(v[4], this.geo.k * 2 + 1)) | 0;
    if (this.r4) this.r4[0] = (this.r4[0] ^ Math.imul(v[2], this.geo.k * 2 + 1)) | 0;
    if (this.r3) this.r3[0] = (this.r3[0] ^ Math.imul(v[3], this.geo.k * 2 + 1)) | 0;
  }
  // Chance alone can leave an island without anyone for months. So luck grows with every roll that finds nobody:
  // the cleverest of the small ones gets a little cleverer. After a collapse it waits much longer, or ruins would mean nothing.
  hope() {
    if (this.people) return void (this.wait = 0);
    this.wait = (this.wait || 0) + 1;
    const push = this.wait - (this.peoples.length ? 8 : 0),
      on = this.L.filter((l) => l.g.land > 0.6 && l.pop > 3).sort(
        (a, b) => b.g.brain + b.g.hand - b.g.size - a.g.brain - a.g.hand + a.g.size,
      );
    if (push <= 0 || !on.length) return;
    const g = on[0].g;
    g.brain = Math.max(g.brain, Math.min(0.56, g.brain + 0.06 * push));
    g.hand = Math.max(g.hand, Math.min(0.52, g.hand + 0.06 * push));
    if (g.size > 0.45) g.size = Math.max(0.45, g.size - 0.05 * push);
  }
  q() {
    const s = this.r2;
    s[0] = (s[0] + 0x6d2b79f5) | 0;
    let t = Math.imul(s[0] ^ (s[0] >>> 15), 1 | s[0]);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  g() {
    return (this.f() + this.f() + this.f() + this.f() - 2) * 1.2;
  }
  get day() {
    return (this.n - (this.n0 || 0)) / DAY;
  }
  say(k, t, x, id) {
    this.history.push({ n: this.n, k, t, x, id });
  }
  lineage(g, pop, parent) {
    const l = { id: this.nextId++, parent, g, pop, peak: pop, born: this.n, name: '' };
    l.name = this.makeName(g);
    this.L.push(l);
    return l;
  }
  makeName(g) {
    const p = (a) => a[(this.f() * a.length) | 0],
      r =
        g.land < 0.35
          ? ['Fin', 'Dart', 'Bub', 'Scale', 'Plop', 'Rip']
          : g.brain > 0.5 && g.hand > 0.4
            ? ['Lum', 'Ori', 'Sol', 'Nest', 'Elm', 'Mir', 'Tam', 'Wand']
            : g.size > 0.6
              ? ['Mount', 'Grand', 'Tor', 'Thump', 'Rumb']
              : g.diet > 0.55
                ? ['Fang', 'Snarl', 'Grim', 'Claw']
                : g.armor > 0.5
                  ? ['Shell', 'Husk', 'Shield']
                  : g.fur > 0.5
                    ? ['Fluff', 'Wool', 'Soft', 'Fuzz']
                    : ['Moss', 'Round', 'Bram', 'Hop', 'Pad', 'Snout'],
      s = ['lings', 'kins', 'wicks', 'lets', 'bits', 'tails', 'nubs', 'pips', 'dots', 'mews'];
    let n = '';
    for (let i = 0; i < 30; i++) {
      n = join(p(r), p(s));
      if (!this.names.includes(n)) break;
    }
    this.names.push(n);
    return n;
  }
  get people() {
    return this.peoples.find((p) => p.alive);
  }
  step() {
    this.n++;
    const dt = 1 / DAY,
      r = () => this.f(),
      d = this.day,
      L = this.L;
    // sky and plants
    if (r() < 0.05 * dt) this.Tg = cl(this.g() * 0.75, -1, 1);
    this.T += (this.Tg - this.T) * 0.09 * dt + this.g() * 0.02 * dt;
    this.dust = Math.max(0, this.dust - 0.13 * dt);
    const cold = cl(-this.T - this.bt - 0.35) + this.dust * 0.6,
      light = 1 - this.dust * 0.85;
    this.snow += ((cold > 0.22 ? cl(cold * 1.5) : 0) - this.snow) * 0.5 * dt;
    this.air = cl(this.air + 0.16 * dt);
    if (this.n >= SKY_FROM) this.sky(light, cold);
    // plants remember the last rains
    const soil = this.ground === undefined ? 1 : 0.8 + Math.min(0.25, this.ground * 0.5);
    const gr = (k, c, v) => {
      const cap = Math.min(1.15, c * light * (1 - cold * 0.55) * soil);
      this[k] += (cap - this[k]) * (this[k] < cap ? v : v * 1.4) * dt;
    };
    gr('moss', this.air > 0.6 ? 1 : 0, 0.22);
    gr('fern', this.moss > 0.45 ? 1 : 0, 0.15);
    gr('tree', this.fern > 0.5 ? this.al * (1 - (this.cleared || 0)) : 0, 0.1);
    gr('flow', this.tree > 0.45 && d > 14 ? 1 : 0, 0.09);
    for (const [k, v, t, x] of [
      ['moss', 0.2, 'The island turns green', 'A veil of moss covers the rock.'],
      ['tree', 0.3, 'The first trees', 'Where there was only rock, now there is shade.'],
      ['flow', 0.25, 'Flowers open', 'The island has new colours.'],
    ])
      if (this[k] > v && !this.flag[k]) {
        this.flag[k] = 1;
        this.say('nature', t, x);
      }
    // who eats whom
    const seaK = 70 * light,
      landK = this.moss * 24 + this.fern * 46 + this.tree * 48 + this.flow * 22;
    let ds = 0.1,
      dl = 0.1;
    const mass = (g) => 0.35 + g.size * 2.6,
      str = (g) => 1 + g.size * 0.55 + g.brain * 0.35;
    for (const l of L) {
      const g = l.g,
        h = l.pop * mass(g) * (1 - g.diet * 0.95) * str(g);
      ds += h * (1 - g.land);
      dl += h * g.land;
    }
    for (const l of L) {
      const g = l.g,
        big = 1.15 - g.size * 0.75;
      let eat = (1 - g.diet * 0.95) * str(g) * ((seaK / ds) * (1 - g.land) + (landK / dl) * g.land);
      if (g.diet > 0.25) {
        let prey = 0;
        for (const o of L)
          if (o !== l && o.g.diet < g.diet && Math.abs(o.g.land - g.land) < 0.5 && o.g.size < g.size + 0.3)
            prey += o.pop * mass(o.g);
        eat += (g.diet * prey) / (l.pop * mass(g) * 4.2 + 3);
      }
      const st = Math.max(0, cold * (1 - g.fur * 0.75) * (g.land * 0.8 + 0.2) - g.brain * 0.3) + this.dust * g.size * 1.5,
        cost = 0.72 + g.brain * 0.16 + g.armor * 0.08;
      l.pop += l.pop * (cl(eat / cost - 1, -1.1, 0.8) * 0.42 * big - st * 0.75 + this.g() * 0.05) * dt;
      l.low = (l.low || 0) * 0.97 + (st > 0.25 ? 1 : 0);
      if (l.pop > l.peak) l.peak = l.pop;
    }
    for (const l of L)
      if (l.g.diet > 0.35)
        for (const o of L)
          if (o !== l && o.g.diet < l.g.diet && Math.abs(o.g.land - l.g.land) < 0.5 && o.g.size < l.g.size + 0.3)
            o.pop -= o.pop * Math.min(0.5, l.pop * mass(l.g) * 0.0035) * (1 - o.g.armor * 0.5) * (1 - o.g.brain * 0.4) * dt;
    for (const l of [...L]) if (l.pop < 1.6) this.dieOut(l);
    // new branches on the tree of life
    const gi = L.reduce((a, l) => a + (l.g.land > 0.5 && l.g.size > 0.55 ? l.pop * (l.g.size + 0.3) : 0), 0),
      lib = 1 / (1 + gi * 0.07);
    for (const l of [...L]) {
      if (this.people && this.people.lineage === l.id) continue;
      // from here on, whoever died a moment ago does not count any more, and there is room for eight species and no more
      const now = this.n >= ROOM_FROM;
      if (now && !this.L.includes(l)) continue;
      if (l.pop > 6 && r() < (0.1 + 0.1 * this.dust + (L.length < 4 ? 0.1 : 0)) * dt) {
        for (let k = 0; (now ? this.L : L).length >= (d < 8 ? 4 : 8) && (now || !k); k++) {
          const q = (now ? this.L : L)
            .filter((o) => o !== l && !(this.people && this.people.lineage === o.id))
            .sort((a, b) => a.pop - b.pop)[0];
          if (!q) break;
          this.dieOut(q);
        }
        const g = { ...l.g },
          m = this.leap(l, g);
        for (const k of GENES) g[k] = cl(g[k] + this.g() * (k === 'hue' || k === 'pat' ? 0.22 : 0.1));
        if (this.moss < 0.25) g.land = Math.min(g.land, 0.12);
        else if (g.land > 0.07 && g.land < 0.62 && r() < (this.flag.land ? 0.3 : 0.42) * cl(this.moss * 1.2))
          g.land = cl(g.land + 0.55);
        if (g.land < 0.35) {
          g.hand = Math.min(g.hand, 0.15);
          g.fur = Math.min(g.fur, 0.2);
          g.ears = Math.min(g.ears, 0.2);
        }
        if (g.land > 0.6 && l.g.land < 0.5 && this.moss > 0.25) g.land = 0.9;
        if (g.land > 0.6 && r() < 0.5) g.size = cl(g.size + 0.06);
        const c = this.lineage(g, l.pop * 0.3, l.id);
        l.pop *= 0.75;
        this.tell(l, c, m);
      } else {
        const g = l.g;
        if (g.land > 0.5 && g.size < 0.5) {
          const k = (0.35 + Math.abs(this.T) * 1.1 + this.dust) * lib;
          g.brain = cl(g.brain + 0.0135 * dt * k * (0.5 + g.soc));
          g.hand = cl(g.hand + 0.013 * dt * k * (0.4 + this.tree));
          if (g.fur < 0.6) g.fur = cl(g.fur + 0.004 * dt);
        }
        if (g.land > 0.5 && cold > 0.15) g.fur = cl(g.fur + 0.03 * dt);
        if (g.land > 0.5 && this.dust < 0.1 && g.diet < 0.5 && g.brain < 0.4)
          g.size = cl(g.size + 0.0085 * dt * (1 - g.fur * 0.75) * lib * 1.6);
      }
    }
    if (!L.length || (L.length < 2 && r() < 0.08 * dt)) {
      const b = L[0];
      this.lineage(
        {
          size: 0.05,
          land: 0,
          diet: 0.05,
          brain: 0.04,
          hand: 0,
          soc: 0.3,
          fur: 0,
          neck: 0.1,
          tail: 0.5,
          ears: 0,
          armor: 0.05,
          hue: r(),
          pat: r(),
        },
        8,
        -1,
      );
      if (!b) this.say('beginning', 'The sea starts over', 'No one was left. Slowly, from the deep, something tries again.');
    }
    // the planet
    if (d > 6 && r() < 0.011 * dt) {
      this.eru = this.n;
      this.dust = Math.max(this.dust, 0.34);
      for (const k of ['fern', 'tree', 'flow']) this[k] *= 0.72;
      for (const l of L) l.pop *= 0.86;
      this.say('volcano', 'The hill is smoking', 'Days of ash. After that, the soil will be richer.');
      this.damage(0.18);
    }
    if (d > 24 && (this.n - this.meteor) / DAY > 70 && r() < (this.people ? 0.0022 : 0.017) * dt) {
      this.meteor = this.n;
      this.dust = 1;
      for (const k of ['moss', 'fern', 'tree', 'flow']) this[k] *= 0.3;
      for (const l of L) l.pop *= 0.5 * (1 - l.g.size * 0.6);
      this.say('meteor', 'A light in the sky', 'A star fell. Then came the dark.');
      this.damage(0.6);
    }
    if (d > 10 && r() < 0.03 * dt) {
      this.storm = this.n;
      if (this.people) {
        this.damage(0.08);
      }
    }
    if (this.snow > 0.45 && !this.flag.ice) {
      this.flag.ice = 1;
      this.say('frost', 'Snow arrives', 'The island is white. The furry ones will manage.');
    }
    if (this.snow < 0.06 && this.flag.ice) {
      this.flag.ice = 0;
      this.say('nature', 'The thaw', 'Under the snow, the grass was still there.');
    }
    if (this.dust < 0.12 && this.flag.dark) {
      this.flag.dark = 0;
      this.say('nature', 'The sun is back', 'The dust has settled. Whoever is left steps outside.');
    }
    if (this.dust > 0.6) this.flag.dark = 1;
    this.civilise(dt);
  }
  leap(l, g) {
    const r = this.f();
    if (r < 0.17) {
      const k =
          g.land > 0.5
            ? g.size < 0.5
              ? ['brain', 'hand', 'brain', 'hand', 'soc', 'fur']
              : ['size', 'neck', 'armor', 'tail', 'size']
            : ['size', 'land', 'land', 'diet'],
        q = k[(this.f() * k.length) | 0];
      g[q] = cl(g[q] + 0.22 + this.f() * 0.22);
      return q;
    }
    return 0;
  }
  tell(l, c, m) {
    const g = c.g,
      F = this.flag;
    if (g.land > 0.55 && !F.land) {
      F.land = 1;
      this.say(
        'leap',
        'Someone leaves the water',
        `${The(c.name)} put their feet on the shore. No one knows why it was them.`,
        c.id,
      );
      return;
    }
    if (g.diet > 0.5 && g.land > 0.5 && !F.hunt) {
      F.hunt = 1;
      this.say('leap', 'Some have started to hunt', `${The(c.name)} no longer eat leaves.`, c.id);
      return;
    }
    if (m) {
      const t = {
        brain: ['A different look in their eyes', `${The(c.name)} stop and study things. No one knows why.`],
        hand: ['Hands', `${The(c.name)} grab, carry, throw. It just happened.`],
        size: ['Suddenly, bigger', `${The(c.name)} grow far larger than their ancestors.`],
        neck: ['Very long necks', `${The(c.name)} reach the leaves no one else could.`],
        armor: ['Armour', `${The(c.name)} are born already protected.`],
        fur: ['A fur coat', `${The(c.name)} are not afraid of the cold any more.`],
        soc: ['Always together', `${The(c.name)} sleep close and call to each other.`],
      }[m];
      if (t && this.f() < 0.8) this.say('leap', t[0], t[1], c.id);
    }
  }
  dieOut(l) {
    this.L = this.L.filter((o) => o !== l);
    this.dead.push({ id: l.id, parent: l.parent, name: l.name, g: l.g, born: l.born, died: this.n, peak: l.peak });
    if (l.peak > 14 || this.n - l.born > 12 * DAY)
      this.say(
        'farewell',
        `Goodbye, ${l.name}`,
        this.dust > 0.25
          ? 'They did not make it through the dark.'
          : this.snow > 0.3
            ? 'The cold lasted too long.'
            : 'Others have taken their place.',
        l.id,
      );
    const p = this.peoples.find((p) => p.lineage === l.id && p.alive);
    if (p) this.collapse(p);
  }
  // ---------- a people ----------
  // what they believe changes what they do
  way(p, act) {
    return this.n < LORE_FROM ? 1 : way(this, p, act);
  }
  did(p, act) {
    if (this.n >= LORE_FROM) did(p, act, this.n);
  }
  civilise(dt) {
    const r = () => this.f();
    let p = this.people;
    if (!p) {
      for (const l of this.L) {
        const g = l.g;
        if (g.land > 0.6 && g.brain > 0.46 && g.hand > 0.4 && l.pop > 5 && this.dust < 0.4 && r() < 0.22 * dt) {
          const c = this.geo.H.map((h, i) => [
            h,
            r() - Math.abs(h[0] - 560) * 0.0007 + (h[1] > 380 && h[1] < 640 ? 0.4 : 0),
          ]).sort((a, b) => b[1] - a[1])[0][0];
          g.size = Math.min(g.size, 0.3);
          g.ears = Math.max(g.ears, 0.42);
          p = {
            lineage: l.id,
            name: l.name,
            alive: true,
            born: this.n,
            pop: Math.max(4, l.pop * 0.4),
            knows: {},
            x: c[0],
            y: c[1],
            side: c[2],
            sea: r(),
            soil: r(),
            sky: r(),
            roof: (r() * 4) | 0,
            festivals: 0,
            max: 0,
          };
          this.peoples.push(p);
          this.say('people', `${The(l.name)} become a people`, 'They sat down in a circle, and never left.', l.id);
          break;
        }
      }
      if (!p) return;
    }
    const l = this.L.find((o) => o.id === p.lineage);
    if (!l) return;
    l.g.brain = cl(l.g.brain + 0.0016 * dt);
    const S = p.knows,
      home = this.B.filter((b) => b.p === p.lineage && !b.r),
      beds = home.reduce((a, b) => a + (this.n < b.b + b.d ? 0 : b.k === 'tent' ? 3 : b.k === 'house' ? 4 + b.up * 3 : 0), 0),
      cap =
        5 +
        beds +
        (p.comfort || 0) +
        (S.field ? (this.ground === undefined ? 4 : 2 + this.ground * 5) : 0) +
        (S.mill ? 6 : 0) +
        (this.n < LORE_FROM ? 0 : Math.max(0, this.way(p, 'beasts') - 1) * 2.5) +
        (S.boats ? 4 : 0);
    const st = Math.max(
      0,
      this.dust * 0.9 + Math.max(0, -this.T - 0.5) * (S.fire && this.way(p, 'fire') > 0.4 ? 0.25 : 1) * (S.hut ? 0.4 : 1) - 0.12,
    );
    p.pop += p.pop * ((1 - p.pop / cap) * 0.13 - st * 0.2) * dt;
    p.max = Math.max(p.max, p.pop);
    l.pop = Math.max(p.pop, l.pop > p.pop * 2 ? l.pop * 0.999 : p.pop);
    if (p.pop < 2.2) {
      this.collapse(p);
      return;
    }
    if (this.n >= HANDS_FROM) this.hands(p, l);
    else if (this.n % 6 === 0)
      for (const [k, q, h, w] of TECH)
        if (
          !S[k] &&
          (k !== 'crossing' || this.geo.br) &&
          q.every((a) => S[a]) &&
          r() < h * (w ? w(this, p) : 1) * (0.35 + p.pop / 45) * (0.4 + l.g.brain) * 0.25
        ) {
          S[k] = this.n;
          this.discover(p, k);
          break;
        }
    // build when something is needed
    const doing = this.B.some((b) => b.p === p.lineage && !b.r && this.n < b.b + b.d);
    if (!doing && r() < 0.9 * dt * this.way(p, 'build')) {
      const houses = home.filter((b) => b.k === 'house').length,
        tents = home.filter((b) => b.k === 'tent').length;
      if (S.hut && p.pop > cap * 0.72 && houses < 17) {
        const o = home.find((b) => b.k === 'house' && !b.up && S.masonry);
        if (o && r() < 0.45) {
          o.up = 1;
          o.ub = this.n;
        } else this.place(p, 'house', DAY * (S.masonry ? 1.1 : 1.6));
      } else if (S.tent && !S.hut && tents < 4 && p.pop > cap * 0.6) this.place(p, 'tent', DAY * 0.4);
      else if (S.field && this.way(p, 'field') > 0.45 && home.filter((b) => b.k === 'field').length < 1 + p.pop / 15)
        this.place(p, 'field', DAY * 0.8);
      else if (S.orchard && home.filter((b) => b.k === 'orchard').length < 2) this.place(p, 'orchard', DAY * 2);
    }
    if (S.hut)
      for (const b of home)
        if (b.k === 'tent' && this.n - b.b > DAY * 5 && r() < 0.25 * dt) this.B = this.B.filter((o) => o !== b);
    this.beyond(p, l, home, dt);
    if (!p.alive) return;
    if (S.festival && r() < 0.055 * dt * this.way(p, 'party')) {
      this.did(p, 'party');
      p.festival = this.n;
      p.festivals++;
      if (p.festivals === 1 || r() < 0.2)
        this.say('festival', 'There is a party tonight', `${The(p.name)} have hung up the bunting.`);
    }
  }
  // what this people has tried, kept apart from the rest because it is a lot
  craftOf(p) {
    this.craft ??= {};
    const k = keyOf(p);
    if (!this.craft[k]) {
      const c = (this.craft[k] = newCraft(() => this.q()));
      // whoever was already here when this began keeps what they had
      for (const s in p.knows) c.had[s] = 1;
      if (p.knows.fire) lightning(c, this.n, p.lineage);
    }
    return this.craft[k];
  }
  // Nobody decides when it rains. The sea and the trees fill the air, the wind brings more or takes it away, the hill
  // makes it rise and cool. When the air cannot hold any more it starts to fall, and it stops when there is not enough left.
  sky(light, cold) {
    this.r3 ??= [(this.s[0] ^ 0x7a1c3d) | 0];
    const r = () => {
      const s = this.r3;
      s[0] = (s[0] + 0x6d2b79f5) | 0;
      let t = Math.imul(s[0] ^ (s[0] >>> 15), 1 | s[0]);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    this.air2 ??= 0.45; // water in the air
    this.wind ??= 0;
    this.rain ??= 0;
    this.ground ??= 0.4;
    const hour = this.n % DAY,
      sun = hour > 6 && hour < 19 ? light * (1 - Math.abs(hour - 12.5) / 8) : 0,
      dry = this.geo.b === 'desert' ? 0.45 : this.geo.b === 'jungle' ? 1.35 : 1;
    this.wind += -this.wind * 0.08 + (r() + r() + r() - 1.5) * 0.14; // wet when it comes from the open sea, dry when it does not
    const rise = (0.008 + sun * 0.026 * (1 + this.T * 0.5)) * dry * (1 + this.tree * 0.5) + this.wind * 0.04,
      full = 0.74 - (this.geo.hill ? 0.05 : 0) - (hour < 5 ? 0.04 : 0) - cold * 0.06; // cold air holds less
    this.air2 = cl(this.air2 + rise * (1 - this.air2 * 0.6) - 0.006, 0.05, 1);
    if (this.rain > 0) {
      this.rain = cl(this.rain + (r() - 0.5) * 0.35 + (this.air2 - full + 0.12) * 0.5, 0, 1);
      this.air2 -= 0.02 + this.rain * 0.075;
      if (this.air2 < full - 0.3 || this.rain < 0.06 || r() < 0.13) this.rain = 0;
    } else if (this.air2 > full && r() < (this.air2 - full) * 5) this.rain = 0.12 + r() * r() * 0.9;
    this.cloud = cl((this.air2 - full + 0.28) * 2.6 + this.rain * 0.5);
    this.ground = cl(
      this.ground + this.rain * 0.13 * (1 - this.ground) - this.ground * (0.004 + sun * 0.02 * (1 + this.T * 0.4)),
      0.02,
      1,
    );
    if (this.rain > 0.7 && r() < 0.12) this.storm = this.n; // and then there is lightning
  }
  // Hands that try things, a few times a day. Nothing here knows what they are going to find.
  hands(p, l) {
    const r = () => this.q(),
      c = this.craftOf(p),
      S = p.knows;
    if (this.n % 6 === 0) {
      for (let k = (2 + p.pop * 0.16) * (0.5 + l.g.brain) * HASTE * this.way(p, 'try'); k > 0; k--) {
        if (k < 1 && r() > k) break;
        const o = attempt(this, p, c, r, this.strange);
        if (o && o.o.word !== 'fire')
          c.news = !c.news || o.first || o.wish || r() < 0.3 ? (o.o.need === 'matter' && r() < 0.8 ? c.news : o) : c.news;
      }
      // now and then lightning does it for them
      if (this.n - this.storm < 6 && this.tree > 0.3 && !S.fire && r() < 0.35) lightning(c, this.n, p.lineage);
    }
    if (this.n % DAY) return;
    wonderWhy(this, c, r);
    for (const { k, t, why } of means(c, p.pop, S, this.geo)) {
      if (r() > 0.4) continue;
      const again = c.had[k]; // they know how it is done: no one is surprised the second time
      c.had[k] = 1;
      S[k] = this.n;
      this.discover(
        p,
        k,
        again,
        t?.how || (t && k !== 'fire' ? `${described(t)}. ${t.accident ? 'Nobody was looking for it.' : why || line(t)}` : ''),
      );
      if (c.news && t && c.news.o.key === t.key) c.news = null;
      break;
    }
    // one thing at a time is worth telling
    if (c.news && this.n - c.last > DAY * 5 && r() < 0.2) {
      const { o, wish } = c.news;
      c.news = null;
      c.last = this.n;
      const v = {
        t: [`They call it ${o.word}`, `The first ${o.word}`, `A new word: ${o.word}`, `Everyone wants a ${o.word}`][
          o.need === 'matter' ? 0 : (r() * 4) | 0
        ],
        x: `${described(o)}. ${wish ? `Like the ${wish.word}, but ${wish.say}.` : line(o)}`,
        ref: `the ${o.word}`,
        c: 'made',
        m: o.word,
        sk: o.sk,
        big: (o.p.big || 0) > 0.5 || (o.p.tall || 0) > 0.5 ? 1 : 0,
        force: 0.5 + r() * 0.5,
        comfort: 0.5 + r(),
        hue: r(),
      };
      this.invented(p, v);
    }
  }
  invented(p, v) {
    p.inventions ??= [];
    p.inventions.push(v);
    p.power = (p.power || 0) + v.force;
    p.comfort = (p.comfort || 0) + v.comfort;
    this.say('invention', v.t, v.x, p.lineage);
    this.did(p, 'try');
    const op = this.B.filter((b) => b.p === p.lineage && !b.r && b.k === 'invention');
    if (op.length >= 6) Object.assign(op[0], { v, b: this.n, d: DAY * 3 });
    else this.place(p, 'invention', DAY * 3, v);
  }
  // taught by someone, or worked out from what was left behind
  taught(p, from, craft) {
    if (this.n < HANDS_FROM || !craft) return null;
    return learn(this.craftOf(p), craft, () => this.q());
  }
  heirs(p, craft) {
    if (this.n >= HANDS_FROM && craft) (this.craft ??= {})[keyOf(p)] = inherit(craft, () => this.q());
  }
  // a material nobody here has ever seen
  arrives(name, col, p) {
    (this.strange ??= []).push(strange(name, col, p));
    if (this.strange.length > 6) this.strange.shift();
  }
  // beyond the list: combined inventions, relics, customs, and the price of growing
  beyond(p, l, home, dt) {
    const r = () => this.q(),
      S = p.knows;
    p.inventions ??= [];
    p.power ??= 0;
    p.comfort ??= 0;
    const age = (this.n - p.born) / DAY;
    this.cleared = cl(
      (home.filter((b) => b.k === 'house').length * 0.028 + p.power * 0.006) *
        (this.n < LORE_FROM ? 1 : Math.min(1.5, this.way(p, 'trees'))),
      0,
      0.75,
    );
    if (this.n >= LORE_FROM) {
      if (S.fire && this.n % DAY === 21 && this.way(p, 'fire') > 0.4) this.did(p, 'fire');
      const hunt = this.way(p, 'beasts');
      if (this.n % (DAY * 3) === 10 && r() < 0.4 * hunt) this.did(p, 'beasts');
      if (hunt !== 1) for (const o of this.L) if (o !== l && o.g.land > 0.5) o.pop *= 1 - 0.0016 * (hunt - 1);
    }
    if (this.n < HANDS_FROM && (S.mill || S.writing) && r() < (0.05 + Math.min(0.1, p.pop * 0.0011)) * dt) {
      const v = invent(r, this, p);
      p.inventions.push(v);
      p.power += v.force;
      p.comfort += v.comfort;
      this.say('invention', v.t, v.x, p.lineage);
      const op = home.filter((b) => b.k === 'invention');
      if (op.length >= 6) {
        const o = op[0];
        o.k = 'invention';
        o.v = v;
        o.b = this.n;
        o.d = DAY * 3;
      } else this.place(p, 'invention', DAY * 3, v);
    }
    if (age > 8 && r() < 0.014 * dt) this.say('custom', ...custom(r, this, p), p.lineage);
    const R = this.B.find((b) => b.r && b.p !== p.lineage && !b.read && this.n - b.r > DAY * 6);
    if (R && S.tools && r() < 0.1 * dt * this.way(p, 'ruins')) {
      this.did(p, 'ruins');
      for (const b of this.B) if (b.p === R.p && b.r) b.read = 1;
      const o = this.peoples.find((q) => q.lineage === R.p),
        e = r(),
        miss = Object.keys(o?.knows || {}).filter(
          (k) => !S[k] && k !== 'crossing' && TECH.find((t) => t[0] === k)[1].every((a) => S[a]),
        );
      if (o) {
        if (this.n >= LORE_FROM) dig({ n: this.n }, { m: this, k: this.geo.k }, p, o);
        if (e < 0.45 && miss.length) {
          const k = miss[(r() * miss.length) | 0];
          S[k] = this.n;
          this.say(
            'relic',
            'There was something under the grass',
            `${The(p.name)} found the homes of ${the(o.name)}. They looked for a long time, then understood how it was done.`,
            p.lineage,
          );
          this.discover(p, k, 1);
          this.taught(p, o, this.craft?.[keyOf(o)]);
        } else if (e < 0.75) {
          this.say(
            'relic',
            'They keep away from the ruins',
            `${The(p.name)} walk the long way around the place where ${the(o.name)} used to live.`,
            p.lineage,
          );
          R.taboo = 1;
        } else {
          this.say(
            'relic',
            'Flowers on the ruins',
            `They do not know who ${the(o.name)} were, but now and then someone leaves a flower.`,
            p.lineage,
          );
          R.flowers = 1;
        }
      }
    }
    const weight =
      Math.max(0, p.power - 14) * 0.0006 + Math.max(0, this.cleared - 0.6) * 0.012 + Math.max(0, age - 110) * 0.00006;
    if (r() < weight * dt) {
      const e = r(),
        u = p.inventions[p.inventions.length - 1],
        c =
          this.cleared > 0.6 && e < 0.45
            ? ['Not a tree left', 'They cut down the last one too. Then winter came.']
            : u && e < 0.6
              ? ['An experiment', `They were trying to improve ${u.ref}. There was a light until morning.`]
              : e < 0.8
                ? ['They drifted apart', 'One argument, then another. In the end no one lit the big fire any more.']
                : [
                    'One night they left',
                    'The doors were open and the bread was still on the table. No one knows where they went.',
                  ];
      this.say('end', c[0], c[1], p.lineage);
      if (u && e >= 0.45 && e < 0.6) {
        this.dust = Math.max(this.dust, 0.5);
        for (const k of ['fern', 'tree', 'flow']) this[k] *= 0.5;
      }
      this.collapse(p);
    }
  }
  discover(p, k, silent, how) {
    const N = The(p.name),
      t = {
        fire: ['The first fire', 'For the first time, there is a light at night.'],
        tools: ['A sharpened stone', `${N} made something that did not exist before.`],
        tent: ['A shelter', 'Hides and branches. No more sleeping in the rain.'],
        hut: ['The first house', 'With a door. No one had taught them that.'],
        field: ['They plant seeds', 'They have understood that you only need to wait.'],
        boats: ['A boat', 'The sea is no longer the end of the world.'],
        crossing: ['The bridge', 'The other bank is home now.'],
        orchard: ['An orchard', 'Trees planted for whoever comes next.'],
        lanterns: ['Lanterns', 'Evenings are not scary any more.'],
        mill: ['The mill', 'The wind works for them.'],
        masonry: ['Walls of stone', 'They build things that will outlast them.'],
        writing: ['The first marks', `${N} are writing. What, no one can say.`],
        market: ['The market', 'They trade apples, nets and news.'],
        tower: ['The clock tower', 'They have decided to count time.'],
        lighthouse: ['The lighthouse', 'A light for those coming back from the sea.'],
        festival: ['The first party', 'Music until late.'],
        stars: ['They watch the stars', 'There is a dome on the hill. It only opens at night.'],
        flight: ['Someone is flying', 'A colourful balloon has left the ground.'],
        rocket: ['A rising fire', 'The island is not enough for them any more.'],
      }[k];
    if (!silent) this.say('discovery', t[0], how || t[1], p.lineage);
    const D = DAY;
    if (k === 'fire') this.B.push({ k: 'fire', x: p.x, y: p.y, b: this.n, d: 1, p: p.lineage });
    else if (k === 'crossing')
      this.B.push({ k: 'crossing', x: this.geo.br[0], y: this.geo.br[1], b: this.n, d: D * 2.5, p: p.lineage });
    else if (k === 'boats')
      this.B.push({ k: 'dock', x: this.geo.dock[0], y: this.geo.dock[1], b: this.n, d: D * 2, p: p.lineage });
    else if (k === 'mill') this.B.push({ k, x: this.geo.sl.mill[0], y: this.geo.sl.mill[1], b: this.n, d: D * 3, p: p.lineage });
    else if (k === 'lighthouse')
      this.B.push({ k, x: this.geo.sl.lighthouse[0], y: this.geo.sl.lighthouse[1], b: this.n, d: D * 4, p: p.lineage });
    else if (k === 'stars')
      this.B.push({ k, x: this.geo.sl.stars[0], y: this.geo.sl.stars[1], b: this.n, d: D * 4, p: p.lineage });
    else if (k === 'rocket')
      this.B.push({ k, x: this.geo.sl.rocket[0], y: this.geo.sl.rocket[1], b: this.n, d: D * 9, p: p.lineage });
    else if (k === 'tower' || k === 'market' || k === 'writing')
      this.place(p, k === 'writing' ? 'stones' : k, D * (k === 'tower' ? 3.5 : 1));
  }
  place(p, k, d, v) {
    this.did(p, k === 'field' || k === 'orchard' ? 'field' : 'build');
    if (k === 'house') this.did(p, 'trees');
    const bridge = !this.geo.br || this.B.some((b) => b.k === 'crossing' && !b.r && this.n > b.b + b.d),
      r = () => this.f();
    let best = null,
      bs = -1e9;
    this.geo.H.forEach((h, i) => {
      if (h[2] !== p.side && !bridge) return;
      const u = this.B.find((b) => b.i === i);
      if (u && !u.r) return;
      const dd = Math.sqrt((h[0] - p.x) * (h[0] - p.x) + (h[1] - p.y) * (h[1] - p.y) * 1.7);
      if (dd < 56) return;
      if (this.n >= PLOT_FROM && !(h.ok ??= firm(this.geo, h[0], h[1]))) return; // not on the sand, not on the edge of the hill
      let v = -dd * 0.004 + r() * 0.18; // a village is a village: close together, around its fire
      if (k === 'field') v = -Math.abs(dd - 300) * 0.004 + r() * 0.5;
      if (k === 'house') v += (p.sea > 0.5 ? (h[0] + h[1]) * 0.0009 : 0) + (p.soil > 0.6 ? -h[3] * 0.0012 : 0);
      if (u && u.r) v += 0.1;
      if (v > bs) {
        bs = v;
        best = i;
      }
    });
    if (best == null) return;
    const old = this.B.find((b) => b.i === best);
    if (old) this.B = this.B.filter((b) => b !== old);
    const h = this.geo.H[best];
    this.B.push({
      k,
      i: best,
      x: h[0],
      y: h[1],
      side: h[2],
      b: this.n,
      d: Math.max(2, d | 0),
      p: p.lineage,
      v: v || (k === 'house' ? (r() < 0.55 ? p.roof % 3 : (r() * 3) | 0) : (r() * 3) | 0),
      s: 0.86 + r() * 0.16,
      up: 0,
      re: old ? 1 : 0,
    });
    if (old && old.k !== 'tent' && !this.flag.re) {
      this.flag.re = 1;
      this.say('nature', 'On top of the ruins', 'Someone is building again where others used to live.');
    }
  }
  damage(q) {
    const p = this.people;
    if (!p) return;
    p.pop *= 1 - q * 0.45;
    let k = 0;
    for (const b of this.B)
      if (b.p === p.lineage && !b.r && b.k !== 'fire' && this.f() < q * 0.55) {
        b.r = this.n;
        k++;
      }
    for (const t of ['crossing', 'mill', 'lighthouse', 'stars', 'rocket', 'tower', 'market'])
      if (p.knows[t] && !this.B.some((b) => b.k === (t === 'boats' ? 'dock' : t) && !b.r && b.p === p.lineage)) delete p.knows[t];
    if (k)
      this.say(
        'damage',
        k === 1 ? 'One roof fewer' : 'Starting again from here',
        `${k === 1 ? 'One building has fallen' : k + ' buildings have fallen'}. ${The(p.name)} are already picking up the planks.`,
      );
  }
  collapse(p) {
    p.alive = false;
    p.died = this.n;
    for (const b of this.B) if (b.p === p.lineage && !b.r) b.r = this.n;
    this.flag.re = 0;
    this.say(
      'ruins',
      `The homes of ${the(p.name)} are empty`,
      'No one is quite sure what happened. The grass is already coming in through the doors.',
      p.lineage,
    );
    const l = this.L.find((o) => o.id === p.lineage);
    if (l) {
      l.pop *= 0.3;
      l.g.brain *= 0.8;
      l.g.hand *= 0.8;
    }
  }
  era() {
    const p = this.people,
      L = this.L;
    if (p && (p.power || 0) > 16) return 'The age of wonders';
    const ml = Math.max(0, ...L.filter((l) => l.g.land > 0.5).map((l) => l.g.size));
    if (this.dust > 0.35) return 'The dark days';
    if (p) {
      const S = p.knows;
      return S.rocket
        ? 'Looking up'
        : S.tower && p.pop > 45
          ? 'The town'
          : S.hut
            ? 'The village'
            : S.fire
              ? 'The age of fire'
              : 'The first people';
    }
    if (this.peoples.length) return 'After them';
    if (!this.flag.land) return this.moss > 0.2 ? 'The green island' : 'The sea wakes up';
    if (ml > 0.62) return 'The age of giants';
    return 'The first footsteps';
  }
  vecchia() {
    const m = Object.create(Island.prototype);
    return Object.assign(m, structuredClone({ ...this }));
  }
}
