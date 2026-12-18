import { Archipelago, DAY, byHour } from './archipelago.js';
import { The, keyOf, the } from './island.js';
import {
  beginFrame,
  drawIsland,
  takeLights,
  takeSpots,
  takeCrowd,
  lookOf,
  alien,
  ship,
  fish,
  beast,
  folk,
  coasts,
  SHALLOW,
  hs,
  inventionPortrait,
  thumb,
  drama,
  raider,
} from './draw.js';
import { SEED, KEEPERS } from './config.js';
import { hoursNow as worldNow, minutesAgo, paceNow, setClock, wall } from './time.js';
import { KNOWN, chapters, icon, knows, weight } from './chapters.js';
import { standing, who as whoOf } from './ties.js';
import { open } from './save.js';
import { islandNames } from './names.js';
import { LANGS, choose, keep as untouched, lang, legends as W, pagesFrom, translate } from './i18n.js';
pagesFrom(() => pages);
import { loreOf, telling, titleOf } from './legends.js';
import { retell } from './retell.js';
import { sound } from './sound.js';
import { guide, place } from './guide.js';
import { aimOf } from './visits.js';
import { along, way } from './routes.js';
import { asks, dice, first, late, listen, outdated, pages, past, tell } from './news.js';
const $ = (i) => document.getElementById(i),
  cv = $('world'),
  g = cv.getContext('2d'),
  still = matchMedia('(prefers-reduced-motion: reduce)').matches,
  T = Math.PI * 2,
  cl = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v),
  ease = (t) => {
    t = cl(t);
    return t * t * (3 - 2 * t);
  },
  esc = (s) => String(s).replace(/[&<>"']/g, (m) => `&#${m.charCodeAt(0)};`);
const plural = (d, t = 'day') => (d === 1 ? '1 ' + t : d + ` ${t}s`),
  hoursNow = () => Math.max(1, worldNow()),
  w = globalThis.WORLD, // from main.js, a few days behind
  total = Math.floor(hoursNow()),
  stride = Math.max(6, Math.ceil((total - w.n) / 240)),
  start = w.n, // where this page came in
  phenomena = [];
const naming = islandNames(SEED),
  islandName = (k) => naming(w.I[k]);
untouched(w.I.map((i) => islandName(i.k)));
w.heard = pages;
w.asked = asks;
// An island that someone keeps can be shown by a link: ?keeper=name. The link only says where to look. Nobody signs in, and
// nothing is remembered: whoever opens the page, from anywhere, starts from Meanwhile, the heart of it all.
const ask = new URLSearchParams(location.search),
  asked = /^[a-z\d-]{1,39}$/i.test(ask.get('keeper') || '') ? ask.get('keeper').toLowerCase() : '',
  store = (k, v) => {
    try {
      return v === undefined ? localStorage.getItem(k) : localStorage.setItem(k, v);
    } catch {
      return null;
    }
  };
const of = (i, name) => !!name && i.keeper?.name.toLowerCase() === name,
  own = (i) => of(i, asked),
  // since when can it be seen from here? An island that someone keeps, since it rose from the sea: whoever watches sees it,
  // even if nobody in the world knows it is there yet. The others, the ones the world makes by itself, once they are found
  since = (i) => (i.keeper ? i.keeper.from : i.seen),
  friend = () => w.I.find((i) => of(i, asked));
// how much of the fog around an island is gone. A keeper does not have to wait for it
const clear = (i, n) => ease((i.keeper ? 0.62 : 0) + (n - since(i)) / (DAY * 1.2));
let snapshots = [],
  opened = start; // the first hour this page has seen with its own eyes: what came before has to be lived again
const snap = (world = w, into = snapshots) => {
    for (const i of world.I)
      if (since(i) >= 0) {
        const { history, dead, names, s, r2, geo, craft, strange, ...k } = i.m;
        (into[i.k] ??= []).push({ ...structuredClone(k), era: i.m.era() });
      }
  },
  advance = (world = w, into = snapshots, every = stride) => {
    world.step();
    if (world.n % every === 0 || world.I.some((i) => since(i) === world.n)) snap(world, into);
  };
snap();
while (w.n < total) advance();
// a tab left open for days does not keep every picture it ever took
const tidy = () => {
  if (w.n - opened < 60 * DAY || browsing || film) return;
  opened = w.n - 40 * DAY;
  snapshots = snapshots.map((F) => F.filter((q) => q.n >= opened));
  memory = null;
};
// The past before that. Nobody needs it until they ask for it: then the page takes the last save before that moment
// and lives it again from there, a little at a time, so that nothing ever stops.
let memory = null, // what is being lived again: { from, to, F, every }
  wish = null; // the moment someone is waiting for. Only the last one counts
const EARLY = 45 * DAY; // the beginning can always be lived again, from the bare rock
const reach = (n) => n >= opened || n >= first || n <= EARLY;
const remember = async (n, end, f) => {
  if (memory && memory.from <= n && memory.to >= end) return f();
  const me = (wish = {});
  ult = '';
  const s = past.filter((s) => s.n <= n).pop();
  let old = null;
  if (s)
    try {
      old = await open(s.file, SEED, pages, dice, asks);
    } catch {}
  if (!old && (first === 0 || n <= EARLY)) old = new Archipelago(SEED, pages, dice, asks);
  if (wish !== me) return;
  if (!old) return (wish = null);
  while (old.n < n - 2 * DAY) {
    const t = performance.now();
    while (old.n < n - 2 * DAY && performance.now() - t < 22) old.step();
    await new Promise((g) => setTimeout(g, 4));
    if (wish !== me) return;
  }
  const M = { from: old.n, to: old.n, F: [] },
    every = Math.max(6, Math.ceil((end - old.n) / 300));
  snap(old, M.F);
  while (old.n < end) {
    const t = performance.now();
    while (old.n < end && performance.now() - t < 22) advance(old, M.F, every);
    await new Promise((g) => setTimeout(g, 4));
    if (wish !== me) return;
  }
  if (old.n % every) snap(old, M.F);
  M.to = old.n;
  memory = M;
  wish = null;
  ult = '';
  f();
};
const SMOOTH = ['T', 'dust', 'snow', 'moss', 'fern', 'tree', 'flow', 'ground'];
function stateAt(i, n) {
  const F = (n < opened && memory && n <= memory.to ? memory.F : snapshots)[i.k];
  if (!F || n >= w.n - 1) return i.m;
  let a = 0,
    b = F.length - 1;
  while (a < b) {
    const m = (a + b + 1) >> 1;
    F[m].n <= n ? (a = m) : (b = m - 1);
  }
  const A = F[a],
    Z = F[a + 1];
  if (!Z) return i.m;
  const u = cl((n - A.n) / (Z.n - A.n)),
    o = { ...Z };
  for (const k of SMOOTH) o[k] = A[k] + (Z[k] - A[k]) * u;
  if (Z.meteor > n) o.meteor = A.meteor;
  if (Z.eru > n) o.eru = A.eru;
  o.B = Z.B.filter((q) => q.b <= n).map((q) => (q.r && q.r > n ? { ...q, r: 0 } : q));
  for (const q of A.B) if (u < 0.5 && !o.B.some((z) => z.b === q.b && z.x === q.x)) o.B.push(q);
  const pa = new Map(A.L.map((l) => [l.id, l.pop]));
  o.L = Z.L.map((l) => ({ ...l, pop: (pa.get(l.id) ?? 0) * (1 - u) + l.pop * u }));
  for (const l of A.L) if (!Z.L.some((z) => z.id === l.id)) o.L.push({ ...l, pop: l.pop * (1 - u) });
  o.peoples = Z.peoples.filter((p) => p.born <= n);
  return o;
}
// ---------- camera ----------
let VW = 0,
  VH = 0,
  dpr = 1,
  cx = 680,
  cy = 500,
  z = 0.6,
  tx = null,
  now = w.n,
  film = null,
  browsing = false,
  N = 0,
  G = 0, // the warm light of the first and the last hours of the day
  dawn = true,
  glow = null, // for scripts: a light chosen by hand
  bn = -1,
  ult = '',
  focused = 0,
  spots = [], // named ones on screen, refreshed at every frame
  crowd = [], // everybody else
  reading = null, // the one whose story is open
  species = null; // or the creature whose page is open: {i, id}
const centreOf = (i) => [i.x + 680, i.y + 500],
  known = (n) => w.I.filter((i) => since(i) >= 0 && since(i) <= n);
const resize = () => {
  const r = cv.getBoundingClientRect();
  dpr = Math.min(2, devicePixelRatio || 1);
  VW = r.width;
  VH = r.height;
  cv.width = VW * dpr;
  cv.height = VH * dpr;
};
// the panel covers a part of the world: what matters stays in the middle of the rest
let pad = { x: 0, y: 0 };
const zI = (s) => {
  const a = VW - pad.x,
    b = VH - pad.y;
  return Math.min(a / (1330 * s + 60), b / (900 * s + 70), 1.15) * (a < 560 && b > a * 1.3 ? 1.2 : 1);
};
const fit = (I) => {
  let a = 1e9,
    b = -1e9,
    c = 1e9,
    d = -1e9;
  for (const i of I) {
    const [x, y] = centreOf(i),
      s = i.geo.s;
    a = Math.min(a, x - 680 * s);
    b = Math.max(b, x + 680 * s);
    c = Math.min(c, y - 470 * s);
    d = Math.max(d, y + 540 * s);
  }
  const z = Math.max(0.04, Math.min((VW - pad.x) / (b - a + (VW < 560 ? 420 : 120)), (VH - pad.y - 100) / (d - c + 120), 1.1));
  return { x: (a + b) / 2 + pad.x / 2 / z, y: (c + d) / 2 + (pad.y / 2 + 24) / z, z };
};
const flyTo = (t, instantly) => {
    if (instantly) {
      cx = t.x;
      cy = t.y;
      z = t.z;
      tx = null;
    } else tx = t;
  },
  flyToIsland = (i, s) => {
    const [x, y] = centreOf(i),
      z = zI(i.geo.s);
    flyTo({ x: x + pad.x / 2 / z, y: y + 8 + pad.y / 2 / z, z }, s);
  };
const zoomA = (x, y, k) => {
  const nz = cl(z * k, 0.04, 2.2),
    wx = cx + (x - VW / 2) / z,
    wy = cy + (y - VH / 2) / z;
  z = nz;
  cx = wx - (x - VW / 2) / z;
  cy = wy - (y - VH / 2) / z;
  tx = null;
};
// ---------- what an island is known for ----------
// Nobody names it: an island becomes known for what keeps happening there, and for what sets it apart from the others. The
// same history gives the same name to everyone, and a new history can give it another one. Below a certain weight it is just
// its name
let nicks = { key: '', of: new Map() };
function traits(i, n) {
  const c = {},
    kinds = {};
  for (const e of E)
    if (e.i === i.k && e.n <= n) {
      c[e.t] = (c[e.t] || 0) + 1;
      kinds[e.k] = (kinds[e.k] || 0) + 1;
    }
  const m = stateAt(i, n),
    P = m.peoples?.find((p) => p.alive),
    done = (k) => m.B?.some((b) => b.k === k && !b.r && n >= b.b + b.d),
    sailed = w.routes.filter((r) => r.a === i.k && r.n <= n).length,
    giants = !P && m.L?.some((l) => l.g.land > 0.5 && l.g.size > 0.6 && l.pop > 2);
  return [
    [P?.empire ? 100 : 0, 'the island that rules'],
    [P?.lord ? 60 : 0, 'the island that pays'],
    [(c['The raid failed'] || 0) >= 2 ? 22 * c['The raid failed'] : 0, 'the island of the fires on the shore'],
    [(c['A raid'] || 0) >= 2 ? 16 * c['A raid'] : 0, 'the burned island'],
    [!P && (kinds.ruins || kinds.end) ? 50 : 0, 'the island of empty houses'],
    [giants ? 40 : 0, 'the island of giants'],
    [done('stars') || done('rocket') ? 36 : 0, 'the island that looks up'],
    [done('lighthouse') ? 30 : 0, 'the island of the light'],
    [(kinds.invention || 0) >= 3 ? 8 * kinds.invention : 0, 'the island of inventors'],
    [sailed >= 2 ? 13 * sailed : 0, 'the island of sailors'],
    [done('market') ? 25 : 0, 'the island of the market'],
    [(kinds.festival || 0) >= 3 ? 6 * kinds.festival : 0, 'the island of feasts'],
    [(kinds.ally || 0) >= 3 ? 7 * kinds.ally : 0, 'the island of friends'],
  ];
}
function nickOf(i, n) {
  const I = known(n),
    key = `${Math.floor(n / DAY)}:${E.length}:${I.length}`;
  if (nicks.key !== key) {
    // An island is known for what it does more than the others, and the rarer the better. What every island does tells
    // nothing apart, and the same name goes to two islands at most, the two that deserve it most
    const all = I.map((j) => [j, traits(j, n)]),
      names = all[0]?.[1].map(([, t]) => t) || [],
      claims = [];
    names.forEach((t, x) => {
      const v = all.map(([, T]) => T[x][0]),
        mean = v.reduce((a, b) => a + b, 0) / v.length,
        share = v.filter((q) => q > 0).length;
      all.forEach(([j], y) => {
        const d = (v[y] - mean) * (1 + (I.length - share) / I.length);
        if (v[y] > 0 && d >= 8) claims.push([d, j.k, t]);
      });
    });
    nicks = { key, of: new Map() };
    const given = {};
    for (const [, k, t] of claims.sort((a, b) => b[0] - a[0] || a[1] - b[1]))
      if (!nicks.of.has(k) && (given[t] || 0) < 2) {
        nicks.of.set(k, t);
        given[t] = (given[t] || 0) + 1;
      }
  }
  return nicks.of.get(i.k) || '';
}
// ---------- painting ----------
// What is going on between an island and the others, for the drawing: a war now, and how many days ago a raid came, a raid
// failed, the first boat landed. From what happened, so it is there again when a moment is seen again
const forced = {}; // island -> scene, set from the console or a script through __a.scenes
const dramaOf = (i, n) => {
  if (forced[i.k]) return forced[i.k]; // a scene asked for by hand, to look at it in the rehearsal world
  let raid = -1,
    held = -1,
    landed = -1;
  for (let k = E.length - 1; k >= 0 && n - E[k].n < 2.5 * DAY; k--) {
    const e = E[k];
    if (e.i !== i.k || e.n > n) continue;
    const d = (n - e.n) / DAY;
    if (e.t === 'A raid' && raid < 0) raid = d;
    else if (e.t === 'The raid failed' && held < 0) held = d;
    else if (e.t === 'The first boat' && landed < 0) landed = d;
  }
  const st = n > w.n - 2 ? standing(w, i) : [],
    war = st.some(([k]) => k === 'war'),
    under = st.some(([k]) => k === 'under');
  return war || under || raid >= 0 || held >= 0 || landed >= 0 ? { war, under, raid, held, landed } : null;
};
const fogCanvas = document.createElement('canvas'),
  ng = fogCanvas.getContext('2d'),
  thumbs = new Map();
let turn = 0;
const SEA = [142, 199, 195];
function drawPhenomenon(f, i, n) {
  const u = cl((n - f.from) / (DAY * 1.5)) * cl((f.a - n) / (DAY * 1.5)),
    t = still ? 0 : (wall() / 1000) % 864000,
    c = f.color,
    s = i.geo.s;
  g.globalAlpha = u;
  if (f.shape === 'lights')
    for (let k = 0; k < 3; k++) {
      g.globalAlpha = u * (0.12 + 0.3 * N);
      g.strokeStyle = c;
      g.lineWidth = 46;
      g.lineCap = 'round';
      g.beginPath();
      for (let q = 0; q <= 20; q++) {
        const x = 180 + q * 50,
          y = 90 + k * 46 + Math.sin(q * 0.5 + t * 0.3 + k) * 30;
        q ? g.lineTo(x, y) : g.moveTo(x, y);
      }
      g.stroke();
    }
  else if (f.shape === 'lanterns')
    for (let k = 0; k < 16; k++) {
      const x = 230 + hs(k, 3) * 900,
        q = (t * 0.012 + hs(k, 4)) % 1;
      g.globalAlpha = u * Math.sin(q * Math.PI);
      g.fillStyle = c;
      g.beginPath();
      g.ellipse(x + Math.sin(t * 0.4 + k) * 18, 720 - q * 560, 8, 10, 0, 0, T);
      g.fill();
    }
  else if (f.shape === 'fog')
    for (let k = 0; k < 7; k++) {
      g.globalAlpha = u * 0.3;
      g.fillStyle = c;
      g.beginPath();
      g.ellipse(200 + k * 160 + Math.sin(t * 0.1 + k) * 60, 520 + Math.sin(k * 2) * 130, 170, 52, 0, 0, T);
      g.fill();
    }
  g.globalAlpha = 1;
}
function whale(f, i, n) {
  const u = cl((n - f.from) / (DAY * 2)) * cl((f.a - n) / (DAY * 2)),
    t = still ? 0 : (wall() / 1000) % 864000,
    a = t * 0.017,
    s = i.geo.s,
    x = 680 + Math.cos(a) * 930 * s,
    y = 520 + Math.sin(a) * 610 * s,
    d = -Math.sin(a) > 0 ? 1 : -1;
  g.save();
  g.translate(x, y);
  g.scale(d, 1);
  g.globalAlpha = u * 0.42;
  g.fillStyle = f.color;
  g.beginPath();
  g.ellipse(0, 0, 210, 66, 0, 0, T);
  g.fill();
  const k = Math.sin(t * 0.8) * 20;
  g.beginPath();
  g.moveTo(-180, 0);
  g.quadraticCurveTo(-270, k, -330, -62 + k);
  g.quadraticCurveTo(-300, k, -330, 62 + k);
  g.quadraticCurveTo(-270, k, -180, 10);
  g.fill();
  g.beginPath();
  g.ellipse(10, 66, 62, 20, 0.6, 0, T);
  g.fill();
  g.globalAlpha = 1;
  g.restore();
}
// A name is shown only when it means something: the one being followed, the one the director is showing, the one under the
// pointer. Names everywhere turned the world into a crowd of labels
let star = null, // whoever the director is showing now
  hover = null; // whoever is under the mouse
function tags() {
  const placed = [];
  const one = chosen(),
    guests = crowd
      .filter((q, j) => q.v && q.v.id !== species?.v?.id && crowd.findIndex((o) => o.v === q.v) === j)
      .map((q) => ({ ...q, p: { id: -1, name: q.v.name } }));
  const all = [
    ...spots.filter((q) => q.p === star || q.p === hover),
    ...guests,
    ...(one ? [{ ...one, p: { name: species.v ? species.v.name : lineOf(species).name } }] : []),
  ].sort((a, b) => (b.p === reading || !b.p.id) - (a.p === reading || !a.p.id) || b.y - a.y);
  g.textAlign = 'center';
  for (const q of all) {
    const me = q.p === reading || !q.p.id;
    if (!me && z < 0.35) continue;
    const size = me ? 16 : 13.5;
    g.font = `600 ${size}px Fredoka,"Trebuchet MS",sans-serif`;
    const wd = g.measureText(q.p.name).width + 16,
      x = q.x,
      y = q.y - q.h - 10;
    if (!me && placed.some((o) => Math.abs(o.x - x) < (o.wd + wd) / 2 + 2 && Math.abs(o.y - y) < 22)) continue;
    placed.push({ x, y, wd });
    g.globalAlpha = me ? 1 : 0.86;
    g.fillStyle = me ? '#d9775a' : '#fdf6e6';
    g.beginPath();
    g.roundRect(x - wd / 2, y - size / 2 - 4, wd, size + 8, 12);
    g.fill();
    g.fillStyle = me ? '#fffaf0' : '#1f4443';
    g.fillText(q.p.name, x, y + size * 0.35);
  }
  g.globalAlpha = 1;
  g.textAlign = 'left';
}
function paint(n) {
  spots = [];
  crowd = [];
  const t = still ? 1000 : (wall() / 1000) % 864000,
    L = [],
    W2 = VW / 2,
    H2 = VH / 2,
    tr = (x, y) => [(x - cx) * z + W2, (y - cy) * z + H2],
    base = () => g.setTransform(dpr, 0, 0, dpr, 0, 0);
  base();
  g.globalAlpha = 1;
  g.fillStyle = `rgb(${SEA})`;
  g.fillRect(0, 0, VW, VH);
  // waves, anchored to the world
  const pa = Math.max(150, 150 * Math.pow(2, Math.round(Math.log2(0.62 / z)))),
    wa = Math.ceil((cx - W2 / z) / pa) - 1,
    wb = (cx + W2 / z) / pa,
    ha = Math.ceil((cy - H2 / z) / pa) - 1,
    hb = (cy + H2 / z) / pa;
  g.strokeStyle = '#dff0e4';
  g.lineWidth = Math.max(1.4, 3.4 * Math.min(1, z * 1.5));
  g.lineCap = 'round';
  g.globalAlpha = 0.55;
  g.beginPath();
  for (let j = ha; j < hb; j++)
    for (let i = wa; i < wb; i++) {
      const h = hs(i * 7 + j * 131, j);
      if (h > 0.34) continue;
      const [x, y] = tr((i + hs(i, j) * 0.8) * pa + Math.sin(t * 0.3 + h * 40) * 12, (j + hs(j, i + 9) * 0.8) * pa),
        q = Math.max(6, 13 * Math.min(1.2, z * 1.6)),
        b = Math.sin(t + h * 50) * q * 0.2;
      g.moveTo(x - q, y);
      g.quadraticCurveTo(x - q / 2, y - q * 0.45 + b, x, y);
      g.quadraticCurveTo(x + q / 2, y + q * 0.45 + b, x + q, y);
    }
  g.stroke();
  g.globalAlpha = 1;
  const vis = w.I.filter((i) => {
    const [x, y] = tr(i.x + 680, i.y + 500),
      s = i.geo.s;
    return Math.abs(x - W2) < W2 + 760 * s * z && Math.abs(y - H2) < H2 + 600 * s * z;
  });
  for (const i of vis)
    if (since(i) >= 0 && since(i) <= n) {
      const [x, y] = tr(i.x, i.y);
      g.setTransform(dpr * z, 0, 0, dpr * z, dpr * x, dpr * y);
      coasts(g, i.geo, { sea2: SHALLOW, foam: '#dff0e4' });
      for (const f of w.I[i.k] === i ? w.sights : [])
        if (f.island === i.k && f.shape === 'whale' && n >= f.from && n < f.a) whale(f, i, n);
    }
  // sea routes
  const ways = w.routes.filter((r) => r.n <= n).map((r) => [r, way(w.I[r.a], w.I[r.b], known(n))]);
  for (const [r, W] of ways) {
    if (!W) continue;
    const u = (t * 0.006 + r.b * 0.37) % 2,
      e = ease(u < 1 ? u : 2 - u),
      // between friends the way is golden, between enemies red. Only now: nobody wrote down what they were to each other
      A = whoOf(w.I[r.a]),
      B = whoOf(w.I[r.b]),
      T = n > w.n - 2 && A && B && w.ties?.[A < B ? `${A}|${B}` : `${B}|${A}`];
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.strokeStyle = T?.war ? '#e0705a' : T?.ally ? '#f6d27a' : '#f1fbf4';
    g.globalAlpha = 0.6;
    g.lineWidth = Math.max(1.5, 3 * z);
    g.setLineDash([Math.max(3, 10 * z), Math.max(6, 22 * z)]);
    g.beginPath();
    W.P.forEach((p, k) => (k ? g.lineTo(...tr(...p)) : g.moveTo(...tr(...p))));
    g.stroke();
    g.setLineDash([]);
    g.globalAlpha = 1;
    const [X, Y, right] = along(W, e),
      q = Math.max(z, 0.2),
      [sx, sy] = tr(X, Y);
    g.setTransform(dpr * q, 0, 0, dpr * q, dpr * sx, dpr * sy);
    ship(g, 0, 0, ['#d9775a', '#e6a157', '#6f93a8'][r.b % 3], right > 0 === u < 1 ? 1 : -1);
  }
  // a war on the sea: a few boats with dark sails go from whoever attacks to whoever is attacked, again and again
  if (n > w.n - 2)
    for (const [k, T] of Object.entries(w.ties || {})) {
      if (!T.war) continue;
      const [a, b] = k.split('|').map((x) => w.I.find((i) => whoOf(i) === x)),
        A = a?.k === T.war.by ? a : b,
        B = A === a ? b : a;
      if (!A || !B || A.seen < 0 || B.seen < 0) continue;
      const W = way(A, B, known(n));
      if (!W) continue;
      // in a wedge, wide enough that no boat sits on another, and only on open water: they fade before the beaches
      const u = (t * 0.0035 + A.k * 0.29) % 1,
        q = Math.max(z, 0.3) * 0.85,
        len = W.L.at(-1),
        boats = [];
      for (const [j, side] of [
        [0, 0],
        [1, 1],
        [1, -1],
      ]) {
        const v = u - (j * 80 * q) / z / len;
        if (v < 0.08 || v > 0.86) continue;
        const [X, Y, right] = along(W, v),
          [X2, Y2] = along(W, Math.min(1, v + 0.01)),
          d = Math.hypot(X2 - X, Y2 - Y) || 1,
          [sx, sy] = tr(X, Y);
        boats.push({
          x: sx + (-(Y2 - Y) / d) * side * 78 * q,
          y: sy + ((X2 - X) / d) * side * 78 * q * 0.6,
          a: Math.min(1, (0.86 - v) * 14, (v - 0.08) * 14),
          right,
        });
      }
      for (const o of boats.sort((p, r) => p.y - r.y)) {
        g.globalAlpha = o.a;
        g.setTransform(dpr * q, 0, 0, dpr * q, dpr * o.x, dpr * o.y);
        raider(g, o.right > 0 ? 1 : -1);
      }
      g.globalAlpha = 1;
    }
  // islands
  let refreshed = 0;
  vis
    .sort((a, b) => a.y - b.y)
    .forEach((i, ix) => {
      const [x, y] = tr(i.x, i.y);
      if (since(i) < 0 || since(i) > n) return;
      const v = stateAt(i, n);
      if (
        (reading && islandOf(reading) === i) ||
        species?.i === i ||
        (z > 0.4 && !film) ||
        z > 0.5 ||
        (z > 0.2 && i === nearest(n))
      ) {
        g.setTransform(dpr * z, 0, 0, dpr * z, dpr * x, dpr * y);
        beginFrame(N, t);
        drama(dramaOf(i, n));
        drawIsland(g, v, i.geo, n, x, y, z, i.lives.cast(n), w.visits.here(i.k, n), w.visits.station(i.k, n));
        L.push(...takeLights());
        spots.push(...takeSpots());
        crowd.push(...takeCrowd().map((q) => ({ ...q, i })));
      } else {
        let p = thumbs.get(i.k);
        if (!p) {
          p = { c: document.createElement('canvas'), l: [], t: 0 };
          p.c.width = 1440 * 0.5;
          p.c.height = 1120 * 0.5;
          thumbs.set(i.k, p);
        }
        if (!p.t || ((turn + ix) % Math.max(2, vis.length) === 0 && refreshed++ < 2)) {
          const q = p.c.getContext('2d');
          q.setTransform(1, 0, 0, 1, 0, 0);
          q.clearRect(0, 0, 720, 560);
          q.setTransform(0.5, 0, 0, 0.5, 20, 40);
          beginFrame(N, t);
          thumb(true);
          drama(dramaOf(i, n));
          drawIsland(q, v, i.geo, n, 0, 0, 1, i.lives.cast(n), w.visits.here(i.k, n), w.visits.station(i.k, n));
          thumb(false);
          p.l = takeLights();
          p.t = 1;
        }
        base();
        g.drawImage(p.c, x - 40 * z, y - 80 * z, 1440 * z, 1120 * z);
        for (const l of p.l) L.push([x + l[0] * z, y + l[1] * z, l[2] * z, l[3]]);
      }
      g.setTransform(dpr * z, 0, 0, dpr * z, dpr * x, dpr * y);
      for (const f of w.sights) if (f.island === i.k && f.shape !== 'whale' && n >= f.from && n < f.a) drawPhenomenon(f, i, n);
      if (v.dust > 0.02) {
        const q = g.createRadialGradient(680, 500, 200 * i.geo.s, 680, 500, 760 * i.geo.s);
        q.addColorStop(0, `rgba(105,90,102,${v.dust * 0.5})`);
        q.addColorStop(0.6, `rgba(105,90,102,${v.dust * 0.42})`);
        q.addColorStop(1, 'rgba(105,90,102,0)');
        g.fillStyle = q;
        g.fillRect(-200, -200, 1760, 1400);
      }
      const me = (n - v.meteor) / DAY;
      if (me >= -0.2 && me < 1.3) {
        const u = cl((me + 0.2) / 0.35);
        if (u < 1)
          for (let q = 0; q < 14; q++) {
            g.globalAlpha = (1 - q / 14) * 0.8;
            g.fillStyle = q < 3 ? '#fff3cf' : '#f2a65f';
            g.beginPath();
            g.arc(1250 - u * 560 + q * 26, -60 + u * 520 - q * 24, 26 - q * 1.5, 0, T);
            g.fill();
          }
        else {
          base();
          g.globalAlpha = cl(1.2 - (me - 0.15) * 1.3);
          g.fillStyle = '#fff1d6';
          g.fillRect(0, 0, VW, VH);
        }
        g.globalAlpha = 1;
      }
    });
  turn++;
  // where something big has just happened, rings spread on the sea, like a stone thrown in the water: seen from far away
  // When it happens out of sight, a small sign on the edge of the screen points to it for a while: tap it to go there.
  // Nobody is moved anywhere they did not ask to go
  const T0 = performance.now();
  pings = pings.filter((p) => T0 - p.t0 < 25000);
  arrows = [];
  base();
  for (const p of pings) {
    const i = w.I[p.i],
      [X, Y] = tr(i.x + 680, i.y + 500),
      R = 600 * i.geo.s * z;
    if (X < -R * 0.6 || X > VW + R * 0.6 || Y < -R * 0.4 || Y > VH + R * 0.4) {
      const m = 38,
        top = 92,
        bottom = VH - 120,
        dx = X - VW / 2,
        dy = Y - VH / 2,
        k = Math.min((VW / 2 - m) / Math.abs(dx || 1), ((dy < 0 ? VH / 2 - top : bottom - VH / 2) || 1) / Math.abs(dy || 1)),
        ax = VW / 2 + dx * k,
        ay = VH / 2 + dy * k,
        a = Math.atan2(dy, dx),
        pulse = 1 + Math.sin(T0 / 260) * 0.08,
        fade = Math.min(1, (25000 - (T0 - p.t0)) / 2000);
      g.globalAlpha = fade;
      g.fillStyle = '#fdf6e6';
      g.beginPath();
      g.arc(ax, ay, 20 * pulse, 0, T);
      g.fill();
      g.fillStyle = p.c;
      g.beginPath();
      g.arc(ax, ay, 13 * pulse, 0, T);
      g.fill();
      g.beginPath();
      g.moveTo(ax + Math.cos(a) * 31 * pulse, ay + Math.sin(a) * 31 * pulse);
      g.lineTo(ax + Math.cos(a + 0.5) * 20, ay + Math.sin(a + 0.5) * 20);
      g.lineTo(ax + Math.cos(a - 0.5) * 20, ay + Math.sin(a - 0.5) * 20);
      g.fill();
      g.globalAlpha = 1;
      arrows.push({ x: ax, y: ay, i, p });
      continue;
    }
    if (T0 - p.t0 > 7000) continue;
    for (let k = 0; k < 3; k++) {
      const u = ((T0 - p.t0) / 2400 + k / 3) % 1,
        fade = Math.min(1, (7000 - (T0 - p.t0)) / 1500);
      g.globalAlpha = (1 - u) * fade;
      g.strokeStyle = p.c;
      g.lineWidth = Math.max(3, 12 * z) * (1 - u * 0.6);
      g.beginPath();
      g.ellipse(X, Y, (560 + u * 700) * z, (380 + u * 470) * z, 0, 0, T);
      g.stroke();
    }
  }
  g.globalAlpha = 1;
  // fog: it opens only where someone has arrived
  base();
  const k = 7,
    fw = Math.ceil(VW / k) + 2,
    fh = Math.ceil(VH / k) + 2;
  if (fogCanvas.width !== fw || fogCanvas.height !== fh) {
    fogCanvas.width = fw;
    fogCanvas.height = fh;
  }
  ng.globalCompositeOperation = 'source-over';
  ng.globalAlpha = 1;
  ng.clearRect(0, 0, fw, fh);
  ng.fillStyle = '#e6efec';
  ng.fillRect(0, 0, fw, fh);
  ng.globalCompositeOperation = 'destination-out';
  const hole = (X, Y, R) => {
    const [x, y] = tr(X, Y),
      r = (R * z) / k;
    if (r < 1) return;
    const q = ng.createRadialGradient(x / k, y / k, r * 0.62, x / k, y / k, r);
    q.addColorStop(0, '#000');
    q.addColorStop(1, '#0000');
    ng.fillStyle = q;
    ng.fillRect(x / k - r, y / k - r, r * 2, r * 2);
  };
  const N_ = known(n);
  for (const i of N_) hole(i.x + 680, i.y + 500, (1010 * i.geo.s + 150) * (i.k ? clear(i, n) : 1));
  for (const [r, W] of ways)
    for (let q = 1; W && q < 11; q++) {
      if ((n - r.n) / DAY < q / 11 - 0.3) continue;
      const [x, y] = along(W, q / 11);
      hole(x, y, 430);
    }
  g.globalAlpha = 0.97;
  g.drawImage(fogCanvas, 0, 0, fw, fh, 0, 0, fw * k, fh * k);
  g.globalAlpha = 1;
  const dn = (X, Y) => {
      let m = 1e9;
      for (const i of N_) {
        const s = i.geo.s,
          q = Math.hypot(X - i.x - 680, (Y - i.y - 500) * 1.05) - (960 * s + 90) * (i.k ? clear(i, n) : 1);
        m = Math.min(m, q);
      }
      return m;
    },
    pc = Math.max(330, 330 * Math.pow(2, Math.round(Math.log2(0.3 / z))));
  for (let j = Math.floor((cy - H2 / z) / pc) - 1; j < (cy + H2 / z) / pc + 1; j++)
    for (let i = Math.floor((cx - W2 / z) / pc) - 1; i < (cx + W2 / z) / pc + 1; i++) {
      const h = hs(i + 500, j + 500),
        X = (i + hs(i + 9, j + 3)) * pc + Math.sin(t * 0.03 + h * 9) * 70,
        Y = (j + hs(j + 5, i + 8)) * pc,
        q = dn(X, Y);
      if (q < 0 || (q > pc * 2.6 && h > 0.5)) continue;
      const [x, y] = tr(X, Y),
        s = (0.6 + h * 0.7) * pc * z * 0.42;
      g.globalAlpha = cl(q / 160) * 0.8;
      for (const [a, b, r, c] of [
        [0, 0.16, 1, '#cfdfdd'],
        [-0.55, 0.06, 0.62, '#dde9e6'],
        [0.5, 0.1, 0.7, '#dde9e6'],
        [0, -0.1, 0.82, '#f3f8f5'],
        [-0.3, -0.2, 0.5, '#fbfdfb'],
      ]) {
        g.fillStyle = c;
        g.beginPath();
        g.ellipse(x + a * s, y + b * s, r * s * 0.7, r * s * 0.36, 0, 0, T);
        g.fill();
      }
    }
  g.globalAlpha = 1;
  base();
  if (G > 0.01) {
    // morning light is pink, evening light is orange; both soft, and gone by full day or full night
    g.globalCompositeOperation = 'multiply';
    g.globalAlpha = G * 0.45;
    g.fillStyle = dawn ? '#ffe3e0' : '#ffdcb4';
    g.fillRect(0, 0, VW, VH);
    g.globalCompositeOperation = 'screen';
    g.globalAlpha = G * 0.2;
    g.fillStyle = dawn ? '#ffb0c0' : '#ffad62';
    g.fillRect(0, 0, VW, VH);
    g.globalCompositeOperation = 'source-over';
    g.globalAlpha = 1;
  }
  if (N > 0) {
    g.globalCompositeOperation = 'multiply';
    g.globalAlpha = N;
    g.fillStyle = '#7f86c6';
    g.fillRect(0, 0, VW, VH);
    g.globalAlpha = 1;
    g.globalCompositeOperation = 'screen';
    for (const [x, y, r, q] of L) {
      if (x < -r || y < -r || x > VW + r || y > VH + r || r < 1.5) continue;
      const a = g.createRadialGradient(x, y, 0, x, y, r);
      a.addColorStop(0, `rgba(255,190,96,${0.62 * N * q})`);
      a.addColorStop(0.35, `rgba(240,140,70,${0.24 * N * q})`);
      a.addColorStop(1, 'rgba(220,110,60,0)');
      g.fillStyle = a;
      g.fillRect(x - r, y - r, r * 2, r * 2);
    }
    g.globalCompositeOperation = 'source-over';
  }
  tags();
  // names
  if (z < Math.min(0.5, zI(1) * 0.75) && N_.length > 1) {
    g.textAlign = 'center';
    g.font = '600 15px Fredoka,"Trebuchet MS",sans-serif';
    for (const i of N_) {
      if (!i.keeper && since(i) + DAY * 0.6 > n) continue;
      const [x, y] = tr(i.x + 680, i.y + 500 + 400 * i.geo.s + 70);
      g.fillStyle = N > 0.5 ? '#fff3dc' : '#1f4443';
      g.fillText(islandName(i.k), x, y + 6);
      const nick = nickOf(i, n);
      if (nick) {
        g.font = '500 13px Fredoka,"Trebuchet MS",sans-serif';
        g.globalAlpha = 0.8;
        g.fillText(translate(nick), x, y + 24);
        g.globalAlpha = 1;
        g.font = '600 15px Fredoka,"Trebuchet MS",sans-serif';
      }
    }
    g.textAlign = 'left';
  }
}
// ---------- words on the page ----------
const hour = () => {
    const p = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Europe/Rome',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    }).formatToParts(wall());
    return +p.find((x) => x.type === 'hour').value + p.find((x) => x.type === 'minute').value / 60;
  },
  // golden hours: a little after the sun comes up and a little before it goes down
  warmAt = (h) => Math.max(0, 1 - Math.abs(h - 6.9) / 1.3, 1 - Math.abs(h - 17.6) / 1.5),
  nightAt = (h) => (h < 6 ? 1 : h < 8 ? (8 - h) / 2 : h < 16.5 ? 0 : h < 19 ? (h - 16.5) / 2.5 : 1),
  dayOf = (n) => Math.floor(n / DAY) + 1;
const KIND_COLOR = {
  ally: '#f6d27a',
  apart: '#c9b18a',
  war: '#e0705a',
  peace: '#a9d6a0',
  empire: '#c58bb0',
  free: '#9cc5a1',
  leap: '#e8a3b4',
  people: '#f5bd8a',
  discovery: '#f6d27a',
  invention: '#f0a86b',
  nature: '#9cc5a1',
  meteor: '#b58a9c',
  frost: '#b9d3e6',
  volcano: '#e8835a',
  festival: '#f0a08f',
  damage: '#b0a89c',
  ruins: '#b0a89c',
  lost: '#9fb3b8',
  end: '#8d7d86',
  beginning: '#8ec7c3',
  voyage: '#6fb0b4',
  meeting: '#8fc3c9',
  relic: '#c9b18a',
  custom: '#d8c3e6',
  mystery: '#a78bd0',
  wonder: '#7fb8a4',
  legend: '#c58bb0',
  life: '#e58fa2',
  visit: '#6d84d1',
};
let E = [],
  arrows = [], // the signs on the edge of the screen, to be tapped: { x, y, i }
  pings = [], // rings on the sea where something big has just happened: { i, t0, c }
  pinged = w.n;
const events = () => {
  E = w
    .events(w.I.filter((i) => i.seen < 0 && i.keeper))
    .filter((e) => e.k !== 'farewell' && (e.i === 0 || e.n >= since(w.I[e.i])))
    // a legend is told in the language of whoever is listening
    .map((e) => (e.lg ? { ...e, t: e.lt ? e.t : titleOf(e.lg, W), x: telling(e.lg, W) } : retell(e, w.I[e.i])));
  // what happens between two islands is told on both: everywhere, once is enough
  const last = new Map();
  for (const e of E) {
    const k = e.t + e.x,
      o = last.get(k);
    if (o && o.i !== e.i && e.n - o.n <= 2) e.twin = 1;
    else last.set(k, e);
  }
};
events();
const nearest = (n) => {
  let b = w.I[0],
    d = 1e9;
  for (const i of known(n)) {
    const [x, y] = centreOf(i),
      q = Math.hypot(x - cx + pad.x / 2 / z, y - cy + pad.y / 2 / z) / i.geo.s;
    if (q < d) {
      d = q;
      b = i;
    }
  }
  return b;
};
function statusLine(i, n) {
  const m = i.m,
    b = m.B.find((b) => !b.r && n < b.b + b.d && n >= b.b);
  const guest = w.visits.here(i.k, n).find((v) => v.to > n),
    odd = w.visits.tales.filter((e) => e.i === i.k && e.n <= n && n - e.n < 2 * DAY).pop();
  if (odd) return odd.t + '.';
  if (guest) return `The ${guest.name} are here.`;
  if (b)
    return b.k === 'invention'
      ? b.v.sk
        ? `They are making ${b.v.ref}.`
        : `They are building ${b.v.t.toLowerCase()}.`
      : {
          house: 'They are building a house.',
          field: 'They are digging a new field.',
          crossing: 'They are finishing the bridge.',
          dock: 'They are nailing down the dock.',
          mill: 'The mill is not finished yet.',
          lighthouse: 'The lighthouse grows a little every day.',
          tower: 'The tower is not finished yet.',
          stars: 'They are putting up a dome.',
          rocket: 'There is something under the scaffolding.',
          orchard: 'They are planting an orchard.',
          market: 'They are setting up the market stalls.',
          tent: 'They are pitching a tent.',
          stones: 'They are raising great stones.',
        }[b.k] || 'They are at work.';
  // the same line for the whole day, another one tomorrow
  const day = (...a) => a[(dayOf(n) + i.k * 3) % a.length],
    P = m.people && The(m.people.name);
  if (m.rain > 0.65)
    return P ? day('It is pouring.', 'It is pouring. Everyone is inside, listening to the roof.') : 'It is pouring.';
  if (m.rain > 0.1 && m.snow < 0.2)
    return P
      ? day('It is raining.', 'A soft rain. The paths have turned to mud.')
      : day('It is raining.', 'Rain on the sea, rain on the rock.');
  if (m.dust > 0.35) return 'There is still dust in the sky.';
  if (m.snow > 0.3) return day('It is snowing.', 'Snow is falling. Every footprint shows.');
  return P
    ? N > 0.6
      ? day(
          'Everyone is by the fire.',
          `${P} are asleep. One fire is still glowing.`,
          'Night. Someone is telling a story by the fire.',
          'Night. Only the sea is awake.',
        )
      : day(
          'A quiet day.',
          `${P} go about their day.`,
          'Nothing special today, and that is fine.',
          'Smoke from the fire, voices from the shore.',
        )
    : m.L.every((l) => l.g.land < 0.5)
      ? day('Only fish, for now.', 'A bare rock. All the life is in the water.')
      : m.L.filter((l) => l.g.land > 0.5).length < 3
        ? day('The first animals on land. No people yet.', 'Something has climbed out of the sea. No people yet.')
        : m.peoples.length
          ? 'Animals everywhere, and no one to count them.'
          : day('Animals everywhere. No people yet.', 'The island belongs to the animals, for now.');
}
const portrait = (q, type) => {
    const c = document.createElement('canvas');
    c.width = 220;
    c.height = 150;
    const x = c.getContext('2d');
    if (type === 'sea') {
      x.translate(118, 78);
      fish(x, q, 34, 1);
    } else if (type === 'people') {
      x.translate(104, 134);
      folk(x, q, 44, 0, false, { sc: '#d9775a' });
    } else {
      const b = q.size > 0.55,
        up = q.hand > 0.42 && q.brain > 0.4 && !b;
      x.translate(b ? 92 : 104, 136);
      up ? folk(x, q, 42, 0, false) : beast(x, q, b ? (q.neck > 0.3 ? 30 : 36) : 34, 0, false);
    }
    return c;
  },
  fig = (c, b, t) => {
    const f = document.createElement('figure'),
      k = document.createElement('figcaption');
    k.innerHTML = `<b>${esc(b)}</b>${esc(t)}`;
    f.append(c, k);
    return f;
  };
// who was there, standing on their own piece of land
function scene(i, c) {
  const o = document.createElement('canvas'),
    x = ((o.width = 640), (o.height = 200), o.getContext('2d')),
    m = i.m,
    all = [...m.L, ...m.dead],
    g = c.p && all.find((l) => l.id === c.p.lineage)?.g,
    there = all
      .filter((l) => l.born < c.to && (l.died || Infinity) > c.from && l.id !== c.p?.lineage)
      .sort((a, b) => (b.g.land > 0.5) - (a.g.land > 0.5) || (b.pop || 0) - (a.pop || 0)),
    gone = c.to !== Infinity;
  x.fillStyle = gone ? '#b9d2c6' : '#a9d6d0';
  x.fillRect(0, 0, 640, 200);
  x.fillStyle = gone ? '#c3cba6' : '#b9d79a';
  x.beginPath();
  x.ellipse(320, 252, 420, 108, 0, 0, 7);
  x.fill();
  const put = (X, Y, z, f) => {
    x.save();
    x.translate(X, Y);
    x.scale(z, z);
    f();
    x.restore();
  };
  if (g)
    for (const [X, Y, z] of [
      [196, 168, 0.8],
      [262, 176, 1.06],
      [338, 170, 0.92],
      [404, 178, 1.12],
      [470, 168, 0.78],
    ])
      put(X, Y, z, () => folk(x, g, 44, X, false, { sc: '#d9775a' }));
  const beasts = there.filter((l) => l.g.land > 0.5).slice(0, g ? 2 : 4),
    X = g ? [84, 566] : [130, 270, 400, 530];
  beasts.forEach((l, j) =>
    put(X[j], 172 + (j % 2) * 6, g ? 0.8 : 1.05, () =>
      (l.g.hand > 0.42 && l.g.brain > 0.4 && l.g.size <= 0.55 ? folk : beast)(x, l.g, l.g.size > 0.55 ? 36 : 34, 0, false),
    ),
  );
  if (!g && !beasts.length) {
    x.fillStyle = '#8ec7c3';
    x.fillRect(0, 96, 640, 104);
    there.slice(0, 3).forEach((l, j) => put(170 + j * 150, 146 + (j % 2) * 18, 1, () => fish(x, l.g, 36, 1)));
  }
  return o;
}
// a small face beside every name
const faces = (box, i) =>
  box.querySelectorAll('.kin').forEach((b) => {
    const p = b.dataset.p && i.lives.get(+b.dataset.p),
      l = b.dataset.s && [...i.m.L, ...i.m.dead].find((o) => o.id === +b.dataset.s);
    if (p || l) b.prepend(p ? face(p) : portrait(l.g, kindOf(i, l)));
  });
// ---------- the ones to know ----------
const islandOf = (p) => w.I[Math.floor(p.id / (p.id < 1e6 ? 10000 : 1e7))],
  daysOld = (p, n) => Math.max(0, Math.floor((n - p.born) / DAY));
function face(p, n = w.n) {
  const at = p.end || n;
  if (p.kind === 'wild') return portrait(p.g, p.g.land < 0.5 ? 'sea' : 'land');
  const c = document.createElement('canvas'),
    l = lookOf(p, at);
  c.width = 220;
  c.height = 190;
  const x = c.getContext('2d');
  x.translate(108, 176);
  folk(x, p.g, 62 * (0.4 + l.size * 0.6), 0, false, l.o);
  return c;
}
const what = (p) => {
  const i = islandOf(p),
    P = i.m.peoples.find((q) => q.lineage === p.line),
    kind =
      p.kind === 'wild'
        ? `one of the ${p.species}`
        : `${p.role || (daysOld(p, p.end || w.n) < 13 ? 'a little one' : 'one')} of the ${P?.name || 'others'}`;
  return kind[0].toUpperCase() + kind.slice(1);
};
const link = (p) => `<button class="kin" data-p="${p.id}">${esc(p.name)}</button>`;
let drawnStory = '';
function read(p, follow = true) {
  species = null;
  reading = p;
  reading.follow = follow && !still;
  drawnStory = '';
  story();
  openPanel('story');
}
function closeStory() {
  reading = null;
  species = null;
  if (panel === 'story') closePanel();
}
function story() {
  const p = reading;
  if (!p) return;
  const i = islandOf(p),
    L = i.lives,
    key = [p.id, p.diary.length, p.end, daysOld(p, w.n)].join();
  if (key === drawnStory) return;
  drawnStory = key;
  const kin = (ids) => ids.map((id) => L.get(id)).filter(Boolean),
    par = kin(p.kin.parents),
    kids = kin(p.kin.kids),
    mate = p.kin.partner && L.get(p.kin.partner),
    tie = (a, t) => a.map((q) => `<div>${link(q)}<small>${t}</small></div>`).join(''),
    family = tie(par, 'parent') + tie(mate ? [mate] : [], 'partner') + tie(kids, 'child');
  $('story').classList.remove('creature');
  $('story-face').replaceChildren(face(p));
  $('sheet-title').textContent = p.name;
  $('story-what').textContent = `${what(p)}, ${islandName(i.k)}`;
  $('story-age').textContent = p.end
    ? `${p.how === 'left' ? 'Left' : 'Here until'} day ${dayOf(p.end)}${p.how === 'old' ? `, ${plural(daysOld(p, p.end))} old` : ''}`
    : `${plural(Math.max(1, daysOld(p, w.n)))} old`;
  $('story-trait').textContent = p.trait;
  const W = p.want;
  $('story-want').hidden = !W;
  if (W)
    $('story-want').textContent = W.done
      ? `${W.line.replace('Wants', 'Wanted').replace(/^Is /, 'Was ')} It happened on day ${dayOf(W.done)}.`
      : W.line.replace('Wants', p.end ? 'Wanted' : 'Wants').replace(/^Is /, p.end ? 'Was ' : 'Is ') +
        (W.from ? ` ${W.from} wanted it first.` : '');
  $('story-kin').innerHTML = family && `<h3>Family</h3><div class="ties">${family}</div>`;
  faces($('story-kin'), i);
  $('story-life').hidden = !p.diary.length;
  $('story-diary').innerHTML = [...p.diary]
    .reverse()
    .map(
      (d) =>
        `<li${d.big ? ' class="big"' : ''}><button data-n="${d.n}"><em>at ${plural(Math.max(1, daysOld(p, d.n)))}</em><span>${esc(d.t)}</span></button></li>`,
    )
    .join('');
  $('story-kin')
    .querySelectorAll('button')
    .forEach((b) => (b.onclick = () => read(L.get(+b.dataset.p))));
  $('story-diary')
    .querySelectorAll('button')
    .forEach((b) => (b.disabled = true)); // a diary is read, not lived again
}
// ---------- the field guide ----------
const lineOf = ({ i, id }) => i.m.L.find((l) => l.id === id) || i.m.dead.find((l) => l.id === id),
  kindOf = (i, l) => (i.m.peoples.some((p) => p.lineage === l.id) ? 'people' : l.g.land < 0.5 ? 'sea' : 'land');
const mine = (q) => q.i === species.i && (species.v ? q.v?.id === species.v.id : q.id === species.id);
// the very one that was touched; if it was busy in a scene that is over, the nearest of its kind
function chosen() {
  if (!species) return null;
  const a = crowd.filter(mine);
  if (!a.length) return null;
  const o = species.at,
    far = (q) =>
      o ? Math.hypot(cx + (q.x - VW / 2) / z - o.x, cy + (q.y - VH / 2) / z - o.y) : Math.hypot(q.x - VW / 2, q.y - VH / 2),
    q = (species.one !== undefined && a.find((q) => q.one === species.one)) || a.reduce((b, q) => (far(q) < far(b) ? q : b));
  species.one = q.one;
  species.at = { x: cx + (q.x - VW / 2) / z, y: cy + (q.y - VH / 2) / z };
  return q;
}
function meet(i, v, q) {
  reading = null;
  species = { i, v, follow: !still, ...pin(q) };
  drawnStory = '';
  guestPage();
  openPanel('story');
}
function guestPage() {
  const v = species.v,
    key = [v.id, v.log.length, v.to, v.rel].join();
  if (key === drawnStory) return;
  drawnStory = key;
  const c = document.createElement('canvas');
  c.width = 220;
  c.height = 190;
  const x = c.getContext('2d');
  x.translate(108, 178);
  alien(x, v, v.shape === 'tall' ? 36 : v.shape === 'human' ? 46 : 54, 0, false);
  $('story').classList.remove('creature');
  $('story-face').replaceChildren(c);
  $('sheet-title').textContent = v.name;
  $('story-what').textContent = `${aimOf(v)[0]}, from ${v.home}`;
  $('story-age').textContent =
    v.to < w.n
      ? `Here from day ${dayOf(v.from)} to day ${dayOf(v.to)}`
      : v.stay
        ? `Two of them stayed. Here since day ${dayOf(v.from)}`
        : `Here since day ${dayOf(v.from)}`;
  $('story-trait').textContent = v.nature;
  $('story-want').hidden = false;
  $('story-want').textContent = `They came ${aimOf(v)[1]}.`.replace('came they have', 'came, but they have');
  $('story-kin').innerHTML = `<dl>${[
    [
      'With the locals',
      v.ally ? 'allies' : v.war ? (v.to > w.n ? 'at war' : 'enemies') : v.rel > 0 ? 'friendly' : v.rel < 0 ? 'tense' : 'careful',
    ],
    ['Brought', v.gifts.join(', ') || 'nothing, so far'],
  ]
    .map(([a, b]) => `<dt>${a}</dt><dd>${esc(b)}</dd>`)
    .join('')}</dl>`;
  $('story-diary').innerHTML = [...v.log]
    .reverse()
    .map(
      (d) => `<li><button data-n="${d.n}"><em>Day ${dayOf(d.n)}</em><span><b>${esc(d.t)}.</b> ${esc(d.x)}</span></button></li>`,
    )
    .join('');
  $('story-diary')
    .querySelectorAll('button')
    .forEach((b) => (b.disabled = true));
}
// remembers which one was touched
const pin = (q) => (q ? { one: q.one, at: { x: cx + (q.x - VW / 2) / z, y: cy + (q.y - VH / 2) / z } } : {});
function study(i, id, q) {
  reading = null;
  species = { i, id, follow: !still, ...pin(q) };
  drawnStory = '';
  page();
  openPanel('story');
}
function page() {
  const { i, id } = species,
    l = lineOf(species);
  if (!l) return closeStory();
  const m = i.m,
    P = m.peoples.find((p) => p.lineage === id),
    n = Math.round(P?.alive ? P.pop : l.pop || 0),
    sight = [
      ...spots.filter((q) => q.p.line === id && !q.p.end && i.lives.get(q.p.id) === q.p),
      ...crowd.filter((q) => q.id === id && q.one !== undefined && q.i === i),
    ].length,
    key = [i.k, id, n, l.died, dayOf(w.n), sight].join();
  if (key === drawnStory) return;
  drawnStory = key;
  const G = guide(l, m.L, P),
    all = [...m.L, ...m.dead],
    go = (o) => `<button class="kin" data-s="${o.id}">${esc(o.name)}</button>`,
    names = (a) => a.slice(0, 4).map(go).join(' ') + (a.length > 4 ? ' <span>and others</span>' : ''),
    from = all.find((o) => o.id === l.parent),
    became = all.filter((o) => o.parent === id),
    before = stateAt(i, Math.max(l.born, w.n - 5 * DAY)).L.find((o) => o.id === id)?.pop || l.pop,
    trend = l.died
      ? ''
      : l.pop < 5
        ? ', very few left'
        : l.pop > before * 1.12
          ? ', and growing'
          : l.pop < before * 0.88
            ? ', and fading'
            : '',
    known = i.lives.cast().filter((p) => p.line === id),
    rows = [
      ['Eats', [esc(G.eats.text), names(G.eats.who)].filter(Boolean).join(' ')],
      ['Hides from', G.enemies.length ? names(G.enemies) : l.died ? '' : 'nobody'],
      ['Size', G.size],
      ['Has', esc(G.body)],
      ['Mind', G.mind],
      ['Comes from', from ? go(from) : l.ai === 2 ? 'across the sea' : l.ai ? 'nobody knows' : 'the beginning'],
      ['Became', names(became)],
      ['You may know', known.map(link).join(' ')],
    ].filter((r) => r[1]);
  $('story').classList.add('creature');
  $('story-face').replaceChildren(portrait(l.g, kindOf(i, l)));
  $('sheet-title').textContent = l.name;
  $('story-what').innerHTML =
    `<span class="diet ${G.diet.toLowerCase()}">${G.diet}</span> ${esc(P?.alive ? 'the people' : place(l.g))}`;
  $('story-age').textContent = l.died
    ? `Day ${dayOf(l.born)} to day ${dayOf(l.died)}. Gone now.`
    : `${n} of them${trend}.${sight && sight < n ? ` ${sight} in sight.` : ''} Here since day ${dayOf(l.born)}.`;
  $('story-trait').textContent = G.note;
  $('story-want').hidden = true;
  $('story-diary').innerHTML = '';
  $('story-life').hidden = true;
  $('story-kin').innerHTML = `<dl>${rows.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl>`;
  faces($('story-kin'), i);
  $('story-kin')
    .querySelectorAll('button')
    .forEach((b) => (b.onclick = () => (b.dataset.s ? study(i, +b.dataset.s) : read(i.lives.get(+b.dataset.p)))));
}
// ---------- the panel ----------
const phone = () => VW <= 720;
let panel = '', // the open one
  before = '', // where the open story was chosen from
  opener = null;
const TITLES = { islands: 'Islands', past: 'Story', about: 'Meanwhile Islands', settings: 'Settings' };
// the middle of what can be seen stays the same when something covers a part of it
const cover = (x, y) => {
  const t = tx || { x: cx, y: cy, z },
    a = { x: t.x + (x - pad.x) / 2 / t.z, y: t.y + (y - pad.y) / 2 / t.z, z: t.z };
  pad = { x, y };
  still ? flyTo(a, true) : (tx = a);
};
const refill = () => {
  if (panel === 'life') renderCards();
  if (panel === 'past') renderList();
  if (panel === 'islands') renderIslands();
};
function openPanel(name) {
  if (name === 'legend') before = panel === 'legend' ? before : panel;
  else if (name === 'story') {
    met();
    if (panel !== 'story') before = panel;
  } else {
    before = '';
    reading = species = null;
  }
  const first = !panel;
  panel = name;
  if (first) {
    opener = document.activeElement;
    $('sheet').style.removeProperty('--h');
    cover(phone() ? 0 : 406, phone() ? VH / 2 : 0);
  }
  if (name === 'past') everywhere = onMap();
  if (name === 'life') picked = false;
  for (const c of $('body').children) c.hidden = c.id !== name;
  if (name !== 'story' && name !== 'legend') $('sheet-title').textContent = TITLES[name] || islandName(focused); // a story has its own name
  $('back-to').hidden = !before;
  $('sheet').hidden = false;
  $('body').scrollTop = 0;
  $('away').hidden = true;
  document.body.classList.add('paneled');
  refill();
  pressed();
  if (first) $('sheet').focus({ preventScroll: true });
}
function closePanel() {
  if (!panel) return;
  panel = before = '';
  reading = species = null;
  $('sheet').hidden = true;
  document.body.classList.remove('paneled');
  cover(0, 0);
  pressed();
  if (opener?.isConnected && opener !== document.body) opener.focus({ preventScroll: true });
}
const pressed = () => {
  for (const b of $('dock').querySelectorAll('[data-open]')) b.setAttribute('aria-pressed', b.dataset.open === panel);
};
for (const b of $('dock').querySelectorAll('[data-open]'))
  b.onclick = () => (panel === b.dataset.open ? closePanel() : openPanel(b.dataset.open));
$('gear').onclick = () => (panel === 'settings' ? closePanel() : openPanel('settings'));
let ears = 0;
function listen_(n) {
  if (!sound.on || performance.now() < ears) return;
  ears = performance.now() + 120;
  const i = onMap() ? null : nearest(n),
    m = i?.m,
    P = m?.people;
  sound.hear({
    z: onMap() ? 0 : z,
    night: N,
    wet: m ? Math.min(1, m.rain) : 0,
    birds: !!m && (m.tree > 0.3 || m.L.some((l) => l.g.land > 0.5)),
    fire: !!P?.knows?.fire,
    party: !!P?.festival && n - P.festival < DAY,
  });
}
$('langs').replaceChildren(
  ...Object.entries(LANGS).map(([k, name]) => {
    const b = document.createElement('button');
    b.textContent = name;
    b.lang = k;
    b.setAttribute('aria-pressed', k === lang);
    b.onclick = () => k !== lang && choose(k);
    return b;
  }),
);
$('where').onclick = () => (panel === 'islands' ? closePanel() : openPanel('islands'));
$('close').onclick = closePanel;
$('back-to').onclick = () => openPanel(before);
addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  if (!$('how').hidden) founding(false);
  else if (!$('soon').hidden) soon(false);
  else if (!$('welcome').hidden) welcome(false);
  else closePanel();
});
// on a phone the panel can be pulled up, or thrown away
{
  const g = $('grip'),
    S = $('sheet');
  let y0 = 0,
    h0 = 0,
    t0 = 0,
    h = 0;
  g.onpointerdown = (e) => {
    if (!phone() || e.target.closest('button')) return;
    g.setPointerCapture(e.pointerId);
    [y0, h0, t0] = [e.clientY, S.offsetHeight, e.timeStamp];
    h = h0;
    S.classList.add('dragging');
  };
  g.onpointermove = (e) => {
    if (!S.classList.contains('dragging')) return;
    h = Math.max(90, Math.min(VH * 0.92, h0 + y0 - e.clientY));
    S.style.setProperty('--h', h + 'px');
  };
  g.onpointerup = g.onpointercancel = (e) => {
    if (!S.classList.contains('dragging')) return;
    S.classList.remove('dragging');
    const v = (h0 - h) / Math.max(1, e.timeStamp - t0), // pixels per millisecond, down is positive
      big = h0 > VH * 0.7;
    if (Math.abs(h - h0) < 6) S.style.setProperty('--h', big ? '50dvh' : '90dvh');
    else if (!big && (v > 0.5 || h < VH * 0.32)) closePanel();
    else S.style.setProperty('--h', (big ? v > 0.5 || h < VH * 0.7 : v > -0.5 && h < VH * 0.66) ? '50dvh' : '90dvh');
  };
}
// every island anyone has found, for those who would rather read than look for it on the map
// what an island is to the others, in one line
const relation = (i, long) => {
  const S = standing(w, i),
    t = [];
  for (const [k, o] of S)
    t.push(
      k === 'under'
        ? `Ruled by ${the(o.m.people.name)}`
        : k === 'rules'
          ? `Rules ${o.length === 1 ? islandName(o[0].k) : `${o.length} islands`}`
          : k === 'war'
            ? `At war with ${the(o.m.people.name)}`
            : `Allied with ${the(o.m.people.name)}`,
    );
  return t
    .slice(0, long ? 9 : 2)
    .map((x) => `<span class="tie">${esc(x)}</span>`)
    .join('');
};
const keptBy = (i) => `Founded by ${esc(i.keeper.name)}`;
function renderIslands() {
  $('isles').replaceChildren(
    ...known(w.n)
      .sort((a, b) => own(b) - own(a) || since(a) - since(b))
      .map((i) => {
        const l = document.createElement('li'),
          b = document.createElement('button'),
          P = i.m.people;
        const nick = nickOf(i, w.n);
        b.innerHTML = `<b>${esc(islandName(i.k))}</b><span class="line">${nick ? `<i>${esc(nick[0].toUpperCase() + nick.slice(1))}.</i> ` : ''}${i.keeper ? `<span>${keptBy(i)}.</span> ` : ''}<span>${esc(i.m.era())}</span>${P ? `, ${Math.round(P.pop)} ${esc(P.name)}` : ''}</span>${relation(i)}`;
        const top =
          (P && i.m.L.find((l) => l.id === P.lineage)) ||
          [...i.m.L].sort((x, y) => (y.g.land > 0.5) - (x.g.land > 0.5) || y.pop - x.pop)[0];
        if (top) b.prepend(portrait(top.g, kindOf(i, top)));
        if (i.k === focused) b.setAttribute('aria-current', 'true');
        b.onclick = () => {
          if (phone()) closePanel();
          flyToIsland(i);
        };
        l.append(b);
        return l;
      }),
  );
}
// the whole world from far away, and back
const onMap = () => known(now).length > 1 && (tx?.z || z) < fit(known(now)).z * 1.25;
$('map').onclick = () => {
  const was = onMap();
  closePanel();
  unfollow();
  was ? flyToIsland(nearest(now)) : flyTo(fit(known(now)));
};
// ---------- the voice ----------
// What is going on, like the subtitles of a documentary: something happens, it is told, and then there is only the picture.
let told = null, // what is being said: { key, until }
  heard = w.n; // everything up to this hour has been told
const LOUD = [
  'war',
  'empire',
  'free',
  'peace',
  'ally',
  'people',
  'voyage',
  'end',
  'meteor',
  'visit',
  'mystery',
  'lost',
  'relic',
  'volcano',
  'frost',
  'discovery',
  'invention',
  'leap',
  'festival',
  'wonder',
  'meeting',
  'custom',
];
// `kick`: the small line above, with what kind of moment it is and where
function speak(title, text, secs, go, kick) {
  const v = $('voice'),
    key = title + text;
  const since = performance.now();
  if (told?.key === key) {
    v.classList.remove('off');
    return void (told.until = Math.max(told.until, since + secs * 1000));
  }
  told = { key, since, until: since + secs * 1000, loud: !!title };
  v.innerHTML =
    (kick ? `<small>${icon(kick.k)}<span>${esc(islandName(kick.i))}</span></small>` : '') +
    (title ? `<b>${esc(title)}</b>` : '') +
    esc(text);
  v.onclick = go || null;
  v.classList.toggle('go', !!go);
  v.tabIndex = go ? 0 : -1;
  v.classList.remove('off');
}
function voice(n, i, e, live) {
  const t = performance.now();
  if (live && dir.on) return void (heard = w.n); // the director tells, and what it does not tell has been seen anyway
  if (wish) return speak('', 'Going back in time…', 1);
  if (!live) {
    heard = w.n;
    if (film && told && t < told.since + 1600) return; // time enough to read it
    return e ? speak(e.t, film ? '' : e.x, 1.5, null, e) : undefined;
  }
  if (told && t > told.until) {
    $('voice').classList.add('off');
    $('voice').classList.remove('go');
    $('voice').tabIndex = -1;
  }
  if (told && told.loud && t < told.until) return;
  // the first thing that has not been told yet; near here almost anything, from far away only what matters
  const o = E.find(
    (e) => e.n > heard && (e.i === i.k ? LOUD.includes(e.k) || e.who : LOUD.indexOf(e.k) >= 0 && LOUD.indexOf(e.k) < 8),
  );
  if (o) {
    heard = o.n;
    const far = o.i !== i.k || onMap();
    return speak(o.t, o.x, 8, far ? () => (closePanel(), flyToIsland(w.I[o.i])) : null, o);
  }
  heard = w.n;
  if (panel) return;
  const line = waiting()
    ? rises()
    : onMap()
      ? 'Tap an island to go there.'
      : i.keeper && !i.m.L.some((l) => l.g.land > 0.5)
        ? 'Only a rock and a few fish, for now.'
        : !keep('meanwhile-met')
          ? 'Tap anyone to meet them.'
          : statusLine(i, n);
  if (told?.line !== line + i.k || (!keep('meanwhile-met') && t > told.until)) {
    speak('', line, 6);
    told.line = line + i.k;
  }
}
// ---------- the director ----------
// Nobody moves the camera of whoever is looking, unless they ask. Watch hands it to the director, like a film: it stays on an
// island and goes from one face to another, slowly, and leaves for another island only now and then, or for something big.
// The first touch takes the camera back. At the very beginning it only shows one moment, then the world is yours.
const dir = { on: false, watch: false, once: false, shot: null, seen: w.n - 2 * DAY, here: null, stay: 0, count: 0 };
const BIG = LOUD.slice(0, 14); // what is worth cutting in for, wherever it happens
const cutOff = () => {
  dir.watch = dir.once = false;
  dir.shot = null;
  star = null;
};
for (const k of ['pointerdown', 'wheel', 'keydown'])
  addEventListener(k, (e) => e.target.closest?.('#voice, #watch') || cutOff(), { passive: true });
const free = () =>
  !panel &&
  !film &&
  !browsing &&
  !reading?.follow &&
  !species?.follow &&
  $('welcome').hidden &&
  $('away').hidden &&
  $('how').hidden &&
  $('soon').hidden;
// what someone has on their mind, in a few words
const mind = (p) => (p.want && !p.want.done ? p.want.line : p.trait) || what(p);
function shoot(s, n, t) {
  const before = star;
  star = null;
  s.t0 = t;
  s.not = before;
  dir.count++;
  dir.shot = s;
  if (s.kind === 'map') {
    s.until = t + 12000;
    flyTo(fit(known(n)));
    return speak('', `The whole world: ${known(n).length} islands.`, 10);
  }
  const i = s.kind === 'event' ? w.I[s.e.i] : s.i;
  if (i !== dir.here) {
    dir.here = i;
    dir.stay = 0;
    flyToIsland(i);
    if (s.kind === 'life')
      speak(islandName(i.k), nickOf(i, n) ? `${nickOf(i, n)[0].toUpperCase()}${nickOf(i, n).slice(1)}` : '', 3);
  } else dir.stay++;
  s.until = t + (s.kind === 'event' ? 20000 : 24000);
  if (s.kind === 'event') speak(`${s.e.t}, on ${islandName(i.k)}`, s.e.x, 18);
}
function pick(n) {
  const I = known(n).filter((i) => since(i) <= n);
  if (dir.once) return { kind: 'life', i: [...I].sort((a, b) => !!b.m.people - !!a.m.people)[0] || w.I[0] };
  if (I.length > 2 && dir.count % 8 === 7) return { kind: 'map' };
  // the same island for a while: another face, the same place
  if (dir.here && dir.stay < 2 && I.includes(dir.here)) return { kind: 'life', i: dir.here };
  const pool = I.filter((i) => i !== dir.here),
    wt = pool.map((i) => (i.m.people ? 3 : 1) + (i.keeper ? 0.5 : 0));
  let r = Math.random() * wt.reduce((a, b) => a + b, 0);
  return { kind: 'life', i: pool.find((_, k) => (r -= wt[k]) < 0) || pool[0] || w.I[0] };
}
function direct(n) {
  const t = performance.now();
  dir.on = (dir.watch || dir.once) && free();
  $('watch').setAttribute('aria-pressed', dir.watch && dir.on);
  if (!dir.on) return void (dir.shot && ((dir.shot = null), (star = null)));
  const s = dir.shot,
    big = E.find((e) => e.n > dir.seen && e.n <= n && !e.twin && BIG.includes(e.k) && w.I[e.i]?.seen >= 0);
  if (big && (!s || s.kind !== 'event' || t > s.t0 + 10000)) {
    dir.seen = big.n;
    return shoot({ kind: 'event', e: big }, n, t);
  }
  if (s && t > s.until && dir.once) return cutOff(); // the opening is over: the camera stays where it is
  if (!s || t > s.until) return shoot(pick(n), n, t);
  if (s.kind === 'map') return;
  const i = s.kind === 'event' ? w.I[s.e.i] : s.i;
  // once there, someone to look at: who the story is about, or someone with something on their mind
  if (!s.looked && t > s.t0 + (dir.stay ? 600 : 2600)) {
    s.looked = 1;
    const here = spots.filter((q) => islandOf(q.p) === i && !q.p.end && q.p !== s.not),
      q =
        (s.e?.who && here.find((q) => q.p === s.e.who)) ||
        here.filter((q) => q.p.want && !q.p.want.done)[(Math.random() * 3) | 0] ||
        here[(Math.random() * here.length) | 0];
    if (q) {
      star = q.p;
      if (s.kind === 'life') speak(q.p.name, mind(q.p), (s.until - t) / 1000 - 1, () => read(q.p));
    } else if (s.kind === 'life') speak('', statusLine(i, n), (s.until - t) / 1000 - 1);
  }
  if (star) {
    const q = spots.find((q) => q.p === star);
    if (q) tx = { x: cx + (q.x - VW / 2) / z, y: cy + (q.y - q.h / 2 - VH / 2) / z, z: Math.min(1.15, zI(1) * 2.2) };
    else if (t > s.t0 + 5000) s.until = Math.min(s.until, t + 1500);
  }
}
$('watch').onclick = () => {
  if (dir.watch) return cutOff();
  closePanel();
  unfollow();
  dir.watch = true;
  dir.once = false;
  dir.shot = null;
};
// nobody is touching anything: the picture is enough
let idle = 0;
const awake = () => {
  idle = performance.now() + 9000;
  document.body.classList.remove('idle');
};
for (const k of ['pointermove', 'pointerdown', 'keydown', 'wheel', 'focusin']) addEventListener(k, awake, { passive: true });
awake();
function renderCast() {
  const i = w.I[focused],
    now = i.lives.cast(w.n),
    gone = i.lives.all
      .filter((p) => p.end && (p.kind === 'folk' || p.diary.length > 2))
      .slice(-8)
      .reverse();
  $('cast-section').hidden = !now.length && !gone.length;
  renderKept();
  $('cast').replaceChildren(
    ...now.map((p) => {
      const b = document.createElement('button'),
        W = p.want && !p.want.done ? p.want.line : p.trait;
      b.className = 'person';
      b.append(face(p));
      b.insertAdjacentHTML('beforeend', `<span><b>${esc(p.name)}</b>${esc(W)}</span>`);
      b.onclick = () => {
        if (browsing || film) goTo(hoursNow());
        read(p);
      };
      return b;
    }),
  );
  $('gone').hidden = !gone.length;
  $('gone').innerHTML = 'Remembered: ' + gone.map(link).join(', ');
  $('gone')
    .querySelectorAll('button')
    .forEach(
      (b) =>
        (b.onclick = () => {
          read(i.lives.get(+b.dataset.p));
        }),
    );
}
function renderHeader(n) {
  const i = nearest(n),
    live = !film && !browsing,
    v = stateAt(i, n),
    e = E.filter((e) => e.n <= n && e.i === i.k).pop(),
    era = typeof v.era === 'string' ? v.era : i.m.era(), // snapshots keep the name, the live island computes it
    k = [i.k, era, dayOf(n), live, onMap(), panel, known(n).length].join();
  voice(n, i, e, live);
  if (k === ult) return;
  ult = k;
  const far = onMap(),
    many = known(n).length;
  $('place').textContent = far ? 'The whole world' : islandName(i.k);
  $('day').textContent = `Day ${dayOf(n)}, ${far ? `${many} islands` : era[0].toLowerCase() + era.slice(1)}`;
  $('today').hidden = live;
  $('map').setAttribute('aria-pressed', far && !panel);
  if (focused !== i.k) {
    focused = i.k;
    old = 0;
    if (!film) refill();
    if (panel === 'life') $('sheet-title').textContent = islandName(i.k);
  }
}
let old = 0; // how many of the vanished ones are on the page
$('more-extinct').onclick = () => {
  old += 12;
  renderCards();
};
const faith = (l) => (l.faith < 0.25 ? 0 : l.faith < 0.5 ? 1 : l.faith < 0.75 ? 2 : 3);
// one legend: how it is told now, what really happened, and everything that changed on the way
function legend(l, i) {
  const R = l.root,
    from = w.I[R.i],
    can = reach(R.n) && since(from) >= 0 && R.n >= since(from) && from.m.history.some((e) => e.n === R.n);
  openPanel('legend');
  $('sheet-title').textContent = titleOf(l, W);
  $('legend-now').textContent = telling(l, W);
  $('legend-faith').textContent = W.faith[faith(l)];
  $('legend-true').innerHTML =
    `<b>${esc(R.t)}</b><span>${esc(R.x)}</span><small>${esc(islandName(R.i))}, day ${dayOf(R.n)}</small>`;
  $('legend-see').hidden = true; // the past is told, not shown
  $('legend-see').onclick = () => {
    if (phone()) closePanel();
    goTo(R.n + 4);
    flyToIsland(from);
  };
  const is = (c, v) => (c === 'sea' || c === 'rule' ? islandName(v) : c === 'on' ? W.on[v] : c === 'who' ? W.who[v] || v : v);
  $('legend-path').innerHTML =
    l.path
      .map(
        (p) =>
          `<li><em>Day ${dayOf(p.n)}</em><span>${esc(W.change[p.c].replace('{was}', p.was).replace('{is}', is(p.c, p.is)))}</span></li>`,
      )
      .join('') || '<li class="one">The story is still as it was told the first time.</li>';
}
let tab = 'folk', // what is being looked at: the people, the animals, the ideas
  picked = false;
for (const b of document.querySelectorAll('#tabs button'))
  b.onclick = () => {
    tab = b.dataset.tab;
    picked = true;
    renderCards();
  };
function renderCards() {
  const i = w.I[focused],
    m = i.m,
    P = m.people,
    alive = m.L.filter((l) => l.pop > 2 && l.id !== P?.lineage).sort((a, b) => b.pop - a.pop),
    past = [...m.dead].filter((l) => l.died - l.born > 3 * DAY).reverse(),
    V = m.peoples
      .flatMap((p) => (p.inventions || []).map((v) => ({ v, p })))
      .slice(-6)
      .reverse(),
    L = P ? m.lore?.[`${P.lineage}.${P.born}`] || [] : [],
    K = P ? knows(P) : [];
  renderCast();
  const some = { folk: !!P || !$('cast-section').hidden, beasts: true, ideas: !!(K.length || V.length || L.length) };
  if (!some[tab] || (!picked && some.folk)) tab = some.folk ? 'folk' : 'beasts';
  for (const b of document.querySelectorAll('#tabs button')) {
    b.disabled = !some[b.dataset.tab];
    b.setAttribute('aria-pressed', b.dataset.tab === tab);
  }
  for (const t of ['folk', 'beasts', 'ideas']) $('life-' + t).hidden = t !== tab;
  // the island at a glance
  const c = chapters(m, w.n, Math.max(0, since(i)))[0],
    n = P && Math.round(P.pop),
    was = P && stateAt(i, Math.max(P.born + 1, w.n - 5 * DAY)).people,
    before = was && was.born === P.born ? was.pop : n;
  $('glance-scene').replaceChildren(scene(i, c));
  $('glance-who').textContent = P ? `${n} ${P.name} live here` : c.after ? 'Nobody lives here any more' : 'Only animals, for now';
  $('glance-tie').innerHTML = relation(i, true);
  $('glance-more').textContent = P
    ? `${n > before * 1.08 ? 'There are more of them every day.' : n < before * 0.92 ? 'There are fewer of them than there were.' : 'There are about as many as a few days ago.'} Here since day ${dayOf(P.born)}.`
    : `${alive.length === 1 ? 'One kind of animal' : `${alive.length} kinds of animals`}, from the sea to the grass.`.replace(
        ', from the sea to the grass',
        alive.some((l) => l.g.land > 0.5) ? ', from the sea to the grass' : ', all in the sea',
      );
  const card = (l) => {
    const b = document.createElement('button');
    b.className = 'beast';
    b.append(fig(portrait(l.g, kindOf(i, l)), l.name, l.died ? `until day ${dayOf(l.died)}` : `${Math.round(l.pop)} of them`));
    b.onclick = () => {
      if (!l.died && (browsing || film)) goTo(hoursNow());
      study(i, l.id);
    };
    return b;
  };
  const group = (id, a) => {
    $(id).hidden = $(id + '-title').hidden = !a.length;
    $(id).replaceChildren(...a.slice(0, 8).map(card));
  };
  if (tab === 'beasts') {
    const sea = (l) => l.g.land <= 0.5;
    group(
      'hunters',
      alive.filter((l) => !sea(l) && l.g.diet > 0.5),
    );
    group(
      'grazers',
      alive.filter((l) => !sea(l) && l.g.diet <= 0.5),
    );
    group('swimmers', alive.filter(sea));
    $('extinct').replaceChildren(...past.slice(0, old).map(card));
    $('more-extinct').hidden = past.length <= old;
    $('more-extinct').textContent = old ? 'Show more' : `Once lived here (${past.length})`;
  }
  const body = P && m.L.find((l) => l.id === P.lineage);
  $('meet').hidden = !body;
  if (body) {
    $('meet').textContent = `What ${the(P.name)} are like`;
    $('meet').onclick = () => {
      if (browsing || film) goTo(hoursNow());
      study(i, body.id);
    };
  }
  if (tab !== 'ideas') return;
  $('known-section').hidden = !K.length;
  $('known').innerHTML = K.map((k) => `<li>${KNOWN[k]}</li>`).join('');
  $('inventions-section').hidden = !V.length;
  $('beliefs-section').hidden = !L.length;
  $('beliefs').replaceChildren(
    ...L.map((l) => {
      const o = document.createElement('li'),
        b = document.createElement('button');
      b.innerHTML = `<b>${esc(titleOf(l, W))}</b><span>${esc(telling(l, W))}</span><small>${esc(W.faith[faith(l)])}</small>`;
      b.onclick = () => legend(l, i);
      o.append(b);
      return o;
    }),
  );
  const made = P && m.craft?.[keyOf(P)]?.made;
  $('made').textContent = made > 5 ? `${The(P.name)} have made ${made} different things so far. The names are theirs.` : '';
  $('inventions').replaceChildren(
    ...V.map(({ v, p }) =>
      fig(inventionPortrait(v), v.sk ? v.m : v.t, v.x + (p.alive ? '' : ' Made by the ' + p.name + ', who are gone.')),
    ),
  );
}
// how long ago it was for us
const ago = (n) => {
  const t = minutesAgo(n),
    h = Math.round(t / 60),
    d = Math.round(t / 1440);
  return t < 2
    ? 'just now'
    : t < 55
      ? `${Math.round(t)} minutes ago`
      : h < 2
        ? 'an hour ago'
        : h < 22
          ? `${h} hours ago`
          : d < 2
            ? 'yesterday'
            : `${d} days ago`;
};
const PAGE = 30,
  FEW = 6; // how many moments of a chapter are told before someone asks for all of them
let shown = PAGE, // how far back the whole world goes before "Show older"
  everywhere = false, // the story of this island, or of all of them
  openAt = null, // the chapters somebody opened or closed: from which hour -> is it open
  full = new Set(), // the ones told in full
  storyOf = -1,
  drawnList = '';
const moment = (e, where) => {
  const p = e.who && w.I[e.i].lives.get(e.who),
    here = [p && e.k !== 'life' ? `${p.name} was there` : '', where ? islandName(e.i) : ''].filter(Boolean).join(', '),
    s = [`Day ${dayOf(e.n)}, ${ago(e.n)}`, here].filter(Boolean);
  // a picture of the island as it was that day, while the page still has it in mind
  const pic =
    e.n >= opened && e.n < w.n - 1 ? `<canvas class="shot" data-shot="${e.i}:${e.n}" width="620" height="380"></canvas>` : '';
  const at = `data-n="${e.n}" data-i="${e.i}" data-w="${e.who || ''}" data-v="${e.v || ''}"`,
    mark = `<i style="background:${KIND_COLOR[e.k] || '#ccc'}">${icon(e.k)}</i>`,
    notes = s.map((t) => `<small>${esc(t)}</small>`).join('');
  // the great moments are a page of their own: the picture first, then the story with a big first letter
  if (weight(e) >= 8)
    return `<li class="big"><button ${at}>${pic}<span>${mark}<b>${esc(e.t)}</b><span class="tale">${esc(e.x)}</span>${notes}</span></button></li>`;
  return `<li><button ${at}>${mark}<span><b>${esc(e.t)}</b>${esc(e.x)}${notes}${pic}</span></button></li>`;
};
// The pictures of the Story: an island as it was at the hour of a moment, drawn once, when it comes into view
const pictures = new Map(),
  shots = new IntersectionObserver((seen) => {
    for (const { target: c, isIntersecting } of seen) {
      if (!isIntersecting) continue;
      shots.unobserve(c);
      const key = c.dataset.shot;
      let p = pictures.get(key);
      if (!p) {
        const [k, n] = key.split(':').map(Number),
          i = w.I[k];
        p = document.createElement('canvas');
        p.width = 620;
        p.height = 380;
        const q = p.getContext('2d');
        q.setTransform(0.5, 0, 0, 0.5, -30, -70);
        beginFrame(0, 40);
        thumb(true);
        drama(dramaOf(i, n));
        drawIsland(q, stateAt(i, n), i.geo, n, 0, 0, 1, i.lives.cast(n), w.visits.here(i.k, n), w.visits.station(i.k, n));
        thumb(false);
        drama(null);
        takeLights();
        takeSpots();
        takeCrowd();
        if (pictures.size > 60) pictures.delete(pictures.keys().next().value);
        pictures.set(key, p);
      }
      c.getContext('2d').drawImage(p, 0, 0);
    }
  });
// in one line, how it went
const gist = (i, c) => {
  const p = c.p,
    k = p && knows(p).length,
    land = i.m.L.some((l) => l.pop > 2 && l.g.land > 0.5);
  if (p)
    return p.alive
      ? `${Math.round(p.pop)} of them today. They know ${plural(k, 'thing')}.`
      : `At most ${Math.round(p.max || p.pop)} of them, who knew ${plural(k, 'thing')}.`;
  if (c.after) return c.to === Infinity ? 'The houses are empty. Life goes on around them.' : 'Empty houses, and nobody to ask.';
  return c.to === Infinity
    ? land
      ? 'Animals on land, and nobody who talks yet.'
      : 'Bare rock, and something that swims.'
    : 'First the rock, then the sea, then the grass.';
};
function renderList() {
  const i = w.I[focused],
    from = Math.max(0, since(i));
  if (storyOf !== focused) {
    storyOf = focused;
    openAt = new Map();
    full.clear();
    drawnList = '';
  }
  $('here').textContent = islandName(focused);
  $('here').setAttribute('aria-pressed', !everywhere);
  $('everywhere').setAttribute('aria-pressed', everywhere);
  $('everywhere').parentElement.hidden = known(w.n).length < 2;
  $('hint').hidden = true;
  let html = '';
  if (everywhere) {
    const big = E.filter((e) => weight(e) > 4 && !e.twin);
    $('older').hidden = big.length <= shown;
    let was = '';
    for (const e of big.slice(-shown).reverse()) {
      const t = minutesAgo(e.n),
        is = t < 60 ? 'In the last hour' : t < 1440 ? 'In the last day' : 'Before';
      if (is !== was) html += `<li class="when"><h3>${(was = is)}</h3></li>`;
      html += moment(e, true);
    }
    html = `<ol class="rows">${html}</ol>`;
  } else {
    $('older').hidden = true;
    const mine = E.filter((e) => e.i === focused);
    chapters(i.m, w.n, from).forEach((c, a) => {
      const all = mine.filter((e) =>
          e.k === 'end' ? c.p && e.n >= c.from && e.n <= c.to + 2 * DAY : e.n >= c.from && e.n < c.to,
        ),
        on = openAt.get(c.from) ?? !a,
        // the ones that matter most, and what has just happened
        few = full.has(c.from)
          ? all
          : [...all]
              .sort((x, y) => y.n - x.n)
              .map((e, j) => ({ e, v: weight(e) + (c.to === Infinity && j < 3 ? 9 : 0) }))
              .sort((x, y) => y.v - x.v || y.e.n - x.e.n)
              .slice(0, FEW)
              .map((q) => q.e)
              .sort((x, y) => x.n - y.n),
        name = c.p ? `The time of ${the(c.p.name)}` : c.after ? `After ${the(c.after.name)}` : 'Before anyone',
        when = c.to === Infinity ? `Since day ${dayOf(c.from)}, ${ago(c.from)}` : `Day ${dayOf(c.from)} to day ${dayOf(c.to)}`;
      html +=
        `<article class="chapter"><button class="cover" data-c="${c.from}" aria-expanded="${on}"><span class="scene" data-scene="${c.from}"></span><span class="text"><b>${esc(name)}</b><span>${esc(gist(i, c))}</span><small>${esc(when)}</small></span></button>` +
        (on
          ? `<ol class="rows">${[...few]
              .reverse()
              .map((e) => moment(e))
              .join('')}</ol>` +
            (all.length > few.length
              ? `<button class="quiet more" data-more="${c.from}">All ${all.length} moments</button>`
              : '') +
            (all.length ? '' : '<p class="hint">Nobody remembers much of it.</p>')
          : '') +
        '</article>';
    });
  }
  if (html === drawnList) return;
  drawnList = html;
  const at = $('body').scrollTop;
  $('moments').innerHTML = html;
  for (const c of $('moments').querySelectorAll('[data-shot]')) shots.observe(c);
  for (const s of $('moments').querySelectorAll('[data-scene]'))
    s.append(
      scene(
        i,
        chapters(i.m, w.n, from).find((c) => c.from === +s.dataset.scene),
      ),
    );
  $('body').scrollTop = at;
  $('moments')
    .querySelectorAll('[data-c]')
    .forEach(
      (b) =>
        (b.onclick = () => {
          openAt.set(+b.dataset.c, b.getAttribute('aria-expanded') !== 'true');
          renderList();
          $('moments').querySelector(`[data-c="${b.dataset.c}"]`).focus({ preventScroll: true });
        }),
    );
  $('moments')
    .querySelectorAll('[data-more]')
    .forEach(
      (b) =>
        (b.onclick = () => {
          full.add(+b.dataset.more);
          renderList();
        }),
    );
  $('moments')
    .querySelectorAll('[data-n]')
    .forEach(
      (b) =>
        (b.onclick = () => {
          reading = species = null;
          // the past is only told: the world is shown as it is now, on the island where it happened
          const i = w.I[+b.dataset.i];
          if (browsing || film) goTo(hoursNow());
          flyToIsland(i);
          // whoever it happened to stays in the middle, if they are still there
          const p = +b.dataset.w && i.lives.get(+b.dataset.w);
          if (phone()) closePanel();
          if (p && !p.end) {
            reading = p;
            p.follow = !still;
          }
        }),
    );
}
$('here').onclick = () => {
  everywhere = false;
  renderList();
  $('body').scrollTop = 0;
};
$('everywhere').onclick = () => {
  everywhere = true;
  renderList();
  $('body').scrollTop = 0;
};
// ---------- time ----------
// `whole`: a film needs everything from there to now, a single moment only itself
const far = (n, f, whole) => {
    wish = null;
    if (n >= opened) return f();
    if (reach(n)) remember(n, Math.min(opened, whole || n + 2 * DAY), f);
  },
  goTo = (n) =>
    far(n, () => {
      film = null;
      browsing = n < w.n - 2;
      now = n;
      ult = '';
      refill();
    }),
  playFrom = (from, sec, to = Infinity, at = null) =>
    far(
      from,
      () => {
        film = { from, t0: performance.now(), sec, to, at };
        browsing = false;
        ult = '';
      },
      to,
    );
$('older').onclick = () => {
  shown += PAGE;
  renderList();
};
const filmSeconds = () => 12 + Math.min(w.n, EARLY) / DAY; // a young world has a short film
$('today').onclick = () => goTo(hoursNow());
let lastSeen = 0, // in hours of the world
  realAway = 0; // in our hours
try {
  lastSeen = +localStorage.getItem('meanwhile-last-seen') || 0;
  if (lastSeen > w.n) lastSeen = 0;
  realAway = (wall() - (+localStorage.getItem('meanwhile-last-visit') || wall())) / 36e5;
} catch {}
const fresh = E.filter(
  (e) =>
    e.n > lastSeen &&
    [
      'discovery',
      'invention',
      'people',
      'voyage',
      'mystery',
      'wonder',
      'meteor',
      'end',
      'meeting',
      'relic',
      'leap',
      'visit',
    ].includes(e.k),
);
const markSeen = () => {
  try {
    localStorage.setItem('meanwhile-last-seen', w.n);
    localStorage.setItem('meanwhile-last-visit', wall());
  } catch {}
};
if (lastSeen && realAway >= 3 && fresh.length) {
  const gg = Math.round(realAway / 24);
  $('away').hidden = false;
  $('away-title').textContent = gg < 1 ? 'In the last few hours' : gg === 1 ? 'Since yesterday' : `In the last ${gg} days`;
  $('away-list').innerHTML = [...new Set(fresh.map((e) => e.t))]
    .slice(-3)
    .map((t) => `<li>${esc(t)}</li>`)
    .join('');
  $('away-show').onclick = () => {
    $('away').hidden = true;
    $('dock').querySelector('[data-open=past]').click(); // what happened is in the book
  };
  $('away-later').onclick = () => ($('away').hidden = true);
}
let last = 0;
function loop(t) {
  if (t - last < 31) {
    requestAnimationFrame(loop);
    return;
  }
  const d = Math.min(0.1, (t - last) / 1000);
  last = t;
  let n = hoursNow(),
    ticked = 0;
  if (n - w.n > 15 * DAY && start) return location.reload(); // it slept for hours: better to start from a fresh save
  while (w.n < Math.floor(n)) {
    advance();
    ticked = 1;
  }
  if (ticked) {
    tidy();
    events();
    for (const e of E)
      if (e.n > pinged && !e.twin && LOUD.indexOf(e.k) >= 0 && LOUD.indexOf(e.k) < 14 && w.I[e.i]?.seen >= 0)
        pings.push({ i: e.i, t0: performance.now(), c: KIND_COLOR[e.k] || '#fff3dc' });
    pinged = w.n;
    refill();
    markSeen();
    ult = '';
  }
  if (film) {
    const u = Math.max(0, (performance.now() - film.t0) / 1000 / film.sec);
    if (u >= 1) {
      film = null;
      now = n;
      ult = '';
      markSeen();
      refill();
    } else {
      now = film.from + (Math.min(n, film.to) - film.from) * u;
      n = now;
      const s = !film.at && w.I.filter((i) => i.k && i.seen >= 0 && i.seen <= n && n - i.seen < DAY * 4).pop();
      if (film.at) {
        if (nearest(n) !== film.at && !tx) flyToIsland(film.at);
      } else if (s) tx = fit([w.I[s.from], s]);
      else if ((!tx && nearest(n).k !== 0) || film.s) flyToIsland(w.I[0]);
      film.s = s;
    }
  } else if (browsing) n = now;
  if (reading && panel === 'story') story();
  if (species) species.v ? guestPage() : page();
  // whoever is being followed stays in the middle of what can be seen
  const after = (q) => ({
    x: cx + (q.x - VW / 2 + pad.x / 2) / z,
    y: cy + (q.y - q.h / 2 - VH / 2 + pad.y / 2) / z,
    z: Math.max(z, 1.05),
  });
  if (species?.follow) {
    const q = chosen();
    if (q) tx = after(q);
    else if (nearest(n) !== species.i) flyToIsland(species.i);
  }
  if (reading?.follow) {
    const q = spots.find((q) => q.p === reading);
    if (q) tx = after(q);
    else {
      const i = islandOf(reading),
        here = reading.came <= n && (!reading.end || reading.end > n);
      if (here && (Math.abs(cx - pad.x / 2 / z - i.x - 680) > 900 || Math.abs(cy - pad.y / 2 / z - i.y - 500) > 700 || z < 0.3))
        flyToIsland(i);
    }
  }
  direct(n);
  if (tx) {
    const k = 1 - Math.pow(0.06, d);
    cx += (tx.x - cx) * k;
    cy += (tx.y - cy) * k;
    z *= Math.pow(tx.z / z, k);
    if (Math.abs(tx.x - cx) * z < 0.6 && Math.abs(tx.y - cy) * z < 0.6 && Math.abs(tx.z / z - 1) < 0.004) tx = null;
  }
  const tn = glow !== null ? 0 : film || browsing ? 0 : nightAt(hour());
  N += (tn - N) * Math.min(1, d * 1.2);
  if (Math.abs(tn - N) < 0.004) N = tn;
  const tg = glow ?? (film || browsing ? 0 : warmAt(hour()));
  dawn = glow === null ? hour() < 12 : dawn;
  G += (tg - G) * Math.min(1, d * 1.2);
  paint(n);
  renderHeader(n);
  listen_(n);
  const bu = Math.round(N * 40) / 40;
  if (bu !== bn) {
    bn = bu;
    const q = (a, b) => Math.round(a + (b - a) * bu);
    document.documentElement.style.setProperty('--sea', `rgb(${q(142, 71)},${q(199, 105)},${q(195, 151)})`);
    document.body.classList.toggle('night', bu > 0.45);
    document.querySelector('meta[name=theme-color]')?.setAttribute('content', `rgb(${q(142, 71)},${q(199, 105)},${q(195, 151)})`);
  }
  if (
    performance.now() > idle &&
    !panel &&
    !film &&
    $('welcome').hidden &&
    $('away').hidden &&
    !document.querySelector('#dock :focus-visible, #where:focus-visible')
  )
    document.body.classList.add('idle');
  requestAnimationFrame(loop);
}
// ---------- the first visit ----------
const keep = (k, v) => {
  try {
    if (v === undefined) return localStorage.getItem(k);
    localStorage.setItem(k, v);
  } catch {}
  return null;
};
// the sound starts only when asked, and is remembered for the next visit: then it waits for the first touch
const heard_ = () => $('sound').setAttribute('aria-pressed', sound.on);
$('sound').onclick = async () => {
  await sound.toggle();
  heard_();
  keep('meanwhile-sound', sound.on ? '1' : '');
};
if (keep('meanwhile-sound'))
  addEventListener(
    'pointerdown',
    async (e) => {
      if (e.target.closest?.('#sound')) return; // that touch decides by itself
      if (!sound.on) await sound.toggle();
      heard_();
    },
    { once: true },
  );
// from a fish to someone with a lantern: what a world like this can become
function promise() {
  const c = $('promise'),
    x = c.getContext('2d'),
    g = {
      size: 0.1,
      land: 0,
      diet: 0.05,
      brain: 0.1,
      hand: 0,
      soc: 0.5,
      fur: 0.1,
      neck: 0.1,
      tail: 0.6,
      ears: 0.2,
      armor: 0,
      pat: 0.3,
    },
    put = (px, f) => {
      x.save();
      x.translate(px, 150);
      f();
      x.restore();
    };
  x.setTransform(1, 0, 0, 1, 0, 0);
  x.clearRect(0, 0, c.width, c.height);
  beginFrame(0, 2);
  x.fillStyle = '#a6d5cd';
  x.beginPath();
  x.roundRect(0, 118, 210, 52, 26);
  x.fill();
  x.fillStyle = '#b9d58e';
  x.beginPath();
  x.roundRect(176, 138, 704, 32, 16);
  x.fill();
  put(92, () => {
    x.translate(0, -8);
    fish(x, { ...g, hue: 0.35 }, 25, 1);
  });
  put(268, () => beast(x, { ...g, land: 1, size: 0.2, fur: 0.6, ears: 0.6, hue: 0.12 }, 25, 0, false));
  put(450, () => beast(x, { ...g, land: 1, size: 0.8, neck: 0.8, tail: 0.9, hue: 0.42 }, 34, 0, false));
  put(640, () => folk(x, { ...g, land: 1, ears: 0.7, hue: 0.95 }, 36, 0, false, { sc: '#d9775a', j: 'lantern' }));
  put(786, () => {
    x.translate(0, -4);
    x.scale(0.82, 0.82);
    x.drawImage(inventionPortrait({ c: 'tower', col: '#cfc8bb', h: 3, top: 2, extra: 1, wide: 1, hue: 0.1 }), -110, -176);
  });
}
const pace = () => {
  const v = paceNow();
  return v > 200
    ? 'six minutes here are a whole day there'
    : v > 36
      ? 'half an hour here is a whole day there'
      : v > 18
        ? 'an hour here is a whole day there'
        : v > 1.5
          ? `a day here is ${Math.round(v)} days there`
          : 'a day here is a day there';
};
const welcome = (open) => {
  $('welcome').hidden = !open;
  document.body.classList.toggle('welcoming', open);
  if (!open) {
    keep('meanwhile-welcomed', '1');
    told = null;
    dir.once = true; // one moment to begin with, then the world is yours
    return;
  }
  $('away').hidden = true;
  $('began-first').hidden = true;
  promise();
  $('welcome').focus({ preventScroll: true });
};
const met = () => keep('meanwhile-met', '1');
$('look').onclick = () => welcome(false);
$('began').onclick = $('began-first').onclick = () => {
  welcome(false);
  closePanel();
  flyToIsland(w.I[0]);
  playFrom(0, filmSeconds(), w.n < EARLY * 1.5 ? Infinity : EARLY);
};
$('pace').textContent = `${pace()[0].toUpperCase()}${pace().slice(1)}.`;
const unfollow = () => {
  if (reading) reading.follow = false;
  if (species) species.follow = false;
};
const fingers = new Map();
let moved = 0,
  pd = 0;
const at = (e) => {
  const r = cv.getBoundingClientRect();
  return { x: e.clientX - r.left, y: e.clientY - r.top };
};
cv.onpointerdown = (e) => {
  cv.setPointerCapture(e.pointerId);
  fingers.set(e.pointerId, at(e));
  moved = 0;
  pd = 0;
};
cv.onpointermove = (e) => {
  const o = fingers.get(e.pointerId);
  if (!o) {
    const p = at(e),
      over = (q) => Math.hypot(q.x - p.x, q.y - q.h / 2 - p.y) < Math.max(18, q.h * 0.6);
    cv.style.cursor = spots.some(over) || crowd.some(over) ? 'pointer' : '';
    hover = spots.find(over)?.p || null;
    return;
  }
  const p = at(e);
  if (fingers.size === 1) {
    moved += Math.abs(p.x - o.x) + Math.abs(p.y - o.y);
    if (moved > 5) {
      cx -= (p.x - o.x) / z;
      cy -= (p.y - o.y) / z;
      tx = null;
      unfollow();
    }
  }
  fingers.set(e.pointerId, p);
  if (fingers.size === 2) {
    const [a, b] = [...fingers.values()],
      d = Math.hypot(a.x - b.x, a.y - b.y);
    if (pd) zoomA((a.x + b.x) / 2, (a.y + b.y) / 2, d / pd);
    pd = d;
    moved = 99;
  }
};
cv.onpointerup = (e) => {
  const p = at(e);
  fingers.delete(e.pointerId);
  pd = 0;
  const sign = moved <= 5 && arrows.find((a) => Math.hypot(a.x - p.x, a.y - p.y) < 34);
  if (sign) {
    pings = pings.filter((q) => q !== sign.p);
    return flyToIsland(sign.i);
  }
  if (moved <= 5) {
    const near = [...spots.map((q) => [q, 28, 8]), ...(z > 0.2 ? crowd.map((q) => [q, 26, 0]) : [])] // a small advantage to whoever has a name
      .map(([q, least, bonus]) => ({ q, d: Math.hypot(q.x - p.x, q.y - q.h / 2 - p.y), least, bonus }))
      .filter((o) => o.d < Math.max(o.least, o.q.h * 0.6))
      .sort((a, b) => a.d - a.bonus - b.d + b.bonus)[0]?.q;
    if (near) {
      met();
      return near.p ? read(near.p) : near.v ? meet(near.i, near.v, near) : study(near.i, near.id, near);
    }
  }
  if (moved <= 5 && z < 0.45) {
    const X = cx + (p.x - VW / 2) / z,
      Y = cy + (p.y - VH / 2) / z,
      d = (i) => Math.hypot(X - i.x - 680, Y - i.y - 500),
      i = known(now).sort((a, b) => d(a) - d(b))[0];
    // on a small screen islands are small too: close enough is enough
    if (d(i) < Math.max(620, 60 / z) && (onMap() || d(i) > 620)) flyToIsland(i);
  }
};
cv.onpointercancel = (e) => fingers.delete(e.pointerId);
cv.onpointerleave = () => (hover = null);
cv.addEventListener(
  'wheel',
  (e) => {
    e.preventDefault();
    const p = at(e);
    zoomA(p.x, p.y, Math.exp(-e.deltaY * 0.0016));
  },
  { passive: false },
);
cv.onkeydown = (e) => {
  const k = 60 / z,
    m = {
      ArrowLeft: () => (cx -= k),
      ArrowRight: () => (cx += k),
      ArrowUp: () => (cy -= k),
      ArrowDown: () => (cy += k),
      '+': () => zoomA(VW / 2, VH / 2, 1.25),
      '-': () => zoomA(VW / 2, VH / 2, 0.8),
    }[e.key];
  if (m) {
    e.preventDefault();
    tx = null;
    m();
  }
};
$('zoom-in').onclick = () => unfollow() || flyTo({ x: cx, y: cy, z: Math.min(2.2, (tx?.z || z) * 1.6) });
$('zoom-out').onclick = () => unfollow() || flyTo({ x: cx, y: cy, z: Math.max(0.04, (tx?.z || z) / 1.6) });
resize();
const oss = new ResizeObserver(() => {
  const a = z / zI(1);
  resize();
  if (a > 0.9 && a < 1.1) z = zI(1) * a;
});
oss.observe(cv);
// ---------- keepers ----------
// An island with a keeper says so. Whoever keeps it also reads whether anyone knows about it
function renderKept() {
  const i = w.I[focused],
    k = i.keeper;
  $('kept').hidden = !k;
  if (!k) return;
  const t = [
    `${keptBy(i)}.`,
    `It rose from the sea on day ${dayOf(k.from)}.`,
    k.gone ? 'Its Keeper has let it go. Nobody knows when, or how, it will end.' : '',
    i.seen >= 0
      ? k.first
        ? `Nobody found it: on day ${dayOf(i.seen)} its people sailed out of the fog by themselves.`
        : `It was found on day ${dayOf(i.seen)}.`
      : 'Everyone can see it, but nobody on the other islands knows it is there yet.',
  ];
  $('kept-text').innerHTML = t.filter(Boolean).join(' ');
}
const ISSUES = 'https://github.com/SimoneNuts/meanwhile-islands/issues';
const open_ = (u) => globalThis.open(u, '_blank', 'noopener');
// What happens, and how long it takes, before leaving for GitHub
const founding = (open) => {
  $('how').hidden = !open;
  document.body.classList.toggle('welcoming', open);
  if (open) $('how-go').focus({ preventScroll: true });
};
$('found-island').onclick = () => (closePanel(), founding(true));
$('how-back').onclick = () => founding(false);
$('how-go').onclick = () => {
  founding(false);
  if (KEEPERS !== 'try') return open_(`${ISSUES}/new?template=island.yml`);
  // in a world of its own, for trying, everything happens here, and at once
  const l = JSON.parse(store('meanwhile-asks') || '[]');
  l.push({ hour: Math.floor(worldNow()) + 8, id: -1 - l.length, name: 'you', do: 'found' });
  store('meanwhile-asks', JSON.stringify(l));
  location.replace('?keeper=you');
};
// The link can arrive before the island does: it has to say so, or it looks like a mistake
const pending = () => w.asked.filter((a) => a.name.toLowerCase() === asked).at(-1),
  waiting = () => !!asked && !friend() && pending()?.do === 'found' && pending().hour > w.n,
  rises = () => {
    const m = Math.ceil(((pending().hour - worldNow()) / paceNow()) * 60);
    return m > 1 ? `It rises from the sea in about ${m} minutes.` : 'It rises from the sea in less than a minute.';
  };
const soon = (open) => {
  $('soon').hidden = !open;
  if (open) $('soon-title').textContent = `The island of ${asked} is on its way`;
  document.body.classList.toggle('welcoming', open);
  if (open) $('soon').focus({ preventScroll: true });
};
$('soon-look').onclick = () => soon(false);
let came = !asked || !!friend();
const keepers = () => {
  $('founding').hidden = KEEPERS === 'no';
  if (!$('soon').hidden && pending() && $('soon-when').textContent !== translate(rises())) $('soon-when').textContent = rises();
  if (came || !friend()) return;
  // it was not there a moment ago
  came = true;
  snap();
  if (!$('soon').hidden) soon(false);
  flyToIsland(friend());
  told = null;
};
// the island of a link that has not risen yet: look again now and then
setInterval(async () => {
  if (asked && !friend() && KEEPERS === 'yes') {
    await listen();
    if (!tell(w, byHour, start)) location.reload();
  }
}, 15000);
setInterval(keepers, 500);
flyToIsland(friend() || w.I[0], true);
N = nightAt(hour());
keepers();
if (waiting()) soon(true);
else if (!keep('meanwhile-welcomed')) welcome(true);
else if (!friend()) dir.once = true;
if (ask.has('mine'))
  try {
    history.replaceState(null, '', `?keeper=${asked}`); // older links said "mine": the link is the same for everyone
  } catch {}
markSeen();
requestAnimationFrame(loop);
document.body.classList.remove('waking');
// the time again, after a sleep and now and then. If this device had run ahead, the page starts over from the right hour
const again = async () => {
  await listen(setClock());
  if (outdated || !tell(w, byHour, start) || worldNow() < w.n - 2) location.reload();
};
setInterval(() => document.hidden || again(), 6e4);
setInterval(() => late() && again(), 2e4); // the dice have just been rolled
document.addEventListener('visibilitychange', () => document.hidden || again());
globalThis.__a = {
  w,
  // for scripts that look at the page: the director, a ring on the sea, a scene on an island
  dir: () => dir,
  scenes: forced,
  traits: (k) => traits(w.I[k], w.n).filter(([v]) => v > 0),
  ping: (i, k = 'war') => pings.push({ i, t0: performance.now(), c: KIND_COLOR[k] }),
  goTo,
  flyTo,
  flyToIsland,
  fit,
  known,
  read,
  study,
  get crowd() {
    return crowd;
  },
  get spots() {
    return spots;
  },
  stop() {
    film = null;
  },
  nightAt(v) {
    N = v;
  },
  light(v, morning = false) {
    glow = v;
    dawn = morning;
  },
  paint: (n, nt) => {
    N = nt;
    paint(n);
  },
  get z() {
    return z;
  },
};
