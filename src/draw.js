import { DAY } from './island.js';
import { apart, harbour, paths, slot, wander } from './ways.js';
const T = Math.PI * 2,
  W = 1360,
  H = 940,
  cl = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v),
  out = (t) => {
    t = cl(t);
    const c = 1.5;
    return 1 + (c + 1) * (t - 1) ** 3 + c * (t - 1) ** 2;
  },
  ease = (t) => {
    t = cl(t);
    return t * t * (3 - 2 * t);
  };
export const hs = (a, b = 0) => {
  let n = Math.imul((a * 7919 + b * 104729 + 13) | 0, 2246822507);
  n ^= n >>> 13;
  n = Math.imul(n, 3266489909);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
};
const hx = (s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16)),
  mx = (a, b, t) => {
    a = hx(a);
    b = hx(b);
    return (
      '#' +
      a
        .map((v, i) =>
          Math.round(v + (b[i] - v) * cl(t))
            .toString(16)
            .padStart(2, '0'),
        )
        .join('')
    );
  };
const C = {
  sea: '#8ec7c3',
  sea2: '#a6d5cd',
  foam: '#dff0e4',
  sand: '#f0dcae',
  sand2: '#dcbf8c',
  cl: '#c69a74',
  cl2: '#ad805f',
  wood: '#9b6f50',
  wood2: '#7d573f',
  wall: '#fbf0dc',
  wall2: '#e8d5b7',
  roof: '#d9775a',
  ink: '#4a3b3a',
  path: '#e9d3a0',
  stone: '#cfc8bb',
  stone2: '#b0a89c',
  wt: '#86c3c4',
};
const COL = ['#f0a08f', '#f5bd8a', '#e8a3b4', '#9cc5a1', '#a9b8dc', '#f3cf8d', '#c3abd6', '#8fc3c9', '#d9a98f', '#b9c77e'];
export const hue = (g) => COL[Math.min(9, (g.hue * 10) | 0)];
let g,
  N = 0,
  tk = 0,
  lights = [],
  spots = [],
  crowd = [],
  snow = 0,
  OX = 0,
  OY = 0,
  Z = 1;
const el = (x, y, a, b, c, r = 0) => {
    g.fillStyle = c;
    g.beginPath();
    g.ellipse(x, y, Math.max(0, a), Math.max(0, b), r, 0, T);
    g.fill();
  },
  sh = (x, y, a, b) => {
    const o = g.globalAlpha;
    g.globalAlpha = o * 0.17;
    el(x + a * 0.28, y + b * 0.2, a, b, '#4b4a6b');
    g.globalAlpha = o;
  },
  pg = (c, ...p) => {
    g.fillStyle = c;
    g.beginPath();
    p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.closePath();
    g.fill();
  },
  rr = (x, y, w, h, r, c) => {
    g.fillStyle = c;
    g.beginPath();
    g.roundRect(x, y, w, Math.max(0, h), r);
    g.fill();
  },
  ln = (c, w, ...p) => {
    g.strokeStyle = c;
    g.lineWidth = w;
    g.lineCap = 'round';
    g.lineJoin = 'round';
    g.beginPath();
    p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.stroke();
  },
  lamp = (x, y, r, k = 1) => {
    if (N > 0.02) lights.push([OX + x * Z, OY + y * Z, r * Z, k]);
  };
// everything that stands on an island is drawn a little smaller than its place, so there is air around it
const BUILT = 0.76,
  ALIVE = 0.86,
  mini = (x, y, k, f) => {
    const o = [OX, OY, Z];
    OX += x * (1 - k) * Z;
    OY += y * (1 - k) * Z;
    Z *= k;
    g.save();
    g.translate(x * (1 - k), y * (1 - k));
    g.scale(k, k);
    f();
    g.restore();
    [OX, OY, Z] = o;
  };
const PAL = {
  meadow: ['#a8c97f', '#97bb70', '#b9d58e', '#f0dcae', '#dcbf8c', '#c69a74'],
  snowfield: ['#e3ecec', '#d2dfe2', '#f3f7f6', '#e6dccb', '#cbbfae', '#a7a3ad'],
  desert: ['#ecd29a', '#e0c286', '#f5e1b2', '#f6e6c2', '#dcc08e', '#d19a6d'],
  jungle: ['#86bd7c', '#73ab70', '#9acb88', '#f0dfb4', '#d8bd8a', '#a98667'],
  autumn: ['#d3bd7c', '#c4a968', '#e0cc90', '#eedbb4', '#d3b88a', '#b98a72'],
};
const cache = new Map(),
  scaled = (P, m, dy = 0, cx = 680, cy = 500) => P.map((p) => [cx + (p[0] - cx) * m, cy + (p[1] - cy) * m + dy]);
const trace = (G, P) => {
  G.beginPath();
  P.forEach((p, i) => (i ? G.lineTo(p[0], p[1]) : G.moveTo(p[0], p[1])));
  G.closePath();
};
// the colour of the shallow water around the islands
export const SHALLOW = '#a6d5cd';
const within = (P, x, y) => {
  let c = false;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++)
    if (P[i][1] > y !== P[j][1] > y && x < ((P[j][0] - P[i][0]) * (y - P[i][1])) / (P[j][1] - P[i][1]) + P[i][0]) c = !c;
  return c;
};
const riverPoints = (geo) =>
  geo.riv.flatMap((b) =>
    Array.from({ length: 41 }, (_, i) => {
      const u = i / 40,
        v = 1 - u,
        f = (k) => v * v * v * b[k] + 3 * u * v * v * b[k + 2] + 3 * u * u * v * b[k + 4] + u * u * u * b[k + 6];
      return [f(0), f(1)];
    }),
  );
// where the river leaves the beach, and which way it is going
const mouth = (geo) => {
  const foam = scaled(geo.P, 1.055, 26),
    last = geo.riv[geo.riv.length - 1],
    way = riverPoints(geo);
  const n = Math.hypot(last[6] - last[4], last[7] - last[5]),
    ux = (last[6] - last[4]) / n,
    uy = (last[7] - last[5]) / n;
  for (let d = 4; d < 320; d += 4) way.push([last[6] + ux * d, last[7] + uy * d]);
  const i = Math.max(
      8,
      way.findIndex((p, i) => i > 8 && !within(foam, p[0], p[1])),
    ),
    [x, y] = way[i],
    [X, Y] = way[i - 6],
    m = Math.hypot(x - X, y - Y) || 1;
  return { way: way.slice(0, i + 12), i, ux: (x - X) / m, uy: (y - Y) / m };
};
// how far out the land goes in every direction, hill included: whoever swims stays beyond it
const rims = new WeakMap(),
  SIDES = 120,
  rim = (geo, a) => {
    let L = rims.get(geo);
    if (!L) {
      L = new Array(SIDES).fill(0);
      const put = ([x, y]) => {
        const X = (x - 680) / 585,
          Y = (y - 516) / 345,
          i = Math.round((Math.atan2(Y, X) / T) * SIDES + SIDES) % SIDES;
        L[i] = Math.max(L[i], Math.hypot(X, Y));
      };
      const all = [scaled(geo.P, 1.055, 26)];
      if (geo.hill) for (const dy of [0, 36, 74]) all.push(scaled(geo.hill.P, 1.03, dy, geo.hill.x, geo.hill.y));
      for (const P of all)
        P.forEach((p, i) => {
          const q = P[(i + 1) % P.length];
          for (let u = 0; u < 1; u += 0.1) put([p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u]);
        });
      // wide and soft, so that nobody turns a sharp corner
      const wide = L.map((_, i) => Math.max(...[-3, -2, -1, 0, 1, 2, 3].map((k) => L[(i + k + SIDES) % SIDES])));
      L = wide.map((_, i) => [-3, -2, -1, 0, 1, 2, 3].reduce((m, k) => m + wide[(i + k + SIDES) % SIDES], 0) / 7);
      rims.set(geo, L);
    }
    const v = (((a / T) % 1) + 1) * SIDES,
      i = Math.floor(v);
    return L[i % SIDES] + (L[(i + 1) % SIDES] - L[i % SIDES]) * (v - i);
  };
export const coasts = (G, geo, f) => {
  G.fillStyle = f.sea2;
  trace(G, scaled(geo.P, 1.13, 26));
  G.fill();
  G.fillStyle = f.foam;
  trace(G, scaled(geo.P, 1.055, 26));
  G.fill();
};
function ground(w, geo) {
  const q = (v) => Math.round(v * 12) / 12,
    m = q(w.moss),
    f = q(w.fern),
    fl = q(w.flow),
    sn = q(w.snow),
    k = [m, f, fl, sn].join();
  let o = cache.get(geo);
  if (o && o.k === k) return o.c;
  if (!o) {
    o = { c: document.createElement('canvas') };
    o.c.width = 1440;
    o.c.height = 1100;
    cache.set(geo, o);
  }
  o.k = k;
  const G = o.c.getContext('2d'),
    A = PAL[geo.b],
    // two islands of the same kind are still two islands: each has a grass of its own, a little warmer or cooler
    own = ['#b9cf86', '#8cc3a2', '#c9c27c', '#9fb8d0', '#d3b98f', '#a6d08f'][geo.k % 6],
    s0 = (c) => mx(mx(c, own, geo.b === 'snowfield' ? 0.06 : 0.2), '#f3f5f4', sn * 0.88),
    gr = s0(mx(mx('#bfa78e', mx(A[0], '#b3a886', 0.45), m), A[0], f)),
    g2 = s0(mx(mx('#ad957d', mx(A[1], '#9f9774', 0.45), m), A[1], f)),
    g3 = s0(mx(mx('#cdb8a0', mx(A[2], '#c3b898', 0.45), m), A[2], f)),
    sand = s0(mx('#cdb89c', A[3], m)),
    sand2 = mx('#a8917a', A[4], m),
    tuft = mx(A[1], '#4f6b4a', 0.25);
  let sd = 7 + geo.k * 31;
  const R = () => {
    sd = (sd * 1664525 + 1013904223) | 0;
    return (sd >>> 0) / 4294967296;
  };
  G.setTransform(1, 0, 0, 1, 40, 40);
  G.clearRect(-40, -40, 1440, 1100);
  const fp = (P, c) => {
    trace(G, P);
    G.fillStyle = c;
    G.fill();
  };
  fp(scaled(geo.P, 1.055, 26), C.foam);
  fp(scaled(geo.P, 1.02, 24), sand2);
  fp(scaled(geo.P, 1.015, 10), sand);
  G.save();
  fp(scaled(geo.P, 0.93, -6), gr);
  G.clip();
  for (let i = 0; i < 26; i++) {
    G.fillStyle = R() < 0.5 ? g2 : g3;
    G.globalAlpha = 0.5;
    G.beginPath();
    G.ellipse(120 + R() * 1120, 190 + R() * 620, 50 + R() * 110, 18 + R() * 42, R() * 0.6 - 0.3, 0, T);
    G.fill();
  }
  G.globalAlpha = 1;
  // grass, flowers and stones only where they can be seen whole: not at the foot of the hill, on a bank, on the edge or behind a fern
  const lawn = scaled(geo.P, 0.905, -6),
    foot = geo.hill && [0, 32, 64, 94].map((dy) => scaled(geo.hill.P, 1.03, dy, geo.hill.x, geo.hill.y)),
    water = geo.riv ? riverPoints(geo) : [],
    open = (x, y) =>
      within(lawn, x, y) &&
      !(foot && foot.some((P) => within(P, x, y))) &&
      !water.some((p) => Math.abs(p[0] - x) < 48 && Math.abs(p[1] - y) < 40) &&
      !geo.SP.some(([X, Y]) => Math.abs(X + 24 - x) < 30 && y < Y - 12 && y > Y - 56) &&
      !geo.TR.some(([X, Y]) => Math.abs(X - x) < 32 && y < Y + 6 && y > Y - 44);
  for (let i = 0; i < 60; i++) {
    const x = 120 + R() * 1120,
      y = 200 + R() * 600,
      z = 4 + R() * 9;
    if (R() < m * 0.85 || !open(x, y)) continue;
    G.fillStyle = '#9a8673';
    G.beginPath();
    G.ellipse(x, y, z * 1.3, z * 0.8, 0, 0, T);
    G.fill();
    G.fillStyle = '#b8a48f';
    G.beginPath();
    G.ellipse(x - z * 0.25, y - z * 0.25, z * 0.9, z * 0.5, 0, 0, T);
    G.fill();
  }
  for (let i = 0; i < 420; i++) {
    const x = 120 + R() * 1120,
      y = 180 + R() * 640,
      u = R(),
      z = R();
    // in tufts that gather in patches, with plain lawn between them: from afar a few patches read better than a sprinkle
    if (
      u > f * (1 - sn * 0.8) * (geo.b === 'snowfield' ? 0.3 : geo.b === 'desert' ? 0.35 : 1) * 0.8 ||
      hs(((x / 190) | 0) + geo.k * 7, ((y / 150) | 0) + 3) > 0.5 ||
      !open(x, y)
    )
      continue;
    G.strokeStyle = z < 0.6 ? tuft : g3;
    G.lineWidth = 2.5;
    G.lineCap = 'round';
    G.beginPath();
    G.moveTo(x - 4, y - 7);
    G.lineTo(x, y);
    G.lineTo(x + 4, y - 8);
    G.stroke();
  }
  for (let i = 0; i < 170; i++) {
    const x = 120 + R() * 1120,
      y = 180 + R() * 640,
      u = R(),
      a = R(),
      b = R();
    if (u > fl * (1 - sn) || hs(((x / 230) | 0) + geo.k * 3, ((y / 170) | 0) + 11) > 0.42 || !open(x + a * 9, y)) continue;
    G.fillStyle = ['#fff4dc', '#f3b6ae', '#f6d27a', '#c9b6dc'][i % 4];
    for (let j = 0; j < 3; j++) {
      G.beginPath();
      G.arc(x + (a * 18 * j) / 2, y + b * 10 * (j % 2), 2.8, 0, T);
      G.fill();
    }
  }
  G.restore();
  const h = geo.hill;
  if (h) {
    const hb = (z, dy, c) => {
        trace(G, scaled(h.P, z, dy, h.x, h.y));
        G.fillStyle = c;
        G.fill();
      },
      cl2 = mx(A[5], '#5a4450', 0.18);
    G.globalAlpha = 0.16;
    hb(1, 88, '#4b4a6b');
    G.globalAlpha = 1;
    hb(1, 74, cl2);
    hb(1, 66, A[5]);
    G.strokeStyle = cl2;
    G.lineWidth = 4;
    for (let i = 0; i < 15; i++) {
      const a = 0.15 + i * 0.2,
        x = h.x + Math.cos(a) * h.rx * 0.98,
        y = h.y + 15 + Math.sin(a) * h.ry;
      G.beginPath();
      G.moveTo(x, y + 12);
      G.lineTo(x + (i % 2 ? 5 : -4), y + 50);
      G.stroke();
    }
    hb(1.01, 6, g2);
    hb(1, -2, g3);
    G.globalAlpha = 0.6;
    G.fillStyle = gr;
    G.beginPath();
    G.ellipse(h.x - 45 * geo.s, h.y - 15, h.rx * 0.59, h.ry * 0.46, -0.1, 0, T);
    G.fill();
    G.globalAlpha = 1;
  }
  if (geo.riv) {
    const rv = (z, c) => {
      G.strokeStyle = c;
      G.lineWidth = z;
      G.lineCap = 'round';
      G.beginPath();
      G.moveTo(geo.riv[0][0], geo.riv[0][1]);
      for (const b of geo.riv) G.bezierCurveTo(...b.slice(2));
      G.stroke();
    };
    // the banks stop where the beach stops, and the water goes on to the sea, wider and paler as it gets there
    G.save();
    trace(G, scaled(geo.P, 1.015, 10));
    G.clip();
    rv(62, sand);
    G.restore();
    const { way, i, ux, uy } = mouth(geo),
      [ex, ey] = way[i],
      fade = G.createLinearGradient(ex - ux * 62, ey - uy * 62, ex - ux * 6, ey - uy * 6),
      left = [],
      right = [];
    fade.addColorStop(0, C.wt);
    fade.addColorStop(1, SHALLOW);
    way.forEach(([x, y], k) => {
      const [xa, ya] = way[Math.max(0, k - 3)],
        [xb, yb] = way[Math.min(way.length - 1, k + 3)],
        n = Math.hypot(xb - xa, yb - ya) || 1,
        u = cl(1 - Math.hypot(ex - x, ey - y) / 90),
        half = 23 + (k < i ? u * u * 30 : 30);
      left.push([x - ((yb - ya) / n) * half, y + ((xb - xa) / n) * half]);
      right.unshift([x + ((yb - ya) / n) * half, y - ((xb - xa) / n) * half]);
    });
    G.save();
    trace(G, scaled(geo.P, 1.06, 26));
    G.clip();
    trace(G, [...left, ...right]);
    G.fillStyle = fade;
    G.fill();
    G.restore();
    G.lineCap = 'round';
    const [x, y0, y1] = geo.fall;
    G.fillStyle = C.wt;
    G.beginPath();
    G.ellipse(x + 1, y1 + 2, 44, 18, 0, 0, T);
    G.fill();
    const t = geo.top;
    G.strokeStyle = C.wt;
    G.lineWidth = 30;
    G.beginPath();
    G.moveTo(t[0], t[1]);
    G.quadraticCurveTo(t[2], t[3], t[4], t[5]);
    G.stroke();
    // the stream bends over the edge and becomes the waterfall: one shape, wider and lighter as it drops
    const water = G.createLinearGradient(0, y0 - 2, 0, y0 + 46);
    water.addColorStop(0, C.wt);
    water.addColorStop(1, '#a9d9d5');
    G.fillStyle = water;
    G.beginPath();
    G.moveTo(t[4] - 15, t[5] - 6);
    G.bezierCurveTo(x - 15, y0 + 6, x - 22, y0 + 14, x - 25, y1);
    G.lineTo(x + 25, y1);
    G.bezierCurveTo(x + 22, y0 + 14, x + 15, y0 + 6, t[4] + 15, t[5] - 6);
    G.fill();
  }
  return o.c;
}
// ---------- plants ----------
let BIOME = 'meadow';
const VE = {
  meadow: ['#6b9a66', '#7dab70', '#95bf80', '#7fa658', '#93b968', '#acce80'],
  snowfield: ['#7f9fa0', '#97b5b4', '#c3d6d3', '#8aa9a8', '#a5c1bf', '#cfdedb'],
  desert: ['#8da25f', '#a0b46f', '#b9c987', '#97a860', '#abbb72', '#c4d08d'],
  jungle: ['#4f8f69', '#62a376', '#7fba8a', '#5c9c5c', '#74b06c', '#93c585'],
  autumn: ['#c9744f', '#d98a58', '#e8a66c', '#d39a48', '#e3b05a', '#f0c87a'],
};
const sc = (c) => (snow > 0.04 ? mx(c, '#f4f7f7', snow * 0.75) : c);
function palm(x, y, r, t) {
  const s = r * out(t),
    k = Math.sin(tk * 0.8 + x) * 3;
  shade(x, y, s * 0.7, s * 0.2);
  g.strokeStyle = C.wood;
  g.lineWidth = s * 0.17;
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(x, y);
  g.quadraticCurveTo(x + s * 0.1, y - s * 1.2, x + s * 0.35 + k, y - s * 2.1);
  g.stroke();
  for (let i = 0; i < 6; i++) {
    const a = -2.9 + i * 0.52;
    g.strokeStyle = sc(i % 2 ? '#7dab70' : '#6b9a66');
    g.lineWidth = s * 0.22;
    g.beginPath();
    g.moveTo(x + s * 0.35 + k, y - s * 2.1);
    g.quadraticCurveTo(
      x + s * 0.35 + Math.cos(a) * s * 0.7 + k,
      y - s * 2.1 + Math.sin(a) * s * 0.75,
      x + s * 0.35 + Math.cos(a) * s * 1.25 + k,
      y - s * 1.75 + Math.sin(a) * s * 0.35,
    );
    g.stroke();
  }
  el(x + s * 0.3 + k, y - s * 2, s * 0.12, s * 0.12, C.wood2);
  el(x + s * 0.48 + k, y - s * 1.97, s * 0.12, s * 0.12, C.wood2);
}
// The shadow of something that stands next to the hill stays on its own level: from below it does not climb the side, from the
// top it does not fall over the edge
let HILL = null, // the one of the island being drawn
  THUMB = false; // drawing the small picture of a far island, which ends at its own edges
export const thumb = (v) => (THUMB = v);
const edges = new WeakMap(),
  sides = new WeakMap();
// whatever lies flat next to the hill stays on its own level: from below it does not climb the side, from the top it does not
// fall over the edge. a and b are how far it goes, around x and y
function level(x, y, a, b, f) {
  const h = HILL,
    d = a * 1.4;
  if (!h || Math.abs(x - h.x) > h.rx * 1.15 + d || y < h.y - h.ry * 1.2 - b * 2 || y > h.y + h.ry * 1.2 + 84 + b * 2) return f();
  let E = edges.get(h);
  if (!E) edges.set(h, (E = [-2, 24, 49, 74].map((dy) => scaled(h.P, 1.005, dy, h.x, h.y))));
  const up = within(E[0], x, y);
  g.save();
  for (const P of up ? E.slice(0, 1) : E) {
    g.beginPath();
    if (!up) g.rect(x - a * 3, y - b * 4, a * 6, b * 8);
    P.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])));
    g.closePath();
    g.clip('evenodd');
  }
  f();
  g.restore();
}
const shade = (x, y, a, b) => level(x, y, a, b, () => sh(x, y, a, b));
// Something standing on the low ground behind the hill, or beside its back half, is farther away than the top: where they
// meet, the hill covers it, the way it would from up here
function behind(x, y, f) {
  const h = HILL;
  if (!h || y > h.y + h.ry * 0.5 || Math.abs(x - h.x) > h.rx * 1.3) return f();
  let E = edges.get(h);
  if (!E) edges.set(h, (E = [-2, 24, 49, 74].map((dy) => scaled(h.P, 1.005, dy, h.x, h.y))));
  if (within(E[0], x, y)) return f();
  g.save();
  for (const P of E) {
    g.beginPath();
    g.rect(-400, -400, 2200, 1800);
    P.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])));
    g.closePath();
    g.clip('evenodd');
  }
  f();
  g.restore();
}
function tree(x, y, r, v, t) {
  if ((BIOME === 'desert' && v !== 4) || (BIOME === 'jungle' && v === 2)) return palm(x, y, r, t);
  if (BIOME === 'snowfield' && v !== 4) v = 2;
  const s = r * out(t),
    sw = Math.sin(tk * 0.9 + x) * s * 0.025;
  shade(x, y, s * 0.8, s * 0.26);
  ln(C.wood2, s * 0.2, [x, y], [x + sw, y - s * 0.9]);
  if (v === 2) {
    (BIOME === 'snowfield'
      ? ['#6f9391', '#8fb0ad', '#dbe7e5']
      : BIOME === 'autumn'
        ? ['#a86b45', '#bf7d4f', '#d3945f']
        : ['#5c8a66', '#6d9c70', '#83ae7d']
    )
      .map(sc)
      .forEach((c, i) =>
        pg(
          c,
          [x - s * (0.78 - i * 0.16) + sw * i, y - s * (0.45 + i * 0.62)],
          [x + s * (0.78 - i * 0.16) + sw * i, y - s * (0.45 + i * 0.62)],
          [x + sw * (i + 2), y - s * (1.55 + i * 0.62)],
        ),
      );
    return;
  }
  const c = (v === 3 ? ['#e59a97', '#f0b4ac', '#f9d0c5'] : VE[BIOME].slice(v === 1 ? 3 : 0, v === 1 ? 6 : 3)).map(sc);
  el(x + sw, y - s * 1.35, s * 0.86, s * 0.78, c[0]);
  el(x - s * 0.14 + sw, y - s * 1.5, s * 0.7, s * 0.62, c[1]);
  el(x - s * 0.28 + sw * 1.3, y - s * 1.68, s * 0.36, s * 0.28, c[2]);
  // on some trees there is fruit: it grows, ripens and falls, each in its own time
  const fruit = v < 2 && t > 4 && snow < 0.2 && spell((x | 0) * 13 + (y | 0), 1300, BIOME === 'desert' ? 0.1 : 0.42);
  if (fruit) {
    const u = fruit.u,
      ripe = ['#cfd98a', '#f0c46a', '#d9664f'][Math.min(2, (u * 4.2) | 0)];
    for (let i = 0; i < 5; i++) {
      const a = (hs(i, x | 0) - 0.5) * 1.1,
        b = hs(x | 0, i + 4) * 0.8,
        f = cl((u - 0.62 - i * 0.03) * 34),
        gone = cl((u - 0.9) * 12);
      if (gone < 1)
        el(
          x + a * s + sw * (1 - f),
          y - s * (1.1 + b) * (1 - f * f) + f * (4 + i),
          s * 0.1 * Math.min(1, u * 3.4) * (1 - gone),
          s * 0.1 * Math.min(1, u * 3.4) * (1 - gone),
          ripe,
        );
    }
  }
  if (v === 4 && snow < 0.2)
    for (const [a, d] of [
      [-0.4, -1.2],
      [0.3, -1.35],
      [0, -1.75],
      [0.45, -1.7],
    ])
      el(x + a * s, y + d * s, s * 0.1, s * 0.1, C.roof);
}
function fern(x, y, s, t) {
  s *= ease(t);
  const c = sc('#86ab62'),
    d = sc('#9fc278');
  for (let i = -2; i <= 2; i++) {
    const a = i * 0.42 + Math.sin(tk + x) * 0.03;
    g.strokeStyle = i % 2 ? d : c;
    g.lineWidth = s * 0.2;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(x, y);
    g.quadraticCurveTo(
      x + Math.sin(a) * s * 0.7,
      y - s * 0.95,
      x + Math.sin(a) * s * 1.5,
      y - s * (0.62 + 0.3 * (1 - Math.abs(i) / 2)),
    );
    g.stroke();
  }
}
// ---------- creatures ----------
const eye = (x, y, r) => el(x, y, r, r * 1.3, C.ink);
export function fish(ctx, q, s, ph) {
  g = ctx;
  const c = hue(q),
    b = mx(c, '#ffffff', 0.45);
  g.beginPath();
  const w = Math.sin(ph) * s * 0.18;
  pg(c, [-s * 0.8, 0], [-s * 1.5, -s * 0.5 + w], [-s * 1.3, w], [-s * 1.5, s * 0.5 + w]);
  pg(mx(c, '#4b4a6b', 0.14), [-s * 0.35, -s * 0.4], [s * 0.1, -s * (0.75 + q.armor * 0.6)], [s * 0.4, -s * 0.35]);
  el(0, 0, s, s * (0.55 + q.size * 0.2), c);
  el(s * 0.08, s * 0.2, s * 0.72, s * 0.28, b);
  if (q.pat < 0.5) for (let i = 0; i < 3; i++) el(-s * 0.45 + i * s * 0.3, -s * 0.16, s * 0.08, s * 0.08, mx(c, '#4b4a6b', 0.2));
  eye(s * 0.58, -s * 0.08, s * 0.1);
  if (q.diet > 0.5)
    for (let i = 0; i < 3; i++)
      pg('#fff', [s * (0.6 + i * 0.1), s * 0.16], [s * (0.65 + i * 0.1), s * 0.28], [s * (0.7 + i * 0.1), s * 0.16]);
}
// `o.dip`: the head goes down to the ground (1) or up to the branches (-1)
export function beast(ctx, q, s, ph, walk, o = {}) {
  g = ctx;
  const c = q.diet > 0.5 ? mx(hue(q), '#6f5a78', 0.35) : hue(q),
    dk = mx(c, '#4b4a6b', 0.22),
    lt = mx(c, '#fff8ec', 0.55),
    big = q.size,
    nk = q.neck * (big > 0.45 ? 1.5 : 0.45),
    L = s * (0.95 + big * 0.15),
    bh = s * (0.66 + q.fur * 0.1),
    leg = s * (0.42 + (1 - q.size) * 0.12),
    by = -leg - bh * 0.75,
    st = (i) => (walk ? Math.sin(ph + i * 1.6) * s * 0.16 : 0);
  ln(dk, s * 0.23, [-L * 0.5, by], [-L * 0.5 + st(0), 0]);
  ln(dk, s * 0.23, [L * 0.42, by], [L * 0.42 + st(1), 0]);
  const tl = 0.4 + q.tail * 1.1,
    tw = Math.sin(tk * 1.6 + s) * s * 0.08;
  if (q.fur > 0.45 && big < 0.5) el(-L * 1.02, by - bh * 0.35 + tw, s * 0.26, s * 0.26, lt);
  else {
    g.fillStyle = c;
    g.beginPath();
    g.moveTo(-L * 0.55, by - bh * 0.55);
    g.quadraticCurveTo(-L * (1 + tl * 0.4), by - bh * 0.25, -L * (0.9 + tl), by + bh * (0.15 - tl * 0.25) + tw);
    g.quadraticCurveTo(-L * (1 + tl * 0.2), by + bh * 0.5, -L * 0.5, by + bh * 0.6);
    g.fill();
  }
  const dip = o.dip || 0,
    up0 = by - bh * 0.45 - nk * s * 1.35 - (big < 0.45 ? s * 0.2 : 0),
    hxx = L * 0.72 + nk * s * 0.55 + Math.max(0, dip) * s * 0.42,
    hy = dip >= 0 ? up0 + (-s * 0.3 - up0) * dip : up0 + dip * s * 0.35,
    hr = s * (0.36 + q.brain * 0.16 + (big < 0.4 ? 0.13 : 0)) * (big > 0.6 ? 0.82 : 1);
  if (nk > 0.3) {
    g.fillStyle = c;
    g.beginPath();
    g.moveTo(L * 0.15, by - bh * 0.75);
    g.quadraticCurveTo(L * 0.75, by - bh * 0.9, hxx - hr * 0.6, hy);
    g.lineTo(hxx + hr * 0.55, hy + hr * 0.3);
    g.quadraticCurveTo(L * 1.05, by - bh * 0.1, L * 0.8, by + bh * 0.45);
    g.fill();
  }
  // whatever the head is doing, there is a neck
  if (dip)
    ln(
      c,
      hr * 1.25,
      [L * 0.55, by - bh * 0.15],
      [(L * 0.55 + hxx) / 2 + hr * 0.2, (by + hy) / 2 - hr * 0.15],
      [hxx - hr * 0.1, hy],
    );
  el(0, by, L, bh, c);
  el(s * 0.08, by + bh * 0.35, L * 0.72, bh * 0.5, lt);
  if (q.armor > 0.4)
    for (let i = 0; i < 5; i++) {
      const u = -0.72 + i * 0.34,
        X = u * L,
        Y = by - bh * Math.sqrt(1 - u * u) * 0.94,
        z = s * (0.16 + q.armor * 0.22) * (1 - Math.abs(i - 2) * 0.16);
      pg(dk, [X - z * 0.6, Y + z * 0.2], [X, Y - z], [X + z * 0.6, Y + z * 0.2]);
    }
  if (q.pat < 0.4)
    for (let i = 0; i < 4; i++) el((-0.6 + i * 0.28) * L, by - bh * (0.42 + (i % 2) * 0.18), s * 0.09, s * 0.07, dk);
  else if (q.pat < 0.65)
    for (let i = 0; i < 3; i++) ln(dk, s * 0.08, [(-0.5 + i * 0.3) * L, by - bh * 0.8], [(-0.44 + i * 0.3) * L, by - bh * 0.3]);
  ln(mx(c, '#4b4a6b', 0.12), s * 0.24, [-L * 0.3, by + bh * 0.4], [-L * 0.3 + st(2), 0]);
  ln(mx(c, '#4b4a6b', 0.12), s * 0.24, [L * 0.62, by + bh * 0.4], [L * 0.62 + st(3), 0]);
  if (q.ears > 0.15) {
    const e = 0.2 + q.ears * 0.75;
    el(hxx - hr * 0.42, hy - hr * 0.8 - s * e * 0.25, s * 0.11, s * e * 0.5, c, -0.25);
    el(hxx + hr * 0.22, hy - hr * 0.85 - s * e * 0.25, s * 0.11, s * e * 0.5, c, 0.2);
  }
  el(hxx, hy, hr * 1.08, hr, c);
  el(hxx + hr * 0.62, hy + hr * 0.3, hr * 0.55, hr * 0.45, lt);
  if (q.diet > 0.5)
    for (let i = 0; i < 3; i++)
      pg(
        '#fff',
        [hxx + hr * (0.45 + i * 0.22), hy + hr * 0.55],
        [hxx + hr * (0.54 + i * 0.22), hy + hr * 0.86],
        [hxx + hr * (0.63 + i * 0.22), hy + hr * 0.55],
      );
  eye(hxx + hr * 0.3, hy - hr * 0.12, Math.max(1.6, hr * 0.14));
  g.globalAlpha *= 0.5;
  el(hxx + hr * 0.02, hy + hr * 0.3, hr * 0.2, hr * 0.14, '#e0705f');
  g.globalAlpha *= 2;
}
export function folk(ctx, q, s, ph, walk, o = {}) {
  g = ctx;
  const c = hue(q),
    w = walk ? Math.sin(ph) : 0,
    lg = mx(c, '#6b4a45', 0.5);
  ln(lg, s * 0.22, [-s * 0.26, -s * 0.4], [-s * 0.26 + w * s * 0.2, 0]);
  ln(lg, s * 0.22, [s * 0.26, -s * 0.4], [s * 0.26 - w * s * 0.2, 0]);
  if (q.tail > 0.6) el(-s * 0.72, -s * 0.5, s * 0.22, s * 0.2, mx(c, '#fff8ec', 0.5));
  const e = 0.12 + q.ears * 0.75;
  if (q.ears > 0.12) {
    el(-s * 0.34, -s * (1.75 + e * 0.45), s * (0.17 + (1 - q.ears) * 0.05), s * (0.12 + e * 0.45), c, -0.28);
    el(s * 0.27, -s * (1.77 + e * 0.45), s * (0.17 + (1 - q.ears) * 0.05), s * (0.12 + e * 0.45), c, 0.28);
  }
  g.fillStyle = c;
  g.beginPath();
  g.moveTo(s * 0.7, -s * 0.85);
  g.bezierCurveTo(s * 0.78, -s * 0.05, -s * 0.78, -s * 0.05, -s * 0.7, -s * 0.85);
  g.bezierCurveTo(-s * 0.66, -s * 2.1, s * 0.66, -s * 2.1, s * 0.7, -s * 0.85);
  g.fill();
  el(s * 0.06, -s * 0.62, s * 0.44, s * 0.36, '#fff3df');
  if (q.armor > 0.4)
    for (let i = 0; i < 3; i++)
      pg(
        mx(c, '#4b4a6b', 0.25),
        [-s * (0.62 - i * 0.06), -s * (0.75 + i * 0.33)],
        [-s * (0.9 - i * 0.08), -s * (1 + i * 0.33)],
        [-s * (0.55 - i * 0.08), -s * (1.05 + i * 0.33)],
      );
  if (o.sc) {
    g.strokeStyle = o.sc;
    g.lineWidth = s * 0.2;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(-s * 0.5, -s * 0.92);
    g.quadraticCurveTo(s * 0.05, -s * 0.76, s * 0.56, -s * 0.92);
    g.stroke();
    ln(o.sc, s * 0.18, [-s * 0.4, -s * 0.88], [-s * 0.62, -s * 0.5]);
  }
  eye(s * 0.05, -s * 1.25, s * 0.1);
  eye(s * 0.43, -s * 1.25, s * 0.1);
  g.globalAlpha *= 0.55;
  el(-s * 0.14, -s * 1.04, s * 0.12, s * 0.08, '#e0705f');
  el(s * 0.58, -s * 1.04, s * 0.09, s * 0.08, '#e0705f');
  g.globalAlpha /= 0.55;
  if (o.flower) {
    for (let i = 0; i < 5; i++)
      el(-s * 0.36 + Math.cos(i * 1.257) * s * 0.13, -s * 1.62 + Math.sin(i * 1.257) * s * 0.13, s * 0.1, s * 0.1, '#fff4dc');
    el(-s * 0.36, -s * 1.62, s * 0.08, s * 0.08, '#f0b44c');
  }
  if (o.old) {
    ln(C.wood2, s * 0.13, [s * 0.86, 0], [s * 0.8, -s * 1.05], [s * 0.62, -s * 1.12]);
    el(s * 0.22, -s * 0.98, s * 0.26, s * 0.13, '#fffaf0');
  }
  if (o.hat) {
    el(0, -s * 1.68, s * 0.72, s * 0.15, '#e6c176');
    el(0, -s * 1.8, s * 0.38, s * 0.24, '#efd08d');
  }
  if (o.j === 'basket') {
    g.fillStyle = C.wood;
    g.beginPath();
    g.arc(s * 0.75, -s * 0.8, s * 0.34, 0, Math.PI);
    g.fill();
    el(s * 0.64, -s * 0.86, s * 0.15, s * 0.14, C.roof);
    el(s * 0.88, -s * 0.86, s * 0.15, s * 0.14, '#f6d27a');
  } else if (o.j === 'logs')
    for (const a of [0, 0.22]) ln(C.wood2, s * 0.2, [-s * 0.7, -s * (2.1 + a)], [s * 0.8, -s * (2.1 + a)]);
  else if (o.j === 'lantern') {
    ln(C.wood2, s * 0.12, [s * 0.82, 0], [s * 0.82, -s * 2.1]);
    el(s * 0.82, -s * 2.2, s * 0.2, s * 0.24, N > 0.3 ? '#ffe08f' : '#fbeecb');
  } else if (o.j === 'leaf') {
    ln('#7fa25c', s * 0.1, [s * 0.6, -s * 0.8], [s * 0.2, -s * 2.5]);
    g.fillStyle = '#8fb96a';
    g.beginPath();
    g.ellipse(s * 0.1, -s * 2.45, s * 1.05, s * 0.42, -0.08, Math.PI, 0);
    g.fill();
    ln('#6f9a55', s * 0.06, [s * 0.1, -s * 2.84], [s * 0.1, -s * 2.46]);
  } else if (o.j === 'rod') {
    const a = Math.sin(tk * 1.3 + s) * 0.06;
    ln(C.wood2, s * 0.1, [s * 0.6, -s * 0.7], [s * 2.5, -s * (2.2 + a)]);
    ln('#fffaf0', Math.max(1, s * 0.05), [s * 2.5, -s * (2.2 + a)], [s * 2.8, s * (0.5 + a * 2)]);
    el(s * 2.8, s * (0.5 + a * 2), s * 0.12, s * 0.1, C.roof);
  } else if (o.j === 'stones') {
    const a = Math.abs(Math.sin(tk * 5)) * s * 0.34;
    el(s * 0.5, -s * 0.72, s * 0.2, s * 0.17, C.stone2);
    el(s * 0.86 + a * 0.4, -s * 0.78 - a, s * 0.2, s * 0.17, C.stone);
    if (a < s * 0.07)
      for (let i = 0; i < 4; i++)
        el(s * (0.7 + Math.cos(i * 1.7) * 0.34), -s * (0.8 + Math.sin(i * 1.7) * 0.3), s * 0.06, s * 0.06, '#ffd873');
  } else if (o.j === 'hoe') {
    const a = Math.sin(tk * 3.4) * 0.4;
    ln(C.wood2, s * 0.12, [s * 0.4, -s * 0.9], [s * 1.35, -s * (0.35 + a)]);
    ln(C.stone2, s * 0.16, [s * 1.35, -s * (0.35 + a)], [s * 1.42, -s * (0.05 + a)]);
  } else if (o.j === 'flowers') {
    for (const [a, c] of [
      [-0.1, '#f3b6ae'],
      [0.1, '#f6d27a'],
      [0.28, '#c9b6dc'],
    ]) {
      ln('#86ab62', s * 0.07, [s * 0.72, -s * 0.7], [s * (0.72 + a), -s * 1.1]);
      el(s * (0.72 + a), -s * 1.14, s * 0.12, s * 0.12, c);
    }
  } else if (o.j === 'stir') {
    ln(C.wood2, s * 0.11, [s * 0.5, -s * 0.8], [s * (1.1 + Math.sin(tk * 3) * 0.2), -s * 0.3]);
  } else if (o.j === 'wave') {
    const a = Math.sin(tk * 8) * 0.25;
    ln(c, s * 0.2, [s * 0.55, -s * 0.9], [s * (0.95 + a * 0.5), -s * (1.6 + Math.abs(a) * 0.2)]);
  } else if (o.j === 'hammer') {
    const a = Math.sin(tk * 7) * 0.5 - 0.6;
    ln(C.wood2, s * 0.13, [s * 0.6, -s * 0.8], [s * 0.6 + Math.cos(a) * s * 0.7, -s * 0.8 + Math.sin(a) * s * 0.7]);
    el(s * 0.6 + Math.cos(a) * s * 0.74, -s * 0.8 + Math.sin(a) * s * 0.74, s * 0.18, s * 0.14, C.stone2);
  }
}
// ---------- buildings ----------
const RF = [
  [C.roof, '#bf6148'],
  ['#e6a157', '#cc8744'],
  ['#6f93a8', '#577a90'],
  ['#8fae72', '#759458'],
];
const scaffold = (x, y, w, h) => {
  for (const u of [-1, 0, 1]) ln('#b98f63', 4, [x + u * w, y + 3], [x + u * w, y - h]);
  for (let i = 1; i <= h / 26; i++) ln('#c9a274', 4, [x - w - 5, y - i * 26], [x + w + 5, y - i * 26]);
};
function house(b, t, up, stone, old) {
  const { x, y, s } = b,
    q = out(t),
    w = 58 * s,
    h = (40 + up * 34) * s * Math.max(0.2, q),
    rf = 44 * s * q,
    wl = stone ? '#efe6d6' : C.wall,
    rc = RF[b.v % 4].map(sc);
  sh(x - 4 * s, y + 1, w * 0.92, 11 * s); // as wide as the house: a wide dark halo makes it look pasted on
  pg(C.wall2, [x + w * 0.55, y], [x + w * 1.02, y - 13 * s], [x + w * 1.02, y - 13 * s - h], [x + w * 0.55, y - h]);
  if (t < 1) {
    pg(wl, [x - w * 0.6, y], [x + w * 0.55, y], [x + w * 0.55, y - h], [x - w * 0.6, y - h]);
    if (t > 0.6) {
      ln(C.wood, 5 * s, [x - w * 0.66, y - h], [x - 0.03 * w, y - h - rf * 1.1], [x + w * 0.6, y - h]);
      ln(
        C.wood,
        5 * s,
        [x - 0.03 * w, y - h - rf * 1.1],
        [x + w * 0.48, y - h - rf * 1.1 - 13 * s],
        [x + w * 1.1, y - h - 13 * s],
      );
    }
    scaffold(x + 8 * s, y, w * 0.85, h + rf * 0.7);
    return;
  }
  pg(wl, [x - w * 0.6, y], [x + w * 0.55, y], [x + w * 0.55, y - h], [x - 0.025 * w, y - h - rf * 0.92], [x - w * 0.6, y - h]);
  if (stone)
    for (const [a, c] of [
      [-0.45, -0.12],
      [0.28, -0.8],
      [-0.5, -0.62],
    ])
      rr(x + a * w, y + c * h, 13 * s, 7 * s, 3, C.stone);
  pg(
    rc[0],
    [x - 0.03 * w, y - h - rf * 1.14],
    [x + w * 0.48, y - h - rf * 1.14 - 13 * s],
    [x + w * 1.2, y - h - 9 * s],
    [x + w * 0.68, y - h + 6 * s],
  );
  pg(
    rc[1],
    [x - 0.03 * w, y - h - rf * 1.14],
    [x - w * 0.74, y - h + 5 * s],
    [x - w * 0.64, y - h + 9 * s],
    [x - 0.03 * w, y - h - rf * 0.92],
    [x + w * 0.6, y - h + 10 * s],
    [x + w * 0.68, y - h + 6 * s],
  );
  rr(x - 12 * s, y - 25 * s, 20 * s, 25 * s, [10 * s, 10 * s, 0, 0], C.wood);
  el(x + 3 * s, y - 11 * s, 1.8 * s, 1.8 * s, C.path);
  const win = (X, Y) => {
    const on = N > 0.3 && hs(b.b, X | 0) < 0.8;
    rr(X - 8 * s, Y - 8 * s, 16 * s, 16 * s, 4 * s, on ? '#ffdf8e' : '#8fb4bb');
    ln(wl, 2 * s, [X, Y - 8 * s], [X, Y + 8 * s]);
    ln(wl, 2 * s, [X - 8 * s, Y], [X + 8 * s, Y]);
    if (on) lamp(X, Y, 54 * s);
  };
  win(x + 20 * s, y - 20 * s);
  win(x - (up ? 4 : 1) * s, up ? y - 56 * s : y - h - 5 * s);
  if (old > 4) {
    rr(x + 10 * s, y - 9 * s, 20 * s, 5 * s, 2 * s, C.wood);
    for (let i = 0; i < 4; i++) el(x + (13 + i * 5) * s, y - 11 * s, 3 * s, 3 * s, i % 2 ? '#f0a9a2' : '#f6d27a');
  }
  if (old > 14)
    for (let i = 0; i < 7; i++)
      el(x - w * (0.58 - hs(i, b.b) * 0.14), y - i * 6.5 * s, 5 * s, 4.5 * s, i % 2 ? '#86ab62' : '#9fc278');
  const cx = x + w * 0.62,
    cy = y - h - rf * 0.9;
  rr(cx - 6 * s, cy - 12 * s, 12 * s, 24 * s, 2, C.stone2);
  for (let i = 0; i < 5; i++) {
    const u = (tk * 0.09 + i / 5 + x * 0.013) % 1;
    g.globalAlpha = (1 - u) * 0.55;
    el(cx + Math.sin(u * 5 + x) * 7 + u * 26, cy - 16 * s - u * 74, 4 + u * 11, 4 + u * 9, '#fff7ea');
    g.globalAlpha = 1;
  }
}
function ruin(b, age) {
  const s = b.s || 1,
    { x, y } = b;
  g.globalAlpha = cl(1.25 - age / 70, 0.35, 1);
  sh(x, y, 56 * s, 14 * s);
  if (b.k === 'house' || b.k === 'tower' || b.k === 'mill' || b.k === 'lighthouse' || b.k === 'stars') {
    pg('#d9ccb8', [x - 35 * s, y], [x - 35 * s, y - 38 * s], [x - 20 * s, y - 22 * s], [x - 8 * s, y - 33 * s], [x - 6 * s, y]);
    pg('#cbbda8', [x + 12 * s, y], [x + 14 * s, y - 18 * s], [x + 30 * s, y - 30 * s], [x + 34 * s, y]);
    rr(x - 5 * s, y - 10 * s, 17 * s, 10 * s, 3, '#8d7a68');
    ln(C.wood2, 5 * s, [x - 2 * s, y - 2], [x + 26 * s, y - 12 * s]);
  } else
    for (const [a, c] of [
      [-18, 0],
      [6, -4],
      [22, 2],
    ])
      el(x + a * s, y + c * s - 5, 11 * s, 8 * s, C.stone2);
  if (age > 3)
    for (let i = 0; i < 9; i++)
      el(
        x + (hs(i, b.b) - 0.5) * 76 * s,
        y - hs(i + 9, b.b) * Math.min(30, age) * s,
        8 * s * Math.min(1, age / 14),
        6 * s * Math.min(1, age / 14),
        i % 2 ? '#86ab62' : '#9fc278',
      );
  if (age > 20) fern(x - 8 * s, y - 4, 20 * s, (age - 20) / 10);
  g.globalAlpha = 1;
}
function plot(b, t) {
  const { x, y } = b;
  g.save();
  g.translate(x - 52, y - 38);
  g.transform(1, -0.12, 0.18, 1, 0, 0);
  g.globalAlpha = ease(t * 3);
  const w = 104,
    h = 66;
  rr(-5, -3, w + 10, h + 10, 11, C.cl2);
  rr(0, 0, w, h, 9, '#b98a62');
  const gr = ease((t - 0.5) / 6),
    n = b.v % 3;
  for (let j = 0; j < 3; j++) {
    rr(7, 7 + j * 20, w - 14, 12, 6, '#a87a55');
    for (let i = 0; i < 5; i++) {
      const X = 15 + i * 18.5,
        Y = 15 + j * 20,
        z = gr * (0.8 + hs(i, j) * 0.4);
      if (n === 0) {
        ln('#7fa658', 3.2, [X, Y], [X - 5 * z, Y - 12 * z]);
        ln('#7fa658', 3.2, [X, Y], [X + 5 * z, Y - 12 * z]);
        if ((i + j) % 2) el(X, Y - 13 * z, 4.6 * z, 4.6 * z, C.roof);
      } else if (n === 1) {
        ln('#d9b14f', 3.4, [X, Y], [X + 2, Y - 19 * z]);
        el(X + 2, Y - 21 * z, 3.4 * z, 6.6 * z, '#f1cf72');
      } else {
        el(X, Y - 5 * z, 8.4 * z, 7.4 * z, '#8fbf77');
        el(X, Y - 7 * z, 4.6 * z, 3.6 * z, '#b5d99a');
      }
    }
  }
  g.restore();
  g.globalAlpha = 1;
}
// Things made by hand. Nobody drew them one by one: each shape knows how to draw itself and where its parts go,
// so anything the peoples come up with has a picture. (x, y) is the middle of the base, u the size.
function made(s, x, y, u) {
  const c = s.c,
    d = mx(c, '#4b4a6b', 0.22),
    l = mx(c, '#ffffff', 0.35),
    P = s.p || [],
    q = (i, X, Y, k) => P[i] && made(P[i], X, Y, u * k),
    line = (z) => Math.max(1.6, u * z);
  switch (s.f) {
    case 'rock':
      pg(
        d,
        [x - u * 0.5, y],
        [x - u * 0.42, y - u * 0.42],
        [x - u * 0.05, y - u * 0.62],
        [x + u * 0.36, y - u * 0.46],
        [x + u * 0.5, y],
      );
      pg(
        c,
        [x - u * 0.5, y],
        [x - u * 0.42, y - u * 0.42],
        [x - u * 0.05, y - u * 0.62],
        [x + u * 0.12, y - u * 0.3],
        [x + u * 0.04, y],
      );
      pg(
        l,
        [x - u * 0.42, y - u * 0.42],
        [x - u * 0.05, y - u * 0.62],
        [x + u * 0.36, y - u * 0.46],
        [x + u * 0.12, y - u * 0.3],
      );
      return u * 0.62;
    case 'stick':
      ln(d, line(0.13), [x - u * 0.42, y - u * 0.06], [x + u * 0.42, y - u * 0.5]);
      ln(c, line(0.1), [x - u * 0.42, y - u * 0.08], [x + u * 0.42, y - u * 0.52]);
      ln(c, line(0.06), [x + u * 0.05, y - u * 0.32], [x + u * 0.1, y - u * 0.52]);
      return u * 0.6;
    case 'log':
      rr(x - u * 0.6, y - u * 0.36, u * 1.15, u * 0.36, u * 0.16, d);
      rr(x - u * 0.6, y - u * 0.36, u * 1.15, u * 0.24, u * 0.12, c);
      el(x + u * 0.52, y - u * 0.18, u * 0.12, u * 0.18, l);
      el(x + u * 0.52, y - u * 0.18, u * 0.06, u * 0.09, d);
      return u * 0.36;
    case 'bundle':
      for (let i = -3; i < 4; i++) ln(i % 2 ? c : d, line(0.06), [x + i * u * 0.05, y], [x + i * u * 0.13, y - u * 0.7]);
      ln(C.wood2, line(0.08), [x - u * 0.2, y - u * 0.26], [x + u * 0.2, y - u * 0.26]);
      return u * 0.7;
    case 'rope':
      for (let i = 0; i < 4; i++) {
        g.strokeStyle = i % 2 ? d : c;
        g.lineWidth = line(0.09);
        g.beginPath();
        g.ellipse(x, y - u * (0.12 + i * 0.09), u * 0.36, u * 0.13, 0, 0, T);
        g.stroke();
      }
      return u * 0.5;
    case 'lump':
      el(x, y - u * 0.22, u * 0.44, u * 0.26, d);
      el(x - u * 0.04, y - u * 0.28, u * 0.38, u * 0.24, c);
      el(x - u * 0.14, y - u * 0.36, u * 0.12, u * 0.07, l);
      return u * 0.5;
    case 'shell':
      pg(d, [x - u * 0.08, y], [x + u * 0.08, y], [x + u * 0.42, y - u * 0.42], [x, y - u * 0.62], [x - u * 0.42, y - u * 0.42]);
      for (let i = -2; i < 3; i++)
        ln(i % 2 ? l : c, line(0.11), [x + i * u * 0.02, y - u * 0.06], [x + i * u * 0.16, y - u * (0.56 - Math.abs(i) * 0.06)]);
      return u * 0.62;
    case 'heap':
      pg(d, [x - u * 0.5, y], [x - u * 0.16, y - u * 0.34], [x + u * 0.14, y - u * 0.36], [x + u * 0.5, y]);
      for (let i = 0; i < 11; i++)
        el(
          x + Math.sin(i * 2.4) * u * 0.34 * (1 - (i % 4) * 0.2),
          y - u * (0.05 + (i % 4) * 0.09),
          u * 0.07,
          u * 0.06,
          i % 3 ? c : l,
        );
      return u * 0.4;
    case 'sheet':
      pg(d, [x - u * 0.46, y], [x - u * 0.36, y - u * 0.56], [x + u * 0.42, y - u * 0.6], [x + u * 0.5, y - u * 0.04]);
      pg(c, [x - u * 0.46, y - u * 0.04], [x - u * 0.36, y - u * 0.6], [x + u * 0.42, y - u * 0.64], [x + u * 0.46, y - u * 0.1]);
      ln(l, line(0.04), [x - u * 0.28, y - u * 0.14], [x + u * 0.3, y - u * 0.5]);
      return u * 0.64;
    case 'tube':
    case 'flute':
      ln(d, line(0.2), [x - u * 0.44, y - u * 0.12], [x + u * 0.4, y - u * 0.5]);
      ln(c, line(0.15), [x - u * 0.44, y - u * 0.14], [x + u * 0.4, y - u * 0.52]);
      el(x + u * 0.42, y - u * 0.53, u * 0.06, u * 0.09, d);
      if (s.f === 'flute')
        for (let i = 0; i < 4; i++) el(x - u * 0.2 + i * u * 0.14, y - u * (0.26 + i * 0.064), u * 0.032, u * 0.03, C.ink);
      return u * 0.6;
    case 'blade':
      pg(
        d,
        [x - u * 0.18, y],
        [x + u * 0.2, y],
        [x + u * 0.24, y - u * 0.4],
        [x + u * 0.02, y - u * 0.84],
        [x - u * 0.24, y - u * 0.36],
      );
      pg(c, [x - u * 0.18, y], [x + u * 0.04, y], [x + u * 0.02, y - u * 0.84], [x - u * 0.24, y - u * 0.36]);
      ln(l, line(0.035), [x + u * 0.02, y - u * 0.78], [x + u * 0.2, y - u * 0.38]);
      return u * 0.84;
    case 'plank':
      for (let i = 0; i < 3; i++) {
        rr(x - u * 0.56 + i * u * 0.04, y - u * 0.14 * (i + 1), u * 1.05, u * 0.13, u * 0.03, i % 2 ? d : c);
        ln(l, line(0.02), [x - u * 0.4, y - u * 0.14 * (i + 1) + u * 0.05], [x + u * 0.3, y - u * 0.14 * (i + 1) + u * 0.05]);
      }
      return u * 0.44;
    case 'disc':
      el(x + u * 0.05, y - u * 0.4, u * 0.4, u * 0.4, d);
      el(x, y - u * 0.4, u * 0.4, u * 0.4, c);
      for (const z of [0.28, 0.16, 0.05]) el(x, y - u * 0.4, u * z, u * z, z === 0.16 ? c : l);
      return u * 0.8;
    case 'hull':
      pg(d, [x - u * 0.72, y - u * 0.36], [x + u * 0.72, y - u * 0.36], [x + u * 0.5, y], [x - u * 0.5, y]);
      el(x, y - u * 0.36, u * 0.72, u * 0.12, c);
      el(x, y - u * 0.35, u * 0.58, u * 0.07, mx(c, '#3a2c2c', 0.5));
      ln(C.wood2, line(0.05), [x + u * 0.1, y - u * 0.3], [x + u * 0.52, y - u * 0.8]);
      return u * 0.8;
    case 'cloth':
      rr(x - u * 0.46, y - u * 0.74, u * 0.92, u * 0.68, u * 0.04, c);
      for (let i = 0; i < 5; i++) {
        ln(i % 2 ? l : d, line(0.05), [x - u * 0.4, y - u * (0.14 + i * 0.13)], [x + u * 0.4, y - u * (0.14 + i * 0.13)]);
        ln(d, line(0.03), [x - u * 0.36 + i * u * 0.18, y - u * 0.06], [x - u * 0.36 + i * u * 0.18, y + u * 0.04]);
      }
      return u * 0.74;
    case 'bag':
      el(x, y - u * 0.3, u * 0.42, u * 0.32, d);
      el(x - u * 0.04, y - u * 0.32, u * 0.38, u * 0.3, c);
      pg(
        c,
        [x - u * 0.14, y - u * 0.56],
        [x + u * 0.12, y - u * 0.56],
        [x + u * 0.22, y - u * 0.78],
        [x - u * 0.22, y - u * 0.78],
      );
      ln(C.wood2, line(0.06), [x - u * 0.15, y - u * 0.58], [x + u * 0.13, y - u * 0.58]);
      return u * 0.78;
    case 'bowl':
    case 'filled':
    case 'drum': {
      const z = s.f === 'drum' ? P[0]?.c || l : s.f === 'filled' ? P[1]?.c || l : mx(c, '#3a2c2c', 0.45);
      pg(d, [x - u * 0.46, y - u * 0.48], [x + u * 0.46, y - u * 0.48], [x + u * 0.24, y], [x - u * 0.24, y]);
      pg(c, [x - u * 0.46, y - u * 0.48], [x + u * 0.1, y - u * 0.48], [x + u * 0.04, y], [x - u * 0.24, y]);
      el(x, y - u * 0.48, u * 0.46, u * 0.13, l);
      el(x, y - u * 0.48, u * 0.39, u * 0.1, z);
      if (s.f === 'filled')
        for (let i = 0; i < 6; i++)
          el(x + (i - 2.5) * u * 0.12, y - u * (0.52 + (i % 2) * 0.05), u * 0.08, u * 0.07, i % 2 ? z : mx(z, '#ffffff', 0.25));
      if (s.f === 'drum')
        for (let i = -2; i < 3; i++) ln(l, line(0.03), [x + i * u * 0.18, y - u * 0.42], [x + i * u * 0.1, y - u * 0.05]);
      return u * 0.6;
    }
    case 'brick':
      for (const [i, j] of [
        [0, 0],
        [1, 0],
        [0.5, 1],
      ]) {
        rr(x - u * 0.5 + i * u * 0.5, y - u * 0.26 * (j + 1), u * 0.46, u * 0.24, u * 0.04, j ? l : c);
        rr(x - u * 0.5 + i * u * 0.5, y - u * 0.26 * j - u * 0.08, u * 0.46, u * 0.06, u * 0.02, d);
      }
      return u * 0.52;
    case 'lens':
      ln(C.wood2, line(0.08), [x, y], [x, y - u * 0.3]);
      el(x, y - u * 0.56, u * 0.34, u * 0.36, C.wood);
      el(x, y - u * 0.56, u * 0.27, u * 0.29, mx(c, '#d8f0ef', 0.45));
      ln('#ffffff', line(0.05), [x - u * 0.12, y - u * 0.6], [x + u * 0.02, y - u * 0.74]);
      return u * 0.92;
    case 'figure':
      el(x, y - u * 0.24, u * 0.24, u * 0.26, c);
      el(x, y - u * 0.6, u * 0.19, u * 0.18, c);
      pg(c, [x - u * 0.15, y - u * 0.68], [x - u * 0.05, y - u * 0.74], [x - u * 0.13, y - u * 0.98]);
      pg(c, [x + u * 0.15, y - u * 0.68], [x + u * 0.05, y - u * 0.74], [x + u * 0.13, y - u * 0.98]);
      el(x - u * 0.06, y - u * 0.61, u * 0.025, u * 0.03, C.ink);
      el(x + u * 0.06, y - u * 0.61, u * 0.025, u * 0.03, C.ink);
      return u * 0.95;
    case 'fire': {
      const f = Math.sin(tk * 7 + x) * u * 0.05;
      ln(C.wood2, line(0.1), [x - u * 0.34, y - u * 0.02], [x + u * 0.3, y - u * 0.16]);
      ln(C.wood, line(0.1), [x + u * 0.34, y - u * 0.02], [x - u * 0.3, y - u * 0.16]);
      pg(
        '#e8835a',
        [x - u * 0.26, y - u * 0.12],
        [x + u * 0.26, y - u * 0.12],
        [x + u * 0.16, y - u * 0.5],
        [x + f, y - u * 0.9],
        [x - u * 0.2, y - u * 0.46],
      );
      pg('#f6d27a', [x - u * 0.14, y - u * 0.12], [x + u * 0.14, y - u * 0.12], [x + f * 0.6, y - u * 0.56]);
      lamp(x, y - u * 0.4, u * 2.2);
      return u * 0.9;
    }
    case 'lamp':
    case 'oven':
      if (s.f === 'oven') {
        el(x, y - u * 0.3, u * 0.48, u * 0.46, d);
        el(x - u * 0.03, y - u * 0.32, u * 0.44, u * 0.43, c);
        rr(x - u * 0.6, y, u * 1.2, u * 0.3, 2, 'rgba(0,0,0,0)');
        el(x, y - u * 0.16, u * 0.2, u * 0.17, '#5a3a30');
        el(x, y - u * 0.12, u * 0.14, u * 0.11, '#f3a45a');
      } else {
        rr(x - u * 0.26, y - u * 0.62, u * 0.52, u * 0.6, u * 0.12, mx(c, '#e9f6f4', 0.4));
        el(x, y - u * 0.26, u * 0.13, u * 0.18, '#f6c066');
        el(x, y - u * 0.22, u * 0.07, u * 0.1, '#fff0c0');
        ln(C.wood2, line(0.06), [x - u * 0.26, y - u * 0.64], [x + u * 0.26, y - u * 0.64]);
      }
      lamp(x, y - u * 0.25, u * 2.4);
      return u * 0.75;
    case 'wall':
    case 'house':
    case 'topped': {
      const w = s.f === 'topped' ? 0.36 : 0.52,
        rows = s.f === 'topped' ? 6 : 4,
        k = s.f === 'house' && P[0] ? P[0].c : c;
      for (let j = 0; j < rows; j++)
        for (let i = 0; i < 3; i++) {
          const a = x - u * w + (i - (j % 2) * 0.5) * u * w * 0.68,
            L = Math.max(x - u * w, a),
            R = Math.min(x + u * w, a + u * w * 0.64 + (i === 2 ? u * w : 0));
          if (R > L)
            rr(
              L,
              y - (j + 1) * u * 0.2,
              R - L,
              u * 0.185,
              u * 0.03,
              (i + j) % 3 ? k : mx(k, i % 2 ? '#ffffff' : '#4b4a6b', 0.14),
            );
        }
      const h = rows * 0.2 * u;
      if (s.f === 'house') {
        rr(x - u * 0.12, y - u * 0.42, u * 0.24, u * 0.42, u * 0.08, mx(k, '#3a2c2c', 0.55));
        const z = P[1]?.c || C.roof;
        pg(
          mx(z, '#4b4a6b', 0.15),
          [x - u * 0.68, y - h + u * 0.04],
          [x + u * 0.68, y - h + u * 0.04],
          [x + u * 0.1, y - h - u * 0.5],
          [x - u * 0.1, y - h - u * 0.5],
        );
        pg(
          z,
          [x - u * 0.68, y - h + u * 0.04],
          [x + u * 0.16, y - h + u * 0.04],
          [x, y - h - u * 0.5],
          [x - u * 0.1, y - h - u * 0.5],
        );
        return h + u * 0.5;
      }
      return s.f === 'topped' ? h + (q(1, x, y - h, 0.62) || 0) : h;
    }
    case 'tent': {
      const z = P[1]?.c || c;
      pg(z, [x - u * 0.66, y], [x + u * 0.36, y], [x - u * 0.04, y - u * 0.94]);
      pg(mx(z, '#4b4a6b', 0.2), [x + u * 0.36, y], [x + u * 0.7, y - u * 0.18], [x - u * 0.04, y - u * 0.94]);
      pg(C.ink, [x - u * 0.26, y], [x + u * 0.06, y], [x - u * 0.06, y - u * 0.5]);
      ln(P[0]?.c || C.wood2, line(0.06), [x - u * 0.12, y - u * 1.08], [x, y - u * 0.86]);
      ln(P[0]?.c || C.wood2, line(0.06), [x + u * 0.1, y - u * 1.08], [x - u * 0.06, y - u * 0.86]);
      return u * 1.08;
    }
    case 'wheel':
    case 'sail': {
      const Y = y - u * (s.f === 'sail' ? 1.15 : 0.52),
        z = P[0]?.c || c,
        n = s.f === 'sail' ? 4 : 6;
      if (s.f === 'sail') ln(P[1]?.c || C.wood, line(0.12), [x, y], [x, Y]);
      else ln(P[1]?.c || C.wood, line(0.1), [x - u * 0.6, y], [x, Y]);
      g.save();
      g.translate(x, Y);
      g.rotate(tk * (s.f === 'sail' ? 0.8 : 0.4));
      if (s.f === 'wheel') {
        el(0, 0, u * 0.46, u * 0.46, mx(z, '#4b4a6b', 0.2));
        el(0, 0, u * 0.36, u * 0.36, mx(z, '#ffffff', 0.25));
      }
      for (let i = 0; i < n; i++) {
        g.rotate(T / n);
        if (s.f === 'sail') {
          ln(C.wood2, line(0.05), [0, 0], [0, -u * 0.72]);
          pg(z, [u * 0.03, -u * 0.14], [u * 0.26, -u * 0.2], [u * 0.26, -u * 0.7], [u * 0.03, -u * 0.7]);
        } else ln(mx(z, '#4b4a6b', 0.2), line(0.06), [0, 0], [0, -u * 0.4]);
      }
      el(0, 0, u * 0.08, u * 0.08, C.wood);
      g.restore();
      return u * (s.f === 'sail' ? 1.85 : 1);
    }
    case 'page':
      made({ f: 'sheet', c: s.c }, x, y, u);
      for (let i = 0; i < 9; i++) {
        const X = x - u * 0.22 + (i % 3) * u * 0.2,
          Y = y - u * (0.2 + ((i / 3) | 0) * 0.14),
          k = P[0]?.c || C.ink;
        i % 4 === 1
          ? el(X, Y, u * 0.045, u * 0.045, k)
          : ln(k, line(0.035), [X - u * 0.05, Y + u * 0.03], [X + u * (i % 2 ? 0.02 : 0.06), Y - u * 0.04]);
      }
      return u * 0.64;
    case 'balloon':
      el(x, y - u * 1.1, u * 0.5, u * 0.56, d);
      el(x - u * 0.06, y - u * 1.12, u * 0.42, u * 0.52, c);
      el(x - u * 0.16, y - u * 1.3, u * 0.12, u * 0.16, l);
      ln(C.wood2, line(0.03), [x - u * 0.24, y - u * 0.62], [x - u * 0.12, y - u * 0.2]);
      ln(C.wood2, line(0.03), [x + u * 0.24, y - u * 0.62], [x + u * 0.12, y - u * 0.2]);
      rr(x - u * 0.16, y - u * 0.22, u * 0.32, u * 0.22, u * 0.05, C.wood);
      return u * 1.66;
    case 'rocket':
      pg(C.roof, [x - u * 0.14, y - u * 0.3], [x - u * 0.36, y], [x - u * 0.12, y - u * 0.06]);
      pg(C.roof, [x + u * 0.14, y - u * 0.3], [x + u * 0.36, y], [x + u * 0.12, y - u * 0.06]);
      rr(x - u * 0.17, y - u * 1.1, u * 0.34, u * 1.06, u * 0.1, d);
      rr(x - u * 0.17, y - u * 1.1, u * 0.22, u * 1.06, u * 0.1, c);
      pg(l, [x - u * 0.17, y - u * 1.04], [x + u * 0.17, y - u * 1.04], [x, y - u * 1.44]);
      return u * 1.44;
    case 'raft':
      for (let i = 0; i < 4; i++)
        rr(x - u * 0.6 + i * u * 0.3, y - u * 0.3 - i * 0.5, u * 0.28, u * 0.3, u * 0.08, i % 2 ? c : d);
      for (let i = 0; i < 4; i++) el(x - u * 0.46 + i * u * 0.3, y - u * 0.3, u * 0.14, u * 0.07, l);
      ln(C.wood2, line(0.05), [x - u * 0.58, y - u * 0.16], [x + u * 0.58, y - u * 0.16]);
      return u * 0.36;
    case 'sprout':
      for (let j = 0; j < 2; j++)
        for (let i = 0; i < 4; i++) {
          const X = x - u * 0.45 + i * u * 0.28 + j * u * 0.08,
            Y = y - j * u * 0.22;
          el(X, Y, u * 0.12, u * 0.05, '#a97f5c');
          ln('#8fae5c', line(0.05), [X, Y], [X, Y - u * 0.34]);
          el(X - u * 0.06, Y - u * 0.24, u * 0.07, u * 0.04, '#9fc278');
          el(X, Y - u * 0.38, u * 0.06, u * 0.08, P[0]?.c || '#e9c765');
        }
      return u * 0.7;
    default: {
      // tied: a handle, and what it is for at the end of it
      const top = u * 0.86;
      ln(d, line(0.13), [x + u * 0.03, y], [x + u * 0.03, y - top]);
      ln(P[0]?.c || c, line(0.11), [x, y], [x, y - top]);
      const h = q(1, x, y - top + u * 0.1, 0.6) || u * 0.4;
      ln('#e9dcc0', line(0.05), [x - u * 0.11, y - top + u * 0.12], [x + u * 0.11, y - top + u * 0.04]);
      ln('#e9dcc0', line(0.05), [x - u * 0.11, y - top + u * 0.04], [x + u * 0.11, y - top + u * 0.12]);
      return top + h;
    }
  }
}
// in the village, on a low stone if it is small
function shown(b, t) {
  const { x, y, v } = b;
  if (v.big) {
    sh(x + 4, y, 46, 14);
    const h = made(v.sk, x, y, 62 * Math.max(0.3, t));
    if (t < 1) scaffold(x, y, 40, h + 14);
    return;
  }
  sh(x + 3, y, 34, 11);
  rr(x - 27, y - 15, 54, 16, 6, C.stone2);
  el(x, y - 15, 27, 8, C.stone);
  if (t >= 1) made(v.sk, x, y - 14, 44);
  else scaffold(x, y, 28, 40);
}
// inventions: body, material, top and extras all come from their grammar
function invention(b, t) {
  if (b.v.sk) return shown(b, t);
  const { x, y } = b,
    v = b.v,
    c = v.col || '#cfc8bb',
    d = mx(c, '#4b4a6b', 0.18),
    l = mx(c, '#ffffff', 0.35),
    q = Math.max(0.14, t),
    W_ = 30 * (v.wide || 1),
    n = v.h || 2,
    u = 30 * q;
  sh(x + 5, y, W_ * 1.5, 14);
  el(x, y - 2, W_ * 1.35, 11, C.stone2);
  el(x, y - 5, W_ * 1.2, 9, C.stone);
  let h = 6;
  const tier = (w1, w2, H_) => {
    pg(c, [x - w1, y - h], [x + w1, y - h], [x + w2, y - h - H_], [x - w2, y - h - H_]);
    pg(d, [x + w1 * 0.3, y - h], [x + w1, y - h], [x + w2, y - h - H_], [x + w2 * 0.3, y - h - H_]);
    h += H_;
  };
  const k = v.c;
  if (k === 'arch') {
    g.strokeStyle = d;
    g.lineWidth = 17;
    g.beginPath();
    g.arc(x + 3, y - 6, 44 * q, Math.PI, 0);
    g.stroke();
    g.strokeStyle = c;
    g.lineWidth = 15;
    g.beginPath();
    g.arc(x, y - 6, 44 * q, Math.PI, 0);
    g.stroke();
    h = 58 * q;
  } else if (k === 'wheel' || k === 'machine' || k === 'loom') {
    tier(W_ * 0.8, W_ * 0.7, u);
    if (t >= 1) {
      g.save();
      g.translate(x, y - h - 22);
      g.rotate(tk * (k === 'loom' ? 0.25 : 0.5));
      g.strokeStyle = d;
      g.lineWidth = 7;
      g.beginPath();
      g.arc(0, 0, 30, 0, T);
      g.stroke();
      for (let i = 0; i < 6; i++) {
        g.rotate(T / 6);
        ln(l, 5, [0, 0], [0, -29]);
        el(0, -30, 5, 5, i % 2 ? C.roof : '#f6d27a');
      }
      g.restore();
      el(x, y - h - 22, 7, 7, C.wood);
      h += 52;
    }
  } else if (k === 'fountain' || k === 'well') {
    el(x, y - 12, W_ * 1.25, 15, d);
    el(x, y - 15, W_ * 1.05, 11, C.wt);
    tier(8, 6, u * 1.2);
    if (t >= 1)
      for (let i = 0; i < 10; i++) {
        const a = (tk * 0.6 + i / 10) % 1,
          s = i % 2 ? 1 : -1;
        el(x + s * a * W_ * (0.5 + i * 0.05), y - h - Math.sin(a * Math.PI) * 24 + a * (h - 16), 3.2, 3.6, '#dff2f0');
      }
  } else if (k === 'garden' || k === 'nest') {
    tier(W_, W_ * 1.15, u * 0.7);
    for (let i = 0; i < 5; i++)
      el(x - W_ * 0.8 + i * W_ * 0.4, y - h - 5 - (i % 2) * 7, 11 * q, 10 * q, sc(i % 2 ? '#86ab62' : '#9fc278'));
    for (let i = 0; i < 4; i++)
      el(x - W_ * 0.6 + i * W_ * 0.4, y - h - 12, 3.5, 3.5, ['#f3b6ae', '#f6d27a', '#fff4dc', '#c9b6dc'][i]);
    h += 16;
  } else if (k === 'staircase') {
    for (let i = 0; i < 5 * q; i++) {
      rr(x - 34 + i * 13, y - 8 - (i + 1) * 15, 40, (i + 1) * 15 + 2, 3, i % 2 ? c : l);
    }
    h = 86 * q;
  } else if (k === 'organ') {
    for (let i = 0; i < 6; i++) {
      const z = (34 + [0, 14, 30, 36, 20, 6][i]) * q,
        o = t >= 1 ? Math.sin(tk * 2 + i) * 2 : 0;
      rr(x - 31 + i * 11, y - 8 - z - o, 9, z + o, 4, i % 2 ? c : l);
      el(x - 26.5 + i * 11, y - 10 - z - o, 4.5, 2.5, d);
    }
    h = 78 * q;
  } else if (k === 'mirror') {
    tier(8, 8, u * 0.6);
    el(x + 3, y - h - 32 * q, 31 * q, 36 * q, d);
    el(x, y - h - 32 * q, 31 * q, 36 * q, c);
    el(x, y - h - 32 * q, 24 * q, 29 * q, N > 0.3 ? '#7f93c9' : '#cfe9ea');
    if (t >= 1) ln('#ffffff', 4, [x - 10, y - h - 40], [x + 2, y - h - 52]);
    h += 70 * q;
  } else for (let i = 0; i < n; i++) tier(W_ * (1 - i * 0.2), W_ * (0.9 - i * 0.2), u);
  if (t < 1) {
    scaffold(x, y, W_ + 8, h + 16);
    return;
  }
  const a = ['wheel', 'machine', 'loom', 'arch', 'fountain', 'well', 'garden', 'nest', 'staircase', 'organ', 'mirror'].includes(k)
      ? -1
      : k === 'bell'
        ? 6
        : v.top || 0,
    Y = y - h;
  if (a === 0) {
    pg(sc(C.roof), [x - W_ * 0.75, Y + 3], [x + W_ * 0.75, Y + 3], [x, Y - 36]);
    h += 36;
  } else if (a === 1) {
    g.fillStyle = l;
    g.beginPath();
    g.arc(x, Y + 2, W_ * 0.62, Math.PI, 0);
    g.fill();
    h += 22;
  } else if (a === 2) {
    el(x, Y - 16, 16, 16, N > 0.3 ? '#ffe9a6' : l);
    lamp(x, Y - 16, 110);
    h += 32;
  } else if (a === 3) {
    for (const z of [-1, 0, 1]) pg(z ? d : c, [x + z * 13 - 7, Y + 2], [x + z * 13 + 7, Y + 2], [x + z * 15, Y - (z ? 22 : 38)]);
    h += 36;
  } else if (a === 4) {
    el(x, Y - 3, W_ * 0.75, 7, d);
    el(x, Y - 6, W_ * 0.6, 5, N > 0.3 ? '#ffdf8e' : l);
    lamp(x, Y - 6, 80);
    h += 10;
  } else if (a === 5) {
    ln(C.wood2, 4, [x, Y], [x, Y - 44]);
    el(x, Y - 47, 6, 6, C.roof);
    g.strokeStyle = d;
    g.lineWidth = 2.5;
    for (let i = 1; i < 4; i++) {
      g.globalAlpha = 0.75 - ((tk * 0.7 + i / 3) % 1) * 0.75;
      g.beginPath();
      g.ellipse(x, Y - 47, ((tk * 0.7 + i / 3) % 1) * 38, ((tk * 0.7 + i / 3) % 1) * 15, 0, 0, T);
      g.stroke();
    }
    g.globalAlpha = 1;
    h += 46;
  } else if (a === 6) {
    const z = Math.sin(tk * 1.4) * 0.22;
    ln(C.wood2, 5, [x - 22, Y], [x - 22, Y - 46]);
    ln(C.wood2, 5, [x + 22, Y], [x + 22, Y - 46]);
    ln(C.wood, 6, [x - 27, Y - 46], [x + 27, Y - 46]);
    g.save();
    g.translate(x, Y - 44);
    g.rotate(z);
    pg(l, [-6, 0], [6, 0], [16, 30], [-16, 30]);
    el(0, 30, 17, 5, d);
    el(0, 35, 4, 4, C.wood2);
    g.restore();
  }
  const e = v.extra || 0;
  if (e === 1) {
    const f = Math.sin(tk * 2 + x) * 3;
    ln(C.wood2, 3, [x + W_ * 0.9, y - 6], [x + W_ * 0.9, y - 66]);
    pg(COL[((v.hue * 10) | 0) % 10], [x + W_ * 0.9, y - 66], [x + W_ * 0.9 + 27, y - 58 + f], [x + W_ * 0.9, y - 49]);
  } else if (e === 2) {
    for (const z of [-1, 1]) {
      ln(C.wood2, 3, [x + z * W_ * 1.15, y - 2], [x + z * W_ * 1.15, y - 30]);
      el(x + z * W_ * 1.15, y - 34, 5.5, 6.5, N > 0.3 ? '#ffe08f' : '#fbeecb');
      lamp(x + z * W_ * 1.15, y - 34, 64);
    }
  } else if (e === 3)
    for (let i = 0; i < 5; i++) {
      const z = tk * 0.5 + i * 1.26;
      el(x + Math.cos(z) * W_ * 1.5, y - 46 + Math.sin(z) * 13 - Math.sin(tk + i) * 4, 4, 4, i % 2 ? '#f6d27a' : l);
    }
  else if (e === 4)
    for (let i = 0; i < 7; i++)
      el(x - W_ * 1.1 + i * W_ * 0.37, y + 3 + (i % 2) * 3, 4.5, 4, ['#f3b6ae', '#f6d27a', '#fff4dc'][i % 3]);
  lamp(x, y - 30, 46, 0.5);
}
const B = {
  invention,
  tent(b, t) {
    const { x, y } = b,
      q = out(t);
    sh(x, y, 44, 13);
    pg('#d8b384', [x - 40 * q, y], [x + 26 * q, y], [x - 4, y - 58 * q]);
    pg('#b98f63', [x + 26 * q, y], [x + 46 * q, y - 11], [x - 4, y - 58 * q]);
    pg(C.ink, [x - 16 * q, y], [x + 6 * q, y], [x - 4, y - 34 * q]);
    ln(C.wood2, 4, [x - 9, y - 68 * q], [x - 1, y - 52 * q], [x + 6, y - 68 * q]);
  },
  fire(b) {
    const { x, y } = b;
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * T;
      el(x + Math.cos(a) * 25, y + Math.sin(a) * 11, 7, 5.5, i % 2 ? C.stone : C.stone2);
    }
    ln(C.wood2, 8, [x - 13, y + 3], [x + 12, y - 5]);
    ln(C.wood, 8, [x - 12, y - 5], [x + 13, y + 3]);
    const f = (h, w, c, p) => {
      const a = Math.sin(tk * 7 + p) * 4;
      g.fillStyle = c;
      g.beginPath();
      g.moveTo(x - w, y - 2);
      g.quadraticCurveTo(x - w, y - h * 0.5, x + a, y - h - Math.sin(tk * 9 + p) * 4);
      g.quadraticCurveTo(x + w, y - h * 0.5, x + w, y - 2);
      g.fill();
    };
    f(42, 14, '#e8835a', 0);
    f(27, 9, '#f6c25f', 2);
    lamp(x, y - 14, 230);
  },
  field: plot,
  orchard(b, t) {
    for (const [a, c, i] of [
      [-34, -16, 0],
      [12, -20, 1],
      [-12, 10, 2],
      [38, 8, 3],
    ])
      tree(b.x + a, b.y + c, 21, 4, cl(t * 1.4 - i * 0.12));
  },
  mill(b, t) {
    const { x, y } = b,
      q = Math.max(0.15, t);
    sh(x + 8, y, 66, 18);
    pg(C.wall, [x - 40, y], [x + 40, y], [x + 40 - 13 * q, y - 128 * q], [x - 40 + 13 * q, y - 128 * q]);
    pg(C.wall2, [x + 12, y], [x + 40, y], [x + 40 - 13 * q, y - 128 * q], [x + 10, y - 128 * q]);
    if (t < 1) {
      scaffold(x, y, 40, 120 * q);
      return;
    }
    pg(sc(C.roof), [x - 35, y - 124], [x + 35, y - 124], [x, y - 172]);
    rr(x - 11, y - 32, 22, 32, [11, 11, 0, 0], C.wood);
    rr(x - 7, y - 76, 14, 16, 4, N > 0.3 ? '#ffdf8e' : '#8fb4bb');
    lamp(x, y - 68, 60);
    g.save();
    g.translate(x - 2, y - 122);
    g.rotate(tk * 0.35);
    for (let i = 0; i < 4; i++) {
      g.rotate(T / 4);
      ln(C.wood2, 5, [0, 0], [0, -88]);
      pg('#fff6e2', [3, -20], [25, -24], [25, -84], [3, -86]);
      ln(C.wood, 2, [4, -42], [25, -44]);
      ln(C.wood, 2, [4, -63], [25, -65]);
    }
    g.restore();
    el(x - 2, y - 122, 7, 7, C.wood);
  },
  lighthouse(b, t) {
    const { x, y } = b,
      h = 160 * Math.max(0.1, t);
    sh(x, y, 46, 14);
    el(x, y - 2, 46, 17, C.stone2);
    el(x, y - 9, 40, 14, C.stone);
    const q = (v) => 27 - (10 * v) / 160;
    pg('#fdf4e3', [x - 27, y - 9], [x + 27, y - 9], [x + q(h), y - h], [x - q(h), y - h]);
    for (const a of [32, 93])
      if (a + 27 < h)
        pg(C.roof, [x - q(a), y - a - 8], [x + q(a), y - a - 8], [x + q(a + 27), y - a - 35], [x - q(a + 27), y - a - 35]);
    if (t < 1) {
      scaffold(x, y - 8, 32, h);
      return;
    }
    rr(x - 23, y - h - 6, 46, 8, 3, C.wood2);
    rr(x - 13, y - h - 30, 26, 25, 4, N > 0.3 ? '#ffe9a6' : '#cfe4e0');
    pg(sc(C.roof), [x - 19, y - h - 29], [x + 19, y - h - 29], [x, y - h - 54]);
    lamp(x, y - h - 17, 170);
  },
  tower(b, t) {
    const { x, y } = b,
      h = 112 * Math.max(0.1, t);
    sh(x + 6, y, 46, 15);
    rr(x - 27, y - h, 54, h, 4, '#efe6d6');
    g.globalAlpha = 0.5;
    rr(x + 8, y - h, 19, h, 3, C.wall2);
    g.globalAlpha = 1;
    if (t < 1) {
      scaffold(x, y, 34, h);
      return;
    }
    for (const [a, c] of [
      [-16, -44],
      [4, -52],
      [10, -68],
    ])
      rr(x + a, y + c, 14, 7, 3, C.stone);
    rr(x - 12, y - 34, 24, 34, [12, 12, 0, 0], C.wood);
    pg(sc('#6f93a8'), [x - 36, y - h + 3], [x + 36, y - h + 3], [x, y - h - 58]);
    el(x, y - h + 26, 14, 14, N > 0.3 ? '#ffeab5' : '#fffaf0');
    const hr = (tk / 3600) % 12;
    ln(C.ink, 3, [x, y - h + 26], [x + Math.sin((hr / 12) * T) * 7, y - h + 26 - Math.cos((hr / 12) * T) * 7]);
    ln(C.ink, 2.4, [x, y - h + 26], [x + Math.sin((hr % 1) * T) * 11, y - h + 26 - Math.cos((hr % 1) * T) * 11]);
    lamp(x, y - h + 26, 64);
    const fl = Math.sin(tk * 2) * 3;
    ln(C.wood2, 3, [x, y - h - 56], [x, y - h - 84]);
    pg('#e6a157', [x, y - h - 84], [x + 27, y - h - 77 + fl], [x, y - h - 68]);
  },
  market(b, t) {
    const q = ease(t);
    for (const [dx, dy, c] of [
      [-40, 0, C.roof],
      [34, 8, '#6f93a8'],
    ]) {
      const x = b.x + dx,
        y = b.y + dy;
      sh(x, y, 36, 11);
      ln(C.wood2, 4, [x - 28, y], [x - 28, y - 46 * q]);
      ln(C.wood2, 4, [x + 28, y], [x + 28, y - 46 * q]);
      rr(x - 31, y - 22 * q, 62, 20 * q, 3, C.wood);
      for (let i = 0; i < 5; i++) el(x - 22 + i * 11, y - 24 * q, 6, 5, [C.roof, '#f6d27a', '#8fbf77'][i % 3]);
      for (let i = 0; i < 6; i++)
        pg(
          i % 2 ? '#fff6e2' : c,
          [x - 30 + i * 10, y - 60 * q],
          [x - 20 + i * 10, y - 60 * q],
          [x - 24 + i * 12, y - 41 * q],
          [x - 36 + i * 12, y - 41 * q],
        );
      lamp(x, y - 32, 64);
    }
  },
  stones(b, t) {
    const { x, y } = b;
    for (const [a, c, h] of [
      [-30, 0, 46],
      [0, -8, 62],
      [30, 2, 50],
    ]) {
      const z = h * ease(t);
      sh(x + a, y + c, 17, 6);
      rr(x + a - 12, y + c - z, 24, z, [10, 10, 3, 3], C.stone2);
      rr(x + a - 12, y + c - z, 15, z - 3, [10, 8, 3, 3], C.stone);
      if (t >= 1)
        for (let i = 0; i < 3; i++)
          ln('#8b8378', 2.4, [x + a - 6, y + c - z + 14 + i * 9], [x + a + (i % 2 ? 2 : 5), y + c - z + 12 + i * 9]);
    }
  },
  stars(b, t) {
    const { x, y } = b,
      q = Math.max(0.15, t);
    sh(x, y, 50, 14);
    rr(x - 36, y - 46 * q, 72, 46 * q, 5, '#efe6d6');
    if (t < 1) {
      scaffold(x, y, 42, 70 * q);
      return;
    }
    g.fillStyle = sc('#a9b8dc');
    g.beginPath();
    g.arc(x, y - 44, 38, Math.PI, 0);
    g.fill();
    pg('#4a4768', [x - 5, y - 81], [x + 11, y - 79], [x + 11, y - 46], [x - 5, y - 46]);
    if (N > 0.2) {
      g.save();
      g.translate(x + 3, y - 64);
      g.rotate(0.5);
      rr(-5, -42, 10, 42, 3, '#8b7aa8');
      g.restore();
    }
    rr(x - 9, y - 26, 18, 26, [9, 9, 0, 0], C.wood);
    lamp(x + 3, y - 60, 60);
  },
  rocket(b, t) {
    const { x, y } = b;
    sh(x, y, 36, 11);
    el(x, y - 2, 34, 10, C.stone2);
    const h = 104 * Math.max(0.12, t);
    rr(x - 16, y - h, 32, h - 8, [16, 16, 6, 6], '#fbf3e4');
    pg(C.roof, [x - 16, y - 28], [x - 30, y - 2], [x - 14, y - 8]);
    pg(C.roof, [x + 16, y - 28], [x + 30, y - 2], [x + 14, y - 8]);
    if (t < 1) {
      scaffold(x, y, 32, h + 12);
      return;
    }
    pg(C.roof, [x - 15, y - h + 12], [x + 15, y - h + 12], [x, y - h - 28]);
    el(x, y - h + 38, 9, 9, '#8fb4bb');
    ln(C.wood, 3, [x + 26, y], [x + 26, y - 84]);
    lamp(x, y - h + 38, 50);
  },
};
function drawBridge(t, X, Y) {
  const n = Math.ceil(9 * t);
  for (let i = 0; i < n; i++) {
    const u = i / 8,
      x = X + u * 92,
      y = Y - Math.sin(u * Math.PI) * 17;
    rr(x - 6, y - 15, 10, 34, 3, i % 2 ? C.wood : '#ab7d5b');
  }
  if (t < 1) return;
  for (const o of [-18, 20]) {
    g.strokeStyle = C.wood2;
    g.lineWidth = 5;
    g.beginPath();
    g.moveTo(X - 6, Y + o);
    g.quadraticCurveTo(X + 46, Y + o - 36, X + 98, Y + o);
    g.stroke();
  }
}
function dock(t, geo) {
  const [dx, dy] = geo.dock;
  g.save();
  g.translate(dx, dy);
  g.rotate(harbour(geo).a - 0.487); // the planks were drawn going right and a little down
  for (let i = 0; i < 9 * t; i++) {
    const x = i * 17,
      y = i * 9;
    if (i % 3 === 0) ln(C.wood2, 7, [x, y], [x, y + 26]);
    g.save();
    g.translate(x, y);
    g.rotate(0.5);
    rr(-8, -17, 14, 34, 3, i % 2 ? C.wood : '#ab7d5b');
    g.restore();
  }
  g.restore();
}
function boat(x, y, c) {
  const bx = x + Math.sin(tk * 0.12 + x) * 26,
    by = y + Math.sin(tk * 1.1 + x) * 3;
  g.globalAlpha = 0.35;
  el(bx, by + 14, 58, 11, C.foam);
  g.globalAlpha = 1;
  ln(C.wood2, 5, [bx, by], [bx, by - 82]);
  pg('#fff6e2', [bx + 4, by - 80], [bx + 45, by - 18], [bx + 4, by - 14]);
  pg(c, [bx - 4, by - 68], [bx - 29, by - 18], [bx - 4, by - 14]);
  g.fillStyle = C.wood;
  g.beginPath();
  g.moveTo(bx - 47, by - 8);
  g.lineTo(bx + 51, by - 8);
  g.quadraticCurveTo(bx + 35, by + 17, bx, by + 17);
  g.quadraticCurveTo(bx - 33, by + 17, bx - 47, by - 8);
  g.fill();
  if (N > 0.3) {
    el(bx + 38, by - 14, 4, 5, '#ffe08f');
    lamp(bx + 38, by - 14, 46);
  }
}
function balloon(a, b) {
  const x = a + Math.sin(tk * 0.1) * 34,
    y = b - Math.sin(tk * 0.35) * 9;
  el(x, y, 46, 52, '#e6a157');
  el(x, y, 27, 52, '#fff3da');
  el(x, y, 10, 52, C.roof);
  ln(C.wood2, 2, [x - 26, y + 42], [x - 10, y + 76]);
  ln(C.wood2, 2, [x + 26, y + 42], [x + 10, y + 76]);
  rr(x - 12, y + 74, 24, 17, 5, C.wood);
  lamp(x, y + 50, 60);
}
const lantern = (x, y) => {
  sh(x, y, 9, 4);
  ln(C.wood2, 5, [x, y], [x, y - 44]);
  rr(x - 8, y - 58, 16, 17, 5, N > 0.3 ? '#ffe08f' : '#fbeecb');
  ln(C.wood2, 3, [x - 9, y - 59], [x + 9, y - 59]);
  lamp(x, y - 50, 95);
};
const bunt = (x, y, X, Y) => {
  const f = (u) => [x + (X - x) * u, y + (Y - y) * u + Math.sin(u * Math.PI) * 26];
  g.strokeStyle = C.wood2;
  g.lineWidth = 2;
  g.beginPath();
  for (let i = 0; i <= 20; i++) {
    const p = f(i / 20);
    i ? g.lineTo(...p) : g.moveTo(...p);
  }
  g.stroke();
  for (let i = 1; i < 9; i++) {
    const [a, c] = f(i / 9);
    pg([C.roof, '#f6d27a', '#8fbf77', '#6f93a8'][i % 4], [a - 7, c], [a + 7, c], [a, c + 14]);
    if (N > 0.3) lamp(a, c + 5, 26);
  }
};
function way(b, p, now, wear, br) {
  const a = b.side === p.side || !br ? [p.x, p.y + 8] : p.side ? [br[0] - 65, br[1] + 7] : [br[0] + 105, br[1] + 10],
    t = ease(b.r ? 1 : (now - b.b) / (DAY * 2)),
    z = [b.x - 2, b.y + 6],
    m = [(a[0] + z[0]) / 2, (a[1] + z[1]) / 2 + 42],
    n = Math.ceil(20 * t);
  // a path does not go over the hill: up there it stays on the top, down here it stops at the foot of the cliff
  const h = HILL;
  g.save();
  if (h) {
    let E = edges.get(h);
    if (!E) edges.set(h, (E = [-2, 24, 49, 74].map((dy) => scaled(h.P, 1.005, dy, h.x, h.y))));
    const up = within(E[0], b.x, b.y);
    // something on the edge of the hill, half up and half down, has no path: it would run up the side of the cliff
    let W = sides.get(h);
    if (!W) sides.set(h, (W = [-2, 24, 49, 74].map((dy) => scaled(h.P, 1.15, dy, h.x, h.y))));
    const edge = !up && b.y < h.y + 30 && W.some((P) => within(P, b.x, b.y));
    for (const P of up ? E.slice(0, 1) : edge ? W : E) {
      g.beginPath();
      if (!up) g.rect(-400, -400, 2200, 1800);
      P.forEach((q, i) => (i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])));
      g.closePath();
      g.clip('evenodd');
    }
  }
  for (const [w, c, o] of [
    [22, C.sand2, 0.22],
    [17, C.path, 0.75],
  ]) {
    g.strokeStyle = sc(c);
    g.lineWidth = w * wear;
    g.lineCap = 'round';
    g.globalAlpha = o * cl(wear * 1.2);
    g.beginPath();
    for (let i = 0; i <= n; i++) {
      const u = i / 20,
        x = (1 - u) * (1 - u) * z[0] + 2 * u * (1 - u) * m[0] + u * u * a[0],
        y = (1 - u) * (1 - u) * z[1] + 2 * u * (1 - u) * m[1] + u * u * a[1];
      i ? g.lineTo(x, y) : g.moveTo(x, y);
    }
    g.stroke();
  }
  g.restore();
  g.globalAlpha = 1;
}
const pace = (A, Z, o, v, wob) => {
  let u = (tk * v + o) % 2;
  const fw = u < 1;
  u = fw ? u : 2 - u;
  const s = cl((u - 0.15) / 0.7),
    e = ease(s);
  return {
    x: A[0] + (Z[0] - A[0]) * e + (wob ? Math.sin(e * Math.PI) * Math.sin(o * 5) * wob : 0),
    y: A[1] + (Z[1] - A[1]) * e,
    d: Z[0] > A[0] === fw ? 1 : -1,
    w: s > 0 && s < 1,
  };
};
// ---------- small scenes ----------
const bubble = (x, y, k, a = 1) => {
  const o = g.globalAlpha;
  g.globalAlpha = o * a;
  el(x, y, 13, 12, '#fffaf0');
  pg('#fffaf0', [x - 5, y + 8], [x + 5, y + 8], [x - 1, y + 17]);
  if (k === 'heart') {
    g.fillStyle = '#e5736b';
    g.beginPath();
    g.moveTo(x, y + 7);
    g.bezierCurveTo(x - 13, y - 2, x - 5, y - 10, x, y - 3);
    g.bezierCurveTo(x + 5, y - 10, x + 13, y - 2, x, y + 7);
    g.fill();
  } else {
    g.fillStyle = C.ink;
    g.font = '600 17px Fredoka,"Trebuchet MS",sans-serif';
    g.textAlign = 'center';
    g.fillText(k, x, y + 6);
    g.textAlign = 'left';
  }
  g.globalAlpha = o;
};
const body = (q) => {
  const b = q.size > 0.55;
  return { b, s: (11 + q.size * (b ? 46 : 26)) * ALIVE, up: q.hand > 0.42 && q.brain > 0.4 && q.size < 0.5 };
};
const stand = (l, x, y, d, walk, z = 1, flat) => {
  const { b, s, up } = body(l.g);
  sh(x, y, s * 1.05 * z, s * 0.3 * z);
  g.save();
  g.translate(x, y);
  if (flat) g.scale(1, 0.72);
  g.scale(d * z, z);
  up ? folk(g, l.g, s * 1.1, tk * 7 + x, walk) : beast(g, l.g, s, tk * (b ? 2.6 : 7) + l.id, walk);
  g.restore();
  crowd.push({ id: l.id, x: OX + x * Z, y: OY + y * Z, h: s * (up ? 2.3 : 1.7) * Z });
  return s * (up ? 2.5 : 1.9);
};
// a handful of something in the air: dust, leaves, drops
const bits = (x, y, c, n, sp, up, seed = 0) => {
  for (let i = 0; i < n; i++) {
    const u = (tk * 1.3 + hs(i, seed + 5)) % 1,
      a = (hs(i, seed) - 0.5) * 2;
    el(x + a * sp * u, y - Math.sin(u * Math.PI) * up * (0.5 + hs(i, seed + 1)), 2.6 * (1 - u * 0.5), 2.2 * (1 - u * 0.5), c);
  }
};
// what animals do when they get where they were going
function animal({ l, q, s, k, up, bg_, m, x, y, z, kid, sp }, geo, w) {
  const D = m.dice || (() => 0.5),
    water = sp && sp[4], // only on the bank
    tree = w.tree > 0.3,
    can = kid ? ['hop', 'hop', 'graze', 'roll', 'look'] : ['graze', 'graze', 'look', 'shake', 'call'];
  if (!kid) {
    if (N > 0.5) can.push('sleep', 'sleep', 'sleep', 'sleep', 'sleep', 'sleep');
    else can.push('sleep');
    if (bg_) can.push('stomp');
    else can.push('dig', 'dig', 'hop', 'roll');
    if (bg_ && tree) can.push('browse', 'browse', 'browse');
    if (q.diet > 0.5) can.push('sniff', 'sniff', 'sniff');
  }
  const what = m.w ? 'walk' : water ? (kid ? 'look' : 'drink') : can[(D(1) * can.length) | 0],
    soft = m.w ? 0 : Math.min(1, m.s * 1.6, m.left * 1.6); // into it and out of it, gently
  let d = m.d,
    Y = y,
    lie = 1,
    tilt = 0,
    dip = 0,
    X = x;
  if (water && !m.w) d = sp[6];
  const bite = Math.sin(tk * 3 + k) * 0.06;
  if (what === 'graze' || what === 'drink' || what === 'dig' || what === 'sniff') dip = soft * (0.94 + bite);
  else if (what === 'browse') dip = -soft * (1 + bite * 3);
  else if (what === 'look') d = Math.sin(m.s * 0.9) > 0 ? d : -d;
  else if (what === 'sleep') lie = 1 - soft * 0.24;
  else if (what === 'hop') Y -= Math.abs(Math.sin(tk * 5 + k)) * s * 0.7 * soft;
  else if (what === 'shake') X += Math.sin(tk * 30) * 1.6 * (m.s % 4 < 1.1 ? soft : 0);
  else if (what === 'stomp') Y -= Math.max(0, Math.sin(tk * 2.4)) * 5 * soft;
  else if (what === 'roll') tilt = Math.sin(tk * 3.2) * 0.9 * soft;
  sh(x, y, s * 1.05 * z, s * 0.3 * z);
  g.save();
  g.translate(X, Y - (m.w && !bg_ ? Math.abs(Math.sin(tk * 7 + k)) * 3 : 0));
  if (tilt) {
    g.translate(0, -s * 0.6);
    g.rotate(tilt);
    g.translate(0, s * 0.6);
  }
  g.scale(d * z, z * lie);
  up ? folk(g, q, s * 1.1, tk * 7 + k, m.w) : beast(g, q, s, tk * (bg_ ? 3.4 : 9) + k, m.w, { dip });
  g.restore();
  if (z < 0.6 || m.w) return;
  const hx = x + d * s * 1.5,
    top = y - s * (up ? 2.5 : 1.9 + q.neck * (q.size > 0.45 ? 1.4 : 0.3)) - 14;
  if (what === 'graze' && snow < 0.3) bits(hx, y - 2, sc('#86ab62'), 3, 12, 12, k);
  else if (what === 'dig') bits(hx, y - 2, sc('#b08d66'), 6, 24, 26, k);
  else if (what === 'drink')
    for (let i = 0; i < 2; i++) {
      const u = (tk * 0.7 + i / 2) % 1;
      g.globalAlpha = (1 - u) * 0.7 * soft;
      g.strokeStyle = '#eef8f0';
      g.lineWidth = 2;
      g.beginPath();
      g.ellipse(sp[5] - d * 7, y - 1, 3 + u * 12, 1.5 + u * 4, 0, 0, T);
      g.stroke();
      g.globalAlpha = 1;
    }
  else if (what === 'browse') bits(hx + d * s * 0.3, y - s * 2.6, sc('#8fb96a'), 5, 16, -46, k);
  else if (what === 'sleep') bubble(x + 10 + Math.sin(tk) * 4, top + s * 0.4 - ((tk * 5) % 14), 'z', soft);
  else if (what === 'stomp' && Math.sin(tk * 2.4) < -0.6) bits(x, y, sc('#c9b18a'), 6, s * 1.4, 10, k);
}
// What the island's own weather looks like. The simulation says how much it rains in every hour of theirs:
// here it only comes on and goes away gently in between.
const before = new WeakMap();
const rainOn = (geo, w, now) => {
  if (w.rain === undefined || w.snow > 0.3) return { rain: 0, wet: 0, bow: 0, cloud: 0 };
  let o = before.get(geo);
  if (!o || o.n !== w.n) before.set(geo, (o = { n: w.n, from: o && Math.abs(w.n - o.n) < 3 ? o.to : w.rain, to: w.rain }));
  const u = ease(cl((now - Math.floor(now)) * 1.6)),
    rain = o.from + (o.to - o.from) * u;
  return {
    rain,
    wet: cl((w.ground - 0.42) * 2.6),
    cloud: w.cloud || 0,
    // the sun has to come out while the last drops are still falling, and not be high in the sky
    bow: o.from > 0.15 && o.to < 0.12 && (w.cloud || 0) < 0.75 && N < 0.5 ? Math.sin(cl(now - Math.floor(now)) * Math.PI) : 0,
    n: Math.floor(w.born2 || 0),
  };
};
// something that happens every now and then, for as long as it wants: how far it has got, or -1
const spell = (id, every, odds) => {
  const t = tk / every + hs(id, 71),
    n = Math.floor(t),
    a = hs(id, n) * 0.55,
    b = 0.2 + hs(n, id) * (0.95 - a - 0.2),
    u = (t - n - a) / b;
  return hs(id + 7, n) < odds && u > 0 && u < 1 ? { u, n } : null;
};
function puddles(geo, { wet, rain }) {
  const n = 1;
  if (wet <= 0) return;
  for (let i = 0; i < 14; i++) {
    // the lowest places fill up first, and dry last
    const p = geo.SP[(hs(i, n) * geo.SP.length) | 0],
      z = cl(wet * 1.5 - hs(i, 8) * 0.75) * (0.5 + hs(n, i));
    if (!p) return;
    const x = p[0] + 18,
      y = p[1] + 10;
    if (z <= 0.04) continue;
    g.globalAlpha = 0.5;
    el(x, y, 26 * z, 8 * z, '#8fc3c6');
    el(x - 5 * z, y - 2 * z, 11 * z, 2.6 * z, '#d5eeea');
    if (rain > 0) {
      const u = (tk * 1.6 + i * 0.37) % 1;
      g.globalAlpha = (1 - u) * 0.8 * rain;
      g.strokeStyle = '#eef8f0';
      g.lineWidth = 1.6;
      g.beginPath();
      g.ellipse(x, y, 4 + u * 15 * z, 1.5 + u * 5 * z, 0, 0, T);
      g.stroke();
    }
  }
  g.globalAlpha = 1;
}
function shower(geo, { rain, bow }) {
  if (bow > 0 && N < 0.5) {
    g.lineWidth = 9;
    g.lineCap = 'butt';
    ['#e8938a', '#f0b98a', '#f4dd9a', '#a9cf9d', '#93c3d6', '#b9a8d6'].forEach((c, i) => {
      g.globalAlpha = bow * 0.34;
      g.strokeStyle = c;
      g.beginPath();
      g.arc(700, 640, 520 * geo.s - i * 9, Math.PI * 1.08, Math.PI * 1.92);
      g.stroke();
    });
  }
  if (rain > 0.02) {
    g.globalAlpha = 0.02 + rain * 0.12;
    // a small picture of the island ends at its edges: there the shade must have faded out already, or it shows as a box
    const R = THUMB ? 700 : 1000 * geo.s,
      q = g.createRadialGradient(680, 480, 420 * geo.s, 680, 480, R);
    q.addColorStop(0, '#3f5560');
    q.addColorStop(1, '#3f556000');
    g.fillStyle = q;
    g.save();
    g.translate(680, 480);
    g.scale(1, THUMB ? 0.78 : 1);
    g.translate(-680, -480);
    g.fillRect(680 - R, 480 - R, 2 * R, 2 * R);
    g.restore();
    g.globalAlpha = 0.35 + rain * 0.4;
    g.strokeStyle = '#eef8f8';
    g.lineWidth = 2.2;
    g.beginPath();
    for (let i = 0; i < 40 + rain * 260; i++) {
      const u = (tk * (1.5 + hs(i, 3) * 0.5) + hs(i, 4)) % 1,
        x = 40 + hs(i, 1) * 1280,
        y = 60 + hs(i, 2) * 760 + u * 150;
      g.moveTo(x - u * 22, y);
      g.lineTo(x - u * 22 - 3, y + 17);
    }
    g.stroke();
  }
  g.globalAlpha = 1;
}
// flowers that open and close, in ten minutes
function patches(geo, w) {
  if (w.flow < 0.15 || snow > 0.25) return;
  // more of them after the rain
  for (let i = 0; i < 26; i++) {
    const f_ = spell(geo.k * 40 + i, 900, w.flow * (0.25 + (w.ground ?? 0.5) * 0.9));
    if (!f_) continue;
    const { u, n: k } = f_,
      p = geo.SP[(hs(i + k * 7, geo.k + 3) * geo.SP.length) | 0];
    if (!p) return;
    const z = ease(Math.min(1, u * 5, (1 - u) * 7)),
      c = ['#f3b6ae', '#f6d27a', '#fff4dc', '#c9b6dc', '#e58fa2'][(hs(k, i) * 5) | 0];
    for (let q = 0; q < 5; q++) {
      const x = p[0] - 34 + hs(q, i + k) * 46,
        y = p[1] + 14 + hs(i + k, q) * 20,
        f = z * (0.75 + hs(q + i, k) * 0.5);
      ln('#7fa25c', 1.8, [x, y], [x + Math.sin(tk + x) * 1.2, y - 12 * f]);
      for (let a = 0; a < 4; a++)
        el(x + Math.cos(a * 1.57 + 0.4) * 3.4 * f, y - 13 * f + Math.sin(a * 1.57 + 0.4) * 2.8 * f, 2.7 * f, 2.3 * f, c);
      el(x, y - 13 * f, 1.6 * f, 1.5 * f, '#e9a94f');
    }
  }
}
// birds, butterflies, waves, the shadows of clouds: what moves even when nobody does
const streams = new WeakMap();
function waves(geo) {
  // the waves come in
  for (let i = 0; i < 2; i++) {
    const u = (tk * 0.11 + i / 2) % 1;
    g.globalAlpha = Math.sin(u * Math.PI) * 0.75;
    g.strokeStyle = '#eef8f0';
    g.lineWidth = 2 + u * 3;
    g.lineJoin = 'round';
    trace(g, scaled(geo.P, 1.15 - u * 0.09, 26));
    g.stroke();
  }
  g.globalAlpha = 1;
}
function ambience(geo, w) {
  if (geo.riv) {
    let R = streams.get(geo);
    if (!R) streams.set(geo, (R = riverPoints(geo)));
    for (let i = 0; i < 9; i++) {
      const u = (tk * 0.05 + i / 9) % 1,
        a = R[Math.min(R.length - 4, (u * (R.length - 8)) | 0)],
        b = R[Math.min(R.length - 1, ((u * (R.length - 8)) | 0) + 3)],
        o = (hs(i, 4) - 0.5) * 26;
      g.globalAlpha = Math.sin(u * Math.PI) * 0.6;
      ln('#d5eeea', 2.6, [a[0] + o, a[1]], [b[0] + o, b[1]]);
    }
    g.globalAlpha = 1;
  }
}
function above(geo, w, { cloud = 0.3 } = {}) {
  if (w.flow > 0.25 && N < 0.4 && snow < 0.25)
    for (let i = 0; i < 5; i++) {
      const b = bugs[i],
        x = b[0] + Math.sin(tk * 0.5 + i * 2) * 60 + Math.sin(tk * 1.7 + i) * 16,
        y = b[1] + Math.cos(tk * 0.4 + i) * 34 - 16 + Math.sin(tk * 3 + i) * 5,
        f = Math.abs(Math.sin(tk * 11 + i)) * 4.6 + 0.8,
        c = ['#fff4dc', '#f3b6ae', '#f6d27a', '#c9b6dc'][i % 4];
      el(x - f * 0.7, y, f, 4.4, c, 0.4);
      el(x + f * 0.7, y, f, 4.4, c, -0.4);
    }
  // a flock, every now and then
  if (w.tree > 0.35 && N < 0.6) {
    const f_ = spell(geo.k * 3 + 1, 95, 0.75),
      u = f_ ? f_.u : 2,
      n = f_?.n;
    if (f_) {
      const d = hs(n, 1) < 0.5 ? 1 : -1,
        y0 = 180 + hs(n, 2) * 520,
        x0 = 680 + d * (-860 + u * 1720);
      for (let i = 0; i < 4 + ((hs(n, 3) * 4) | 0); i++) {
        const row = Math.ceil(i / 2),
          x = x0 - d * row * 30 + Math.sin(tk * 0.8 + i) * 4,
          y = y0 + (i % 2 ? 1 : -1) * row * 17 + Math.sin(u * 5) * 40,
          f = Math.sin(tk * 9 + i * 0.7) * 6;
        sh(x - 12, y + 92, 9, 3);
        ln('#fffaf0', 4.4, [x - 14, y - f], [x, y], [x + 14, y - f]);
        ln('#5a5560', 1.6, [x - 14, y - f], [x - 9, y - f * 0.6]);
        ln('#5a5560', 1.6, [x + 14, y - f], [x + 9, y - f * 0.6]);
      }
    }
  }
  // shadows of clouds crossing the land; not in a small picture, whose edges would cut them straight
  for (let i = 0; i < (THUMB ? 0 : 2); i++) {
    const x = ((tk * (9 + i * 4) + i * 1100 + geo.k * 300) % 2300) - 450,
      y = 330 + i * 290 + Math.sin(tk * 0.02 + i) * 60;
    g.globalAlpha = (0.03 + cloud * 0.08) * (1 - N);
    g.fillStyle = '#3f5560';
    g.beginPath();
    for (const [a, b, c, e] of [
      [0, 0, 150, 58],
      [-105, 16, 92, 40],
      [112, 12, 100, 44],
    ]) {
      g.moveTo(x + a + c, y + b);
      g.ellipse(x + a, y + b, c, e, 0, 0, T);
    }
    g.fill();
  }
  g.globalAlpha = 1;
}
// Every 26 seconds, the same for everyone: someone is doing something with someone else.
const SLOT = 26;
function scenes(A, w, geo, P, act, SP, shown) {
  const land = w.L.filter((l) => l.g.land > 0.5 && l.pop > 3 && l.id !== P?.lineage),
    sea = w.L.filter((l) => l.g.land < 0.5 && l.pop > 4),
    free = SP.filter(
      ([x, y]) => !act.some((b) => Math.hypot(b.x - x, (b.y - y) * 1.3) < 150) && (!P || Math.hypot(P.x - x, P.y - y) > 170),
    );
  for (let s = 0; s < 5; s++) {
    const t = tk / (s > 1 ? 15 : SLOT) + s * 0.37,
      n = Math.floor(t),
      u = t - n,
      h = (i) => hs(n * 3 + s, geo.k * 17 + i),
      z = out(Math.min(1, u * 9, (1 - u) * 9));
    if (h(0) > 0.82 || z <= 0) continue;
    if (s > 1) {
      if (sea.length) swim(geo, sea[(h(1) * sea.length) | 0], u, h);
      continue;
    }
    // the giants have their own life, and would step on everybody's toes
    const who = land.filter((l) => l.g.size <= 0.55);
    if (!who.length || !free.length) continue;
    const [x, y] = free[(h(2) * free.length) | 0];
    shown.push({ fixed: 1, x, y, r: 46 * ease(Math.min(1, u * 4, (1 - u) * 4)) });
    const pick = (a, i) => a[(h(i) * a.length) | 0],
      hunter = who.find((l) => l.g.diet > 0.5),
      prey = hunter && who.filter((l) => l.g.diet < 0.5 && l.g.size < hunter.g.size + 0.3),
      can = ['nuzzle', 'nuzzle', 'sleep', 'play'];
    if (prey?.length) can.push('chase', 'chase', 'chase');
    if (who.length > 1) can.push('meet', 'meet');
    const k = pick(can, 3),
      a = pick(who, 4),
      b = pick(who.filter((l) => l !== a).concat(who.length < 2 ? [a] : []), 5);
    A(y + 1, () => {
      if (k === 'nuzzle') {
        const d = body(a.g).s * 1.45,
          m = Math.sin(tk * 3) * 2,
          r = stand(a, x - d - m, y, 1, false, z);
        stand(a, x + d + m, y, -1, false, z);
        if (u > 0.25) bubble(x, y - r - 20 - Math.sin(tk * 2) * 3, 'heart', z);
      } else if (k === 'sleep') {
        const r = stand(a, x, y, 1, false, z, true);
        stand(a, x + body(a.g).s * 1.5, y + 8, -1, false, z * 0.86, true);
        bubble(x + 14 + Math.sin(tk) * 4, y - r - 8 - ((tk * 5) % 16), 'z', z);
      } else if (k === 'play') {
        const j = Math.abs(Math.sin(tk * 4)) * 26,
          r = stand(a, x - 20, y - j, 1, true, z);
        stand(a, x + body(a.g).s * 2, y - Math.abs(Math.cos(tk * 4)) * 22, -1, true, z * 0.8);
        if (u > 0.4) bubble(x, y - r - 38, '♪', z);
      } else if (k === 'chase') {
        const p = pick(prey, 6),
          run = cl((u - 0.22) / 0.5),
          e = ease(run),
          D = (h(7) < 0.5 ? 1 : -1) * 190,
          X = x - D / 2 + D * e;
        if (u < 0.72) {
          const r = stand(
            p,
            X + Math.sign(D) * (46 + run * 34),
            y + 6 - (run ? Math.abs(Math.sin(tk * 9)) * 12 : 0),
            run ? Math.sign(D) : -Math.sign(D),
            run > 0,
            z,
          );
          if (u < 0.24) bubble(X + Math.sign(D) * 46, y - r - 14, '!', z);
        }
        const r = stand(hunter, X - Math.sign(D) * 40, y, Math.sign(D), run > 0 && run < 1, z);
        if (u > 0.74) bubble(X - Math.sign(D) * 40, y - r - 14, '?', z);
      } else {
        const gap = 34 + body(a.g).s + body(b.g).s,
          late = u > 0.62,
          off = late ? ease((u - 0.62) / 0.38) * 60 : 0,
          r1 = stand(a, x - gap / 2 - off, y, late ? -1 : 1, late, z),
          r2 = stand(b, x + gap / 2 + off, y + 4, late ? 1 : -1, late, z);
        if (u > 0.15 && u < 0.4) bubble(x - gap / 2, y - r1 - 12, '?', z);
        if (u > 0.36 && u < 0.62) bubble(x + gap / 2, y - r2 - 10, h(8) < 0.5 ? '?' : 'heart', z);
        if (late && u < 0.8) bubble(x - gap / 2 - off, y - r1 - 12, '!', z);
      }
    });
  }
}
// in the sea there is always something going on, even on the first day
function swim(geo, l, u, h) {
  const a0 = h(2) * T,
    s = 9 + l.g.size * 34,
    kind = h(3),
    R = (a, k) => {
      const r = Math.max(geo.s * k * 1.03, rim(geo, a) + (s + 34 + (kind < 0.45 ? Math.max(0, Math.sin(a)) * 74 : 0)) / 345);
      return [680 + Math.cos(a) * 585 * r, 516 + Math.sin(a) * 345 * r];
    },
    put = (x, y, d, r, f = 1, a = 0.95) => {
      g.save();
      g.translate(x, y);
      g.rotate(r);
      g.scale(d, 1);
      g.globalAlpha = a;
      fish(g, l.g, s * f, tk * 5);
      g.restore();
      crowd.push({ id: l.id, x: OX + x * Z, y: OY + y * Z, h: s * Z });
    };
  if (kind < 0.45)
    for (let i = 0; i < 3; i++) {
      const v = cl((u - 0.08 - i * 0.16) / 0.34),
        [x, y] = R(a0 + i * 0.05, 1.22),
        j = Math.sin(v * Math.PI);
      if (v <= 0 || v >= 1) continue;
      g.globalAlpha = 0.6;
      el(x - 50, y, 20 * (1 - v), 6 * (1 - v), C.foam);
      el(x + 50, y, 20 * v, 6 * v, C.foam);
      g.globalAlpha = 1;
      put(x - 50 + v * 100, y - j * 74, 1, (v - 0.5) * 1.9);
    }
  else if (kind < 0.75) {
    const [x, y] = R(a0, 1.26),
      z = Math.min(1, u * 8, (1 - u) * 8);
    // the larger they are, the fewer, and the wider the circle
    const many = Math.max(3, Math.round(8 - s / 7)),
      wide = Math.max(58, (s * 2.9 * many) / T);
    for (let i = 0; i < many; i++) {
      const a = (i / many) * T + tk * 0.5;
      put(x + Math.cos(a) * wide * z, y + Math.sin(a) * wide * 0.46 * z, Math.sin(a) > 0 ? -1 : 1, 0, 0.9, 0.95 * z);
    }
    if (u > 0.3 && u < 0.8) bubble(x, y - 46, '♪', z);
  } else {
    const [x, y] = R(a0, 1.24),
      z = Math.min(1, u * 8, (1 - u) * 8);
    put(x - s * 1.5, y, 1, 0, 1, 0.95 * z);
    put(x + s * 1.5, y, -1, 0, 1, 0.95 * z);
    if (u > 0.25) bubble(x, y - s - 18 - Math.sin(tk * 2) * 3, 'heart', z);
  }
  g.globalAlpha = 1;
}
// ---------- visitors ----------
export function alien(ctx, v, s, ph, walk) {
  g = ctx;
  const c = COL[(v.hue * 10) | 0],
    dk = mx(c, '#4b4a6b', 0.22),
    lt = mx(c, '#ffffff', 0.5),
    b = walk ? Math.abs(Math.sin(ph)) * s * 0.18 : 0,
    eyes = (y, sp, r) => {
      for (let i = 0; i < v.eyes; i++) {
        const x = (i - (v.eyes - 1) / 2) * sp;
        el(x, y, r, r, '#fffaf0');
        el(x + r * 0.25, y, r * 0.5, r * 0.6, C.ink);
      }
    },
    horns = (y) => {
      for (let i = 0; i < v.horns; i++) {
        const x = (i - (v.horns - 1) / 2) * s * 0.6;
        ln(dk, s * 0.1, [x, y], [x * 1.5, y - s * 0.6]);
        el(x * 1.5, y - s * 0.66, s * 0.14, s * 0.14, '#f6d27a');
      }
    };
  if (v.shape === 'human') {
    const w = walk ? Math.sin(ph) * s * 0.25 : 0,
      skin = ['#f1c9a5', '#c98f66', '#8a5a3c'][(v.hue * 3) | 0],
      top = scarves[((s * 7) % 6) | 0];
    ln('#4c6079', s * 0.26, [-s * 0.18, -s * 1.2], [-s * 0.18 + w, 0]);
    ln('#4c6079', s * 0.26, [s * 0.18, -s * 1.2], [s * 0.18 - w, 0]);
    rr(-s * 0.42, -s * 2.4, s * 0.84, s * 1.35, s * 0.28, top);
    ln(top, s * 0.22, [s * 0.34, -s * 2.15], [s * 0.6, -s * 1.7], [s * 0.82, -s * 2.0]);
    rr(s * 0.74, -s * 2.36, s * 0.24, s * 0.4, s * 0.06, '#33323f');
    el(s * 0.86, -s * 2.16, s * 0.2, s * 0.24, 'rgba(220,240,255,.75)');
    el(0, -s * 2.8, s * 0.4, s * 0.44, skin);
    el(-s * 0.04, -s * 3.05, s * 0.43, s * 0.27, '#5a4636');
    el(s * 0.16, -s * 2.78, s * 0.06, s * 0.08, C.ink);
    return s * 3.4;
  }
  if (v.shape === 'tall') {
    ln(dk, s * 0.16, [-s * 0.16, 0], [-s * 0.16, -s * 0.8]);
    ln(dk, s * 0.16, [s * 0.16, 0], [s * 0.16, -s * 0.8]);
    rr(-s * 0.36, -s * 4 - b, s * 0.72, s * 3.4, s * 0.36, c);
    rr(-s * 0.2, -s * 2.2 - b, s * 0.4, s * 1.2, s * 0.2, lt);
    eyes(-s * 3.5 - b, s * 0.3, s * 0.17);
    horns(-s * 3.9 - b);
    return s * 4.6;
  }
  if (v.shape === 'cube') {
    rr(-s * 0.85, -s * 1.8 - b, s * 1.7, s * 1.7, s * 0.2, c);
    rr(s * 0.35, -s * 1.8 - b, s * 0.5, s * 1.7, s * 0.2, dk);
    eyes(-s * 1.25 - b, s * 0.44, s * 0.2);
    ln(C.ink, s * 0.08, [-s * 0.3, -s * 0.62 - b], [s * 0.2, -s * 0.62 - b]);
    horns(-s * 1.75 - b);
    return s * 2.6;
  }
  if (v.shape === 'jelly') {
    const y = -s * 1.2 - Math.sin(ph * 0.5) * s * 0.2;
    for (let i = -2; i <= 2; i++)
      ln(
        lt,
        s * 0.12,
        [i * s * 0.3, y],
        [i * s * 0.34 + Math.sin(ph * 0.6 + i) * s * 0.16, y + s * 0.6],
        [i * s * 0.28, y + s * 1.1],
      );
    g.globalAlpha *= 0.82;
    g.fillStyle = c;
    g.beginPath();
    g.arc(0, y, s * 0.95, Math.PI, 0);
    g.fill();
    g.globalAlpha /= 0.82;
    el(-s * 0.2, y - s * 0.5, s * 0.18, s * 0.14, '#f6d27a');
    eyes(y - s * 0.22, s * 0.38, s * 0.16);
    return s * 2.6;
  }
  const r = v.shape === 'egg' ? Math.sin(ph * 0.5) * 0.16 : 0;
  g.save();
  g.rotate(r);
  el(0, -s * 0.95 - b, s * (v.shape === 'egg' ? 0.8 : 1.05), s * (v.shape === 'egg' ? 1.1 : 0.9) + b * 0.4, c);
  el(0, -s * 0.6 - b, s * 0.6, s * 0.45, lt);
  eyes(-s * 1.25 - b, s * 0.4, s * 0.2);
  horns(-s * 1.8 - b);
  g.restore();
  return s * 2.7;
}
// four ways to cross the dark; `up` is 0 on the ground and 1 in the sky
function vessel(v, x, y, up) {
  const hull = mx('#c9d0d6', COL[(v.hue * 10) | 0], 0.28),
    d = mx(hull, '#3f4459', 0.38),
    l = mx(hull, '#ffffff', 0.5),
    glass = N > 0.3 ? '#ffe9a6' : '#86b7c6',
    hover = up > 0 ? Math.sin(tk * 0.9) * 3 : 0,
    legs = (a) => {
      if (up > 0.15) return;
      for (const [p, q] of a) {
        ln(d, 6, [x + p, y - 18], [x + q, y + 26]);
        el(x + q, y + 27, 10, 4, d);
      }
    };
  g.globalAlpha = 0.18 * (1 - up);
  el(x + 8, y + 30, 120, 24, '#4b4a6b');
  g.globalAlpha = 1 - up * 0.5;
  y += hover - up * 640;
  if (up > 0.02) {
    const o = g.globalAlpha;
    for (let i = 0; i < 3; i++) {
      g.globalAlpha = o * (0.5 - i * 0.14);
      const k = 1 + Math.sin(tk * 21 + i) * 0.12;
      pg(i ? '#f6d27a' : '#fff6da', [x - 24 + i * 5, y + 8], [x + 24 - i * 5, y + 8], [x, y + (64 + i * 30) * k]);
    }
    g.globalAlpha = o;
  }
  if (v.ship === 'long') {
    legs([
      [-74, -90],
      [60, 78],
    ]);
    pg(d, [x - 96, y - 20], [x - 138, y - 62], [x - 104, y - 62], [x - 52, y - 34]);
    el(x, y - 18, 122, 27, hull);
    el(x - 6, y - 27, 98, 13, l);
    el(x + 88, y - 23, 22, 11, glass);
    for (let i = 0; i < 6; i++) el(x - 66 + i * 22, y - 15, 4.5, 4.5, glass);
    ln(d, 3, [x - 112, y - 10], [x + 104, y - 10]);
  } else if (v.ship === 'ring') {
    legs([
      [-60, -74],
      [60, 74],
    ]);
    g.strokeStyle = d;
    g.lineWidth = 24;
    g.beginPath();
    g.ellipse(x, y - 24, 98, 34, 0, 0, T);
    g.stroke();
    g.strokeStyle = hull;
    g.lineWidth = 17;
    g.beginPath();
    g.ellipse(x, y - 28, 98, 34, 0, 0, T);
    g.stroke();
    ln(d, 9, [x - 92, y - 28], [x + 92, y - 28]);
    el(x, y - 32, 36, 31, hull);
    el(x - 4, y - 41, 25, 17, l);
    el(x, y - 33, 13, 9, glass);
  } else if (v.ship === 'pod') {
    legs([
      [-34, -58],
      [0, 4],
      [34, 58],
    ]);
    pg(hull, [x - 52, y - 6], [x + 52, y - 6], [x + 26, y - 92], [x - 26, y - 92]);
    pg(d, [x + 14, y - 6], [x + 52, y - 6], [x + 26, y - 92], [x + 8, y - 92]);
    el(x, y - 92, 26, 12, l);
    el(x - 8, y - 60, 12, 14, glass);
    rr(x - 50, y - 14, 100, 10, 5, d);
    ln(d, 3, [x, y - 102], [x, y - 124]);
    el(x, y - 126, 3.5, 3.5, Math.sin(tk * 3) > 0 ? '#e5736b' : d);
  } else {
    legs([
      [-58, -76],
      [58, 76],
    ]);
    el(x, y - 18, 116, 25, d);
    el(x, y - 25, 112, 22, hull);
    g.fillStyle = glass;
    g.beginPath();
    g.ellipse(x, y - 36, 40, 32, 0, Math.PI, 0);
    g.fill();
    el(x - 12, y - 52, 10, 6, '#ffffff99');
    for (let i = 0; i < 7; i++) el(x - 84 + i * 28, y - 17 + Math.abs(i - 3) * -1.6, 4.5, 3.5, glass);
  }
  const warn = v.war && v.to > 1e8;
  if (up < 0.15 && !warn) pg('#8d949d', [x - 10, y - 6], [x + 14, y - 6], [x + 34, y + 30], [x + 4, y + 30]);
  if (warn && Math.sin(tk * 6) > 0) el(x, y - 70, 8, 8, '#e5736b');
  g.globalAlpha = 1;
  lamp(x, y - 24, 150);
}
// their own station, crossing the sky once every minute and a half
function orbiter(geo) {
  const u = (tk / 90) % 1,
    x = 680 + (u * 2 - 1) * 900 * geo.s,
    y = 120 + Math.sin(u * Math.PI) * -70;
  g.save();
  g.translate(x, y);
  g.rotate(-0.12 + u * 0.24);
  for (const k of [-1, 1]) {
    rr(k * 30 - 17, -9, 34, 18, 3, '#4f6f96');
    ln('#8fb1d0', 1.6, [k * 30 - 17, 0], [k * 30 + 17, 0]);
    ln('#8fb1d0', 1.6, [k * 30, -9], [k * 30, 9]);
  }
  ln('#aeb6bd', 4, [-16, 0], [16, 0]);
  rr(-9, -15, 18, 30, 8, '#eef1f2');
  el(0, -4, 4, 4, N > 0.3 ? '#ffe9a6' : '#86b7c6');
  g.restore();
  lamp(x, y, 60);
}
// where their ship lands and, if they stay, their shelter stands: on firm ground past the sand, never half in the water
const shipAt = (geo) => [680 + (geo.P[60][0] - 680) * 0.84, 500 + (geo.P[60][1] - 500) * 0.84];
function welcomeGuests(A, v, w, geo, P, SP, now) {
  const gone = v.to < now,
    up = gone ? ease((now - v.to) / 8) : 1 - ease((now - v.from) / 8),
    n = v.stay && v.stay <= now ? 2 : v.count,
    home = P ? [P.x, P.y] : SP[(v.hue * SP.length) | 0] || [680, 500];
  // the ship stands on the shore; if some of them stay, only their shelter is left
  const [X, Y] = shipAt(geo);
  if (!v.stay || v.stay > now) A(up > 0.05 ? 2000 : Y + 30, () => vessel(v, X, Y, up));
  else
    A(Y + 20, () => {
      sh(X, Y + 12, 60, 15);
      g.fillStyle = mx('#c9d0d6', COL[(v.hue * 10) | 0], 0.28);
      g.beginPath();
      g.ellipse(X, Y + 12, 52, 50, 0, Math.PI, 0);
      g.fill();
      rr(X - 11, Y - 16, 22, 28, [11, 11, 0, 0], '#4a4768');
      el(X + 26, Y - 12, 7, 7, N > 0.3 ? '#ffe9a6' : '#86b7c6');
      lamp(X, Y - 8, 70);
    });
  if (up > 0.3) return;
  const open = ([x, y]) =>
      !w.B.some((b) => !b.r && b.k !== 'fire' && Math.abs(b.x - x) < 58 && b.y - y > -20 && b.y - y < 74) &&
      !(geo.riv && Math.abs(x - (geo.br?.[0] ?? x + 999) - 46) < 40),
    spot = (r, i) => {
      for (let t = 0; t < 14; t++) {
        const a = r(i + t * 3) * T,
          R = 70 + r(i + t * 3 + 1) * 150,
          p = [home[0] + Math.cos(a) * R, home[1] + 22 + Math.sin(a) * R * 0.62];
        if (open(p)) return p;
      }
      return [home[0] + (i % 5) * 20 - 40, home[1] + 40];
    };
  for (let k = 0; k < n; k++) {
    const r = (i) => hs(v.id * 53 + k, i),
      a = spot(r, 20),
      to = [a[0] + (r(3) - 0.5) * 60, a[1] + (r(4) - 0.5) * 16],
      m = pace(a, to, r(6) * 40, 0.02 + r(7) * 0.012, 0),
      s = ((v.shape === 'human' ? 12 : v.shape === 'tall' ? 11 : 19) + r(8) * 4) * ALIVE;
    A(m.y, () => {
      sh(m.x, m.y, s, s * 0.3);
      g.save();
      g.translate(m.x, m.y);
      g.scale(m.d, 1);
      const h = alien(g, v, s, tk * 6 + k * 2, m.w);
      g.restore();
      crowd.push({ v, one: k, x: OX + m.x * Z, y: OY + m.y * Z, h: h * Z });
      const talk = (tk / 9 + r(9) * 4) % 4;
      // only what says something: a guest who comes in war, or as a friend
      if (talk < 0.5 && (v.war || v.ally)) bubble(m.x, m.y - h - 12, v.war ? '!' : 'heart');
    });
  }
}
// where animals can walk without bumping into a village; giants need more room than the others
const rooms = new Map();
function roomy(geo, w, wide = 0) {
  const up = w.B.filter((b) => !b.r && b.k !== 'crossing' && b.k !== 'dock'),
    key = up.length + ':' + up.reduce((a, b) => a + b.x * 3 + b.y, 0),
    slot = geo.SP.length * 1000 + geo.k + wide * 1e6,
    o = rooms.get(slot);
  if (o?.key === key && o.geo === geo) return o.a;
  let a = geo.SP.filter(
    ([x, y]) =>
      !up.some((b) => {
        const f = b.k === 'fire' ? 26 : 0;
        return Math.abs(b.x - x) < 78 + f + wide && b.y - y < 66 + f && y - b.y < 38 + f + wide * 1.5;
      }),
  );
  if (wide) {
    // one giant, one place: none of them close to another, to the bridge or to the river
    const own = [];
    for (const p of a) {
      if (p[3] < 46 + wide) continue;
      const h = geo.hill;
      if (h && ((p[0] - h.x) / (h.rx + wide + 24)) ** 2 + ((p[1] - h.y - 30) / (h.ry + 84)) ** 2 < 1) continue;
      if (!own.some((o) => Math.abs(o[0] - p[0]) < 170 && Math.abs(o[1] - p[1]) < 84)) own.push(p);
    }
    a = own;
  }
  rooms.set(slot, { key, geo, a });
  return a;
}
// where one can drink: on the bank, with the head over the water. The seventh number is where the water is
const banks = new Map();
function withBanks(geo, spots, off) {
  if (!geo.riv || !spots.length) return spots;
  const key = `${geo.k}:${off}`,
    o = banks.get(key);
  if (o?.spots === spots) return o.a;
  const R = riverPoints(geo),
    a = [...spots];
  for (let i = 8; i < R.length - 14; i += 9) {
    const [x, y] = R[i],
      steep = Math.abs(R[i + 2][1] - R[i - 2][1]) > Math.abs(R[i + 2][0] - R[i - 2][0]) * 1.2;
    if (!steep || (geo.br && Math.abs(y - geo.br[1]) < 70)) continue;
    for (const side of [0, 1]) a.push([Math.round(x + (side ? off : -off)), Math.round(y + 3), side, off, 1, x, side ? -1 : 1]);
  }
  banks.set(key, { spots, a });
  return a;
}
const vicini = new Map(),
  near = (SP) => {
    let v = vicini.get(SP);
    if (!v)
      vicini.set(
        SP,
        (v = SP.map((a, i) =>
          SP.map((b, j) => [j, a[2] === b[2] ? Math.hypot(a[0] - b[0], a[1] - b[1]) : 1e9])
            .filter((q) => q[0] !== i)
            .sort((p, q) => p[1] - q[1])
            .slice(0, 4)
            .map((q) => q[0]),
        )),
      );
    return v;
  };
const bugs = [...Array(38)].map((_, i) => [180 + hs(i, 1) * 1000, 260 + hs(i, 2) * 540, hs(i, 3) * 9]);
// ---------- one frame ----------
export const takeLights = () => lights;
// where the ones with a name are, on the screen: {p, x, y, h}
export const takeSpots = () => spots;
// and everybody else: {id of the species, x, y, h}
export const takeCrowd = () => crowd;
// where each role spends the day
const WORK = {
  'lighthouse keeper': ['lighthouse'],
  miller: ['mill'],
  gardener: ['field', 'orchard'],
  'clock keeper': ['tower'],
  stargazer: ['stars'],
  trader: ['market'],
  scribe: ['stones'],
  inventor: ['invention'],
};
const age = (p, now) => (now - p.born) / DAY;
const scarves = ['#d9775a', '#6f93a8', '#e6a157', '#8fae72', '#b58bc2', '#e58fa2'];
// the look of someone with a name, small at first, with a stick at the end
export const lookOf = (p, now) => {
  const a = age(p, now),
    child = a < 13;
  return {
    child,
    size: child ? 0.58 + (Math.max(0, a) / 13) * 0.34 : 1,
    o: { sc: child && a < 5 ? 0 : scarves[p.look.sc], hat: p.look.hat && !child, flower: p.look.flower, old: a > p.life - 14 },
  };
};
export function beginFrame(night, time) {
  N = night;
  tk = time;
  lights = [];
  spots = [];
  crowd = [];
}
// what there is to do around here: places, and what people do there
const days = new Map();
function todo(geo, w, P, hm, act) {
  const S = P.knows,
    key = [geo.k, P.lineage, P.born, Object.keys(S).length, hm.length, act.length, Math.round(w.tree * 8), w.flow > 0.3].join(),
    o = days.get(geo);
  if (o?.key === key) return o.L;
  const L = [],
    far = (x, y) => Math.hypot(x - P.x, (y - P.y) * 1.2),
    bridge = act.some((b) => b.k === 'crossing'),
    ok = (side) => side === P.side || side === undefined || bridge,
    add = (x, y, side, d, face, times = 1) => {
      for (let i = 0; i < times; i++) L.push({ x, y, side: side ?? P.side, d, face });
    };
  for (const [x, y, f] of [
    [-62, 24, 1],
    [62, 22, -1],
    [-30, 48, 1],
    [34, 50, -1],
  ])
    add(P.x + x, P.y + y, P.side, S.fire ? ['cook', 'warm', 'talk', 'sit'] : ['talk', 'sit', 'stones'], f);
  for (const b of hm) {
    if (!ok(b.side)) continue;
    if (b.k === 'field') add(b.x - 30, b.y + 4, b.side, ['hoe', 'hoe', 'pick'], 1, 2);
    else if (b.k === 'orchard') add(b.x - 44, b.y + 12, b.side, ['pick', 'look'], 1);
    else if (b.k === 'invention') add(b.x - 44, b.y + 10, b.side, ['try', 'look', 'talk'], 1);
    else if (b.k === 'market') add(b.x - 30, b.y + 24, b.side, ['talk', 'talk', 'wave'], 1, 2);
    else add(b.x - 6, b.y + 20, b.side, ['sweep', 'talk', 'wave', 'look', 'sit']);
  }
  const trees =
    w.tree > 0.25
      ? geo.TR.filter(([x, y, , , side]) => side === P.side && far(x, y) < 300 && far(x, y) > 110).sort(
          (a, b) => far(a[0], a[1]) - far(b[0], b[1]),
        )
      : [];
  for (const [x, y, rr_] of trees.slice(0, 6))
    add(x - rr_ * 0.9 - 10, y + 5, P.side, S.tools ? ['chop', 'chop', 'look'] : ['look', 'pick', 'flowers'], 1);
  const free = roomy(geo, w)
    .filter(([x, y, side]) => side === P.side && far(x, y) < 280)
    .sort((a, b) => far(a[0], a[1]) - far(b[0], b[1]));
  for (const [x, y] of free.slice(0, 6))
    add(x, y, P.side, w.flow > 0.3 ? ['flowers', 'stones', 'look', 'sit'] : ['stones', 'stones', 'look', 'sit']);
  // the nearest bit of shore, on this side of the river
  const shore = scaled(geo.P, 0.965, 4)
    .filter(([x, y]) => y > 470 && far(x, y) < 460)
    .sort((a, b) => far(a[0], a[1]) - far(b[0], b[1]));
  if (shore.length)
    add(
      shore[0][0],
      shore[0][1],
      P.side,
      S.tools ? ['rod', 'rod', 'look'] : ['look', 'sit', 'stones'],
      shore[0][0] > 680 ? 1 : -1,
      2,
    );
  days.set(geo, { key, L });
  return L;
}
// Where the hill smokes: on its top, as far as it can be from what stands there, the trees and the stream
const vents = new WeakMap();
function vent(geo, w) {
  const h = geo.hill,
    key = w.B.length;
  let v = vents.get(geo);
  if (v && v.key === key) return v.at;
  if (!h) return [680, 470];
  const top = scaled(h.P, 0.72, -6, h.x, h.y),
    stops = [
      ...Object.values(geo.sl || {}).map(([x, y]) => [x, y, 66]),
      ...w.B.filter((b) => within(top, b.x, b.y)).map((b) => [b.x, b.y, 66]),
      ...geo.TR.filter(([x, y]) => within(top, x, y)).map(([x, y]) => [x, y, 50]),
    ];
  if (geo.top) {
    const t = geo.top;
    for (let i = 0; i <= 10; i++) {
      const u = i / 10,
        o = 1 - u;
      stops.push([o * o * t[0] + 2 * u * o * t[2] + u * u * t[4], o * o * t[1] + 2 * u * o * t[3] + u * u * t[5], 56]);
    }
  }
  let at = [h.x, h.y - 20],
    best = -1e9;
  for (let x = h.x - h.rx; x < h.x + h.rx; x += 8)
    for (let y = h.y - h.ry; y < h.y + h.ry; y += 6) {
      if (!within(top, x, y)) continue;
      let room = 200;
      for (const [a, c, r] of stops) room = Math.min(room, Math.hypot(a - x, (c - y) * 1.7) - r);
      const val = Math.min(room, 60) - Math.abs(y - h.y) * 0.2;
      if (val > best) {
        best = val;
        at = [Math.round(x), Math.round(y)];
      }
    }
  vents.set(geo, { key, at });
  return at;
}
// Solid while it smokes; when it is over it sinks back into the hill, never half transparent over what is behind it
function volcano(X, Y, er) {
  const k = ease(cl(2.5 - er)),
    glow = (0.75 + Math.sin(tk * 2.2) * 0.25) * cl(2 - er);
  g.save();
  g.translate(X, Y);
  g.scale(0.4 + k * 0.6, k);
  g.translate(-X, -Y);
  sh(X, Y + 2, 46, 10);
  pg('#a5887a', [X - 46, Y], [X - 17, Y - 30], [X + 17, Y - 30], [X + 46, Y]);
  pg('#8d7266', [X + 6, Y - 30], [X + 17, Y - 30], [X + 46, Y], [X + 22, Y]);
  el(X, Y, 46, 9, '#a5887a');
  el(X, Y - 30, 17, 5, '#6f5a55');
  g.globalAlpha = glow;
  el(X, Y - 30, 11, 3, '#f4a25f');
  g.restore();
  for (let i = 0; i < 3; i++) {
    const u = (tk * 0.25 + i / 3) % 1;
    g.globalAlpha = glow * (1 - u);
    el(X - 9 + i * 9, Y - 30 * k - 3 - u * 14, 2.4, 2.4, '#f6c46b');
  }
  // the smoke may thin out: smoke is meant to be seen through
  const sm = cl(2.5 - er);
  for (let i = 0; i < 12; i++) {
    const u = (tk * 0.06 + i / 12) % 1;
    g.globalAlpha = sm * Math.sin(u * Math.PI) * 0.55;
    el(X + Math.sin(u * 5 + i) * 7 + u * 26, Y - 30 * k - 12 - u * 130, 7 + u * 20, 6 + u * 17, i % 2 ? '#e7e0dc' : '#d6ccc8');
  }
  g.globalAlpha = 1;
  lamp(X, Y - 30 * k, 90 * glow);
}
// ---------- what happens between islands, seen on the island ----------
// The page says what is going on between this island and the others (DRAMA): a war, a raid, a raid that failed, the first boat
// from somewhere else. They are drawn from what happened, so they are there again when a moment is seen again.
let DRAMA = null;
export const drama = (d) => (DRAMA = d);
// a point on the beach, k of 120 around the island, a little inside the line of the water
const beach = (geo, k, m = 0.95) => {
  const p = geo.P[((Math.round(k) % 120) + 120) % 120];
  return [680 + (p[0] - 680) * m, 500 + (p[1] - 500) * m];
};
const dockAt = (geo) => {
  let b = 0,
    d = 1e9;
  geo.P.forEach((p, k) => {
    const q = Math.hypot(p[0] - geo.dock[0], p[1] - geo.dock[1]);
    if (q < d) ((d = q), (b = k));
  });
  return b;
};
// a small dark boat of strangers: on the water it rocks, pulled up on the sand it leans
function skiff(x, y, d, beached, sail = '#8a4b52') {
  const by = beached ? y : y + Math.sin(tk * 1.3 + x) * 3,
    tilt = beached ? 0.12 * d : 0;
  g.save();
  g.translate(x, by);
  g.rotate(tilt);
  g.scale(d * 0.62, 0.62);
  if (!beached) {
    g.globalAlpha *= 0.4;
    el(0, 14, 56, 10, C.foam);
    g.globalAlpha /= 0.4;
  }
  ln(C.wood2, 5, [0, 0], [0, -74]);
  pg(sail, [4, -72], [40, -18], [4, -14]);
  pg('#5f3b40', [-4, -60], [-26, -18], [-4, -14]);
  g.fillStyle = '#7a5640';
  g.beginPath();
  g.moveTo(-44, -8);
  g.lineTo(48, -8);
  g.quadraticCurveTo(33, 16, 0, 16);
  g.quadraticCurveTo(-31, 16, -44, -8);
  g.fill();
  g.restore();
}
// a fire lit on the beach to be seen from the sea
function beacon(x, y, k = 1, seed = 0) {
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * T;
    el(x + Math.cos(a) * 13, y + Math.sin(a) * 5, 4.5, 3.5, i % 2 ? C.stone : C.stone2);
  }
  const f = (h, w, c, p) => {
    const a = Math.sin(tk * 7 + p + seed) * 3;
    g.fillStyle = c;
    g.beginPath();
    g.moveTo(x - w, y - 1);
    g.quadraticCurveTo(x - w, y - h * 0.5, x + a, y - h - Math.sin(tk * 9 + p + seed) * 3);
    g.quadraticCurveTo(x + w, y - h * 0.5, x + w, y - 1);
    g.fill();
  };
  const o = g.globalAlpha;
  g.globalAlpha = o * k;
  f(30, 9, '#e8835a', 0);
  f(19, 6, '#f6c25f', 2);
  g.globalAlpha = o;
  lamp(x, y - 10, 150 * k);
}
// smoke from something that burned: dark at first, then pale and thin
function smoke(x, y, k, seed) {
  for (let i = 0; i < 14; i++) {
    const u = (tk * 0.07 + i / 14 + seed * 0.13) % 1;
    g.globalAlpha = k * Math.sin(u * Math.PI) * 0.62;
    el(x + Math.sin(u * 4 + i + seed) * 10 + u * 46, y - 14 - u * 210, 13 + u * 34, 11 + u * 28, i % 2 ? '#7d7480' : '#968c93');
  }
  g.globalAlpha = 1;
}
function scenes2(A, geo, w, act, d) {
  const D = dockAt(geo),
    fade = (u, len) => cl(Math.min(u * 8, (len - u) * 2));
  // at war: two fires keep watch on the beach, day and night
  if (d.war && !(d.held >= 0 && d.held < 1.5))
    for (const k of [D - 9, D + 9]) {
      const [x, y] = beach(geo, k);
      A(y, () => beacon(x, y, 0.8, k));
    }
  // the raid failed: every fire on the shore is lit
  if (d.held >= 0 && d.held < 1.5) {
    const f = fade(d.held, 1.5);
    for (let j = -3; j <= 3; j++) {
      const [x, y] = beach(geo, D + j * 6);
      A(y, () => beacon(x, y, f, j));
    }
  }
  // a raid: their boats pulled up on the sand, and smoke from the fields
  if (d.raid >= 0 && d.raid < 1.5) {
    const f = fade(d.raid, 1.5);
    for (const [j, dd] of [
      [-5, 1],
      [-1, -1],
      [4, 1],
    ]) {
      const [x, y] = beach(geo, D + j, 0.985);
      A(y, () => {
        g.globalAlpha = f;
        skiff(x, y, dd, true);
        g.globalAlpha = 1;
      });
    }
    const burnt = act.filter((b) => b.k === 'field' || b.k === 'orchard').slice(0, 3);
    if (!burnt.length) burnt.push(...act.filter((b) => b.k === 'house').slice(0, 2));
    burnt.forEach((b, j) => {
      A(b.y + 40, () => {
        if (d.raid < 0.6) for (const o of [-22, 18]) beacon(b.x + o, b.y + (o > 0 ? 6 : -4), 1.2 - d.raid * 2, j * 3 + o);
        smoke(b.x + 10, b.y - 10, f, j);
      });
    });
  }
  // ruled by another island: their banner stands by the dock, where every boat can see it
  if (d.under) {
    const [x, y] = beach(geo, D - 4, 0.9);
    A(y, () => {
      ln(C.wood2, 4, [x, y], [x, y - 92]);
      const f = Math.sin(tk * 2.4) * 4;
      pg('#9c6a8f', [x, y - 92], [x + 40, y - 86 + f], [x + 34, y - 72 + f], [x + 40, y - 58 + f], [x, y - 62]);
      el(x + 17, y - 76 + f / 2, 5, 5, '#f6d27a');
      shade(x + 4, y, 10, 3);
    });
  }
  // the first boat from somewhere else: pulled up on the beach, footprints going inland, and a small flag
  if (d.landed >= 0 && d.landed < 2.5) {
    const f = fade(d.landed, 2.5),
      k = D + 14,
      [x, y] = beach(geo, k, 0.985),
      [ix, iy] = beach(geo, k, 0.8);
    A(y, () => {
      g.globalAlpha = f;
      skiff(x, y, 1, true, d.sail || '#e6a157');
      for (let j = 1; j < 7; j++) {
        const u = j / 7;
        el(x + (ix - x) * u + (j % 2 ? 5 : -5), y + (iy - y) * u, 3.5, 2, '#c9b18a');
      }
      ln(C.wood2, 3, [ix, iy], [ix, iy - 46]);
      pg(d.sail || '#e6a157', [ix, iy - 46], [ix + 26 + Math.sin(tk * 3) * 3, iy - 38], [ix, iy - 30]);
      g.globalAlpha = 1;
    });
  }
}
// what is out on the water: the boats of a raid that failed, going away
function offshore(geo, d) {
  if (!(d.held >= 0 && d.held < 1.5)) return;
  const H = harbour(geo),
    f = cl((1.5 - d.held) * 2),
    go = 120 + d.held * 260;
  g.globalAlpha = f;
  for (const [a, b] of [
    [0, 0],
    [-70, 40],
    [80, 30],
  ])
    skiff(H.end[0] + H.u[0] * go + a, H.end[1] + H.u[1] * go + b, H.u[0] > 0 ? 1 : -1, false);
  g.globalAlpha = 1;
}
// What a village lives on, carried home: someone walks to the wood, cuts, and comes back with a log on the shoulder; with
// boats, someone brings the fish up from the dock. A village that works is a village that can be read
function haul(A, geo, w, P, act, now) {
  const l = w.L.find((o) => o.id === P.lineage);
  if (!l || P.pop < 6) return;
  const q = l.g,
    s = 20 * ALIVE,
    h = HILL,
    hill = (x, y) => h && [0, 37, 74].some((dy) => within(scaled(h.P, 1.1, dy, h.x, h.y), x, y)),
    home = [P.x, P.y + 30],
    trees = geo.TR.map((t, i) => [t, i]).filter(([[x, y, , , side], i]) => {
      const d = Math.hypot(x - P.x, (y - P.y) * 1.3);
      return (
        side === P.side &&
        d > 170 &&
        d < 560 &&
        (w.tree * 1.04 - hs(i, 77) * 0.97) * 7 > 0.4 &&
        !hill(x, y) &&
        !act.some((b) => Math.abs(b.x - x) < 74 && y - b.y < 62 && b.y - y < 44)
      );
    }),
    jobs = [];
  for (let k = 0; k < Math.min(3, Math.floor(P.pop / 8)) && trees.length; k++) {
    const [[x, y]] = trees[(hs(P.lineage + k, 41) * trees.length) | 0];
    jobs.push({ k, from: [x + 22, y + 8], load: 'log' });
  }
  // the fish only if the dock is on this side of the river: nobody walks on water
  const near = geo.SP.reduce(
    (m, p) => (Math.hypot(p[0] - geo.dock[0], p[1] - geo.dock[1]) < Math.hypot(m[0] - geo.dock[0], m[1] - geo.dock[1]) ? p : m),
    geo.SP[0],
  );
  if (P.knows.boats && act.some((b) => b.k === 'dock' && now >= b.b + b.d) && near && (near[2] === P.side || !geo.br))
    jobs.push({ k: 7, from: geo.dock, load: 'fish' });
  for (const { k, from, load } of jobs) {
    const per = 38 + k * 9,
      u = (tk / per + hs(k, P.lineage)) % 1,
      back = u >= 0.5,
      f = cl(((back ? u - 0.5 : u) * 2 - 0.12) / 0.76),
      [a, b] = back ? [from, home] : [home, from],
      x = a[0] + (b[0] - a[0]) * f,
      y = a[1] + (b[1] - a[1]) * f,
      walking = f > 0 && f < 1,
      d = b[0] > a[0] ? 1 : -1,
      busy = !back && f >= 1; // at the wood: cutting
    A(y, () => {
      sh(x, y, s * 0.75, s * 0.24);
      g.save();
      g.translate(x, y);
      g.scale(d, 1);
      folk(g, q, s, tk * 8 + k, walking, { hat: load === 'fish' });
      g.restore();
      if (busy && load === 'log') bits(x + d * s * 1.2, y - s * 0.6, '#d9b98c', 5, 20, 18, k);
      if (back && load === 'log') {
        ln(C.wood2, 7, [x - s * 0.95, y - s * 2.05], [x + s * 0.95, y - s * 1.8]);
        el(x + s * 0.95, y - s * 1.8, 3.5, 3.5, '#d9b98c');
      }
      if (back && load === 'fish') {
        rr(x - s * 0.55, y - s * 2.5, s * 1.1, s * 0.5, 4, C.wood);
        for (let i = 0; i < 3; i++) el(x - s * 0.3 + i * s * 0.3, y - s * 2.55, 4.5, 2.4, ['#f3b6ae', '#c9b6dc', '#f6d27a'][i]);
      }
    });
  }
}
export function drawIsland(ctx, w, geo, now, ox, oy, z, cast = [], guests = [], station = false) {
  OX = ox;
  OY = oy;
  Z = z;
  snow = w.snow;
  BIOME = geo.b;
  HILL = geo.hill;
  const TR = geo.TR,
    SP = roomy(geo, w),
    WIDE = roomy(geo, w, 52),
    NE = near(SP),
    im = ground(w, geo),
    rad = (a) => {
      const p = geo.P[((Math.round((a / T) * 120) % 120) + 120) % 120];
      return Math.hypot((p[0] - 680) / 585, (p[1] - 500) / 345);
    };
  g = ctx;
  g.globalAlpha = 1;
  waves(geo); // under the island, so that they never cross the land
  g.drawImage(im, -40, -40);
  if (geo.fall) {
    const [x, y0, y1] = geo.fall;
    for (let i = 0; i < 4; i++) {
      const u = (tk * 0.5 + i / 4) % 1;
      g.globalAlpha = 0.7 * (1 - u);
      ln('#f1fbf4', 4, [x - 15 + i * 9, y0 + 2 + u * 66], [x - 16 + i * 9, y0 + 16 + u * 66]);
    }
    g.globalAlpha = 0.8;
    for (let i = 0; i < 5; i++) el(x - 19 + i * 10, y1 + 2 + Math.sin(tk * 4 + i) * 2, 8, 5, '#eef8f0');
    g.globalAlpha = 1;
  }
  ambience(geo, w);
  const sky = rainOn(geo, w, now);
  puddles(geo, sky);
  patches(geo, w);
  const O = [],
    A = (y, f) => O.push([y, f]),
    P = w.peoples.find((p) => p.alive),
    act = w.B.filter((b) => !b.r),
    prog = (b) => cl((now - b.b) / b.d),
    ba = act.find((b) => b.k === 'crossing' && prog(b) >= 1);
  // the sea: a few of each kind around the island, and not a crowd in all
  let shoal = 18;
  for (const l of w.L) {
    const q = l.g;
    if (q.land >= 0.5) continue;
    const who = cast.find((p) => p.kind === 'wild' && p.line === l.id),
      n = Math.max(who ? 1 : 0, Math.min(q.size > 0.5 ? 3 : 6, Math.round(l.pop), shoal));
    shoal -= n;
    const s = 9 + q.size * 34;
    for (let k = 0; k < n; k++) {
      const h = hs(l.id, k),
        dir = hs(l.id, k + 50) < 0.5 ? 1 : -1,
        a = h * T + tk * (0.016 + hs(l.id, k + 9) * 0.02) * dir + Math.sin(tk * 0.35 + k) * 0.05,
        shore = q.land > 0.2 ? 1.03 : 1.15 + hs(l.id, k + 20) * 0.16,
        r = Math.max(rad(a) * shore, rim(geo, a) + (s * 0.9) / 345),
        x = 680 + Math.cos(a) * 585 * r,
        y = 516 + Math.sin(a) * 345 * r,
        vx = -Math.sin(a) * dir,
        z = Math.min(1, n - k);
      g.save();
      g.translate(x, y + Math.sin(tk * 1.3 + k) * 2);
      g.globalAlpha = 0.4;
      el(0, s * 0.45 * z, s * 1.25 * z, s * 0.32 * z, C.foam);
      g.globalAlpha = 0.94;
      g.scale((vx > 0 ? 1 : -1) * z, z);
      fish(g, q, s, tk * 4 + k * 2);
      g.restore();
      const at = { x: OX + x * Z, y: OY + y * Z, h: s * 0.9 * Z };
      who && !k ? spots.push({ p: who, ...at }) : crowd.push({ id: l.id, one: k, ...at });
    }
  }
  for (const b of w.B)
    if (b.side != null && (b.side === undefined || 1)) {
      const p = w.peoples.find((p) => p.lineage === b.p);
      if (p && (b.side === p.side || ba || b.r)) {
        const ag = (now - b.b) / DAY;
        way(b, p, now, b.r ? cl(0.8 - (now - b.r) / DAY / 30) : 0.5 + 0.5 * cl(ag / 12), geo.br);
      }
    }
  if (P && P.knows.fire) {
    // the trodden ground around the fire is flat: it does not climb the side of the hill
    const a = 54 + Math.min(40, w.B.length * 3),
      c = 30 + Math.min(20, w.B.length * 1.5);
    g.globalAlpha = 0.9;
    level(P.x, P.y + 6, a, c, () => el(P.x, P.y + 6, a, c, sc(C.path)));
    g.globalAlpha = 1;
    if (ba) {
      const q = { x: geo.br[0] + (P.side ? 105 : -65), y: geo.br[1] - (P.side ? 0 : 3), side: P.side, b: ba.b + ba.d, r: 0 };
      way(q, P, now, 1, geo.br);
    }
  }
  const dk = act.find((b) => b.k === 'dock');
  if (N > 0.02 && P && P.knows.fire) lamp(P.x, P.y, 120, 0.5);
  for (const b of w.B)
    if (b.k === 'field' && !b.r) level(b.x, b.y, 50, 34, () => mini(b.x, b.y, 0.84, () => B.field(b, (now - b.b) / b.d)));
  if (act.some((b) => b.k === 'crossing')) drawBridge(prog(act.find((b) => b.k === 'crossing')), ...geo.br);
  if (dk) dock(prog(dk), geo);
  TR.forEach(([x, y, r, v], i) => {
    const th = hs(i, 77);
    const t = (w.tree * 1.04 - th * 0.97) * 7,
      f = (w.fern * 1.05 - hs(i, 5)) * 5;
    if (
      act.some((b) => Math.abs(b.x - x) < 74 && y - b.y < 62 && b.y - y < 44) ||
      (guests.length > 0 && Math.abs(shipAt(geo)[0] - x) < 130 && Math.abs(shipAt(geo)[1] - y) < 74) ||
      (P && Math.hypot(P.x - x, (P.y - y) * 1.4) < 105)
    )
      return;
    if (t > 0) A(y, () => tree(x, y, r * 0.92, v === 3 && w.flow < 0.4 ? 0 : v === 4 ? 1 : v, t));
    else if (f > 0) A(y, () => fern(x, y, 14 + r * 0.3, f));
  });
  SP.forEach(([x, y], i) => {
    const f = (w.fern - 0.25 - hs(i, 8) * 0.6) * 4;
    if (f > 0 && !act.some((b) => Math.hypot(b.x - x, b.y - y) < 75)) A(y - 18, () => fern(x + 24, y - 18, 13, f));
  });
  for (const b of w.B) {
    if ((b.k === 'field' && !b.r) || b.k === 'crossing' || b.k === 'dock') continue;
    if (b.r) {
      if (b.k !== 'fire') A(b.y, () => behind(b.x, b.y, () => mini(b.x, b.y, BUILT, () => ruin(b, (now - b.r) / DAY))));
      continue;
    }
    const t = prog(b);
    if (b.k === 'house')
      A(b.y, () =>
        behind(b.x, b.y, () =>
          mini(b.x, b.y, BUILT, () =>
            house(
              b,
              t,
              b.up ? ease((now - b.ub) / (DAY * 1.5)) : 0,
              w.peoples.find((p) => p.lineage === b.p)?.knows.masonry,
              (now - b.b) / DAY,
            ),
          ),
        ),
      );
    else A(b.y, () => behind(b.x, b.y, () => mini(b.x, b.y, b.k === 'fire' ? 0.9 : BUILT, () => B[b.k](b, t))));
  }
  if (P && P.knows.lanterns) {
    act
      .filter((b) => b.k === 'house')
      .slice(0, 12)
      .forEach((b, i) => {
        if (i % 2 === 0) A(b.y + 11, () => mini(b.x - 42, b.y + 11, BUILT, () => lantern(b.x - 42, b.y + 11)));
      });
    if (ba) {
      const [X, Y] = geo.br;
      A(Y + 23, () => lantern(X - 28, Y + 23));
      A(Y + 27, () => lantern(X + 120, Y + 27));
    }
  }
  const party = P && P.festival && now - P.festival < DAY;
  if (party)
    A(P.y + 60, () => {
      bunt(P.x - 105, P.y - 62, P.x, P.y - 92);
      bunt(P.x, P.y - 92, P.x + 105, P.y - 62);
    });
  // animals on land
  // as many as there really are, as long as there is room: giants need a lot of it, and keep away from villages
  // a few of each kind, and not too many in all: a crowd of animals everywhere reads as noise, a small herd as a herd
  let giants = 0,
    herd = P ? 11 : 16;
  const most = WIDE.length ? (P ? 1 : 6) : 0,
    first = (l) => (cast.some((p) => p.kind === 'wild' && p.line === l.id) ? 0 : 1),
    shown = [];
  if (SP.length > 1)
    for (const l of [...w.L].sort((a, b) => first(a) - first(b))) {
      const q = l.g;
      if (q.land < 0.5 || (P && P.lineage === l.id) || (q.size > 0.55 && giants >= most)) continue;
      const who = cast.find((p) => p.kind === 'wild' && p.line === l.id),
        bg_ = q.size > 0.55,
        room = Math.min(bg_ ? most - giants : P ? Math.max(2, Math.round(5 - act.length * 0.15)) : 6, herd),
        n = Math.max(who ? 1 : 0, Math.min(room, Math.round(l.pop))),
        kids = n < 3 || q.hand > 0.42 ? 0 : Math.round(n * 0.3), // some of them are still small
        last = n < Math.round(l.pop) ? 1 : cl((l.pop - n + 0.5) * 5 + 0.2), // the newest one is still growing
        s = (11 + q.size * (bg_ ? 46 : 26)) * ALIVE,
        up = q.hand > 0.42 && q.brain > 0.4 && q.size < 0.5,
        map = bg_ ? paths(geo, withBanks(geo, WIDE, 30 + Math.round(s / 5) * 4.5), 360) : paths(geo, withBanks(geo, SP, 36), 190),
        speed = bg_ ? 30 : 34 + (1 - q.size) * 26,
        every = bg_ ? 30 : 21 + hs(l.id, 3) * 6;
      const see = (k, t) => wander(map, l.id, k, t, every, speed, bg_ ? 420 : 330),
        grown = n - kids;
      if (bg_) giants += n;
      herd -= n;
      for (let k = 0; k < n; k++) {
        const z = k === n - 1 ? Math.max(who && !k ? 1 : 0.3, out(last)) : 1;
        if (k < grown) {
          const m = see(k, tk);
          shown.push({
            l,
            q,
            s,
            k,
            up,
            bg_,
            m,
            x: m.x,
            y: m.y,
            r: s * (bg_ ? 1.75 : 1.2),
            z,
            who: !k && who,
            sp: map.spots[m.spot],
          });
        } else {
          // a little one follows a big one, and does the same a moment later
          const a = (k - grown) % grown,
            c = see(a, tk - (bg_ ? 1.7 : 1.1) * (1 + Math.floor((k - grown) / grown))),
            side = (k - grown) % 2 ? 1 : -1;
          shown.push({
            l,
            q,
            s: s * 0.52,
            k,
            up,
            bg_,
            m: c,
            x: c.x + side * s * 1.35,
            y: c.y + 5,
            r: s * 0.5,
            z,
            kid: 1,
            sp: map.spots[c.spot],
          });
        }
      }
    }
  scenes(A, w, geo, P, act, geo.SP, shown);
  for (const a of apart(shown)) {
    if (a.fixed) continue;
    const { l, q, s, k, up, m, x, y, z, who } = a,
      at = { x: OX + x * Z, y: OY + y * Z, h: s * (up ? 2.3 : 1.7) * Z };
    who ? spots.push({ p: who, ...at }) : crowd.push({ id: l.id, one: k, ...at });
    A(y, () => animal(a, geo, w));
  }
  // the people
  if (P) {
    const l = w.L.find((o) => o.id === P.lineage);
    if (l) {
      const q = l.g,
        hm = act.filter((b) => b.side != null && prog(b) >= 1),
        wk = act.filter((b) => b.k !== 'fire' && prog(b) < 1 && b.x < 1100),
        named = cast.filter((p) => p.kind === 'folk' && p.line === P.lineage),
        n = Math.max(named.length, Math.min(16, 2 + P.pop * 0.35) * (1 - N * 0.45 * (party ? 0 : 1))),
        sp = [
          [P.x - 60, P.y + 26, P.side],
          [P.x + 62, P.y + 22, P.side],
          [P.x, P.y + 58, P.side],
          ...hm.map((b) => [b.x - 6, b.y + 17, b.side]),
        ],
        SC = [0, '#d9775a', '#6f93a8', '#e6a157', '#8fae72'],
        S = P.knows,
        day = todo(geo, w, P, hm, act),
        crowdOf = [];
      for (let k = 0; k < n; k++) {
        const who = named[k],
          look = who && lookOf(who, now),
          r = (i) => hs(who ? who.id * 97 + 13 : P.lineage * 31 + k, i),
          child = who ? look.child : k % 6 === 4,
          s = (who ? 21 * look.size : (child ? 13 : 20) * (0.94 + r(1) * 0.14)) * ALIVE,
          work = who && WORK[who.role] && hm.find((b) => WORK[who.role].includes(b.k));
        let m,
          j = '',
          what = '',
          dance = 0;
        if (wk.length && k > 0 && k < 4 && !child) {
          const b = wk[0];
          m = { x: b.x + [-52, 54, -16][k - 1], y: b.y + [8, 12, 24][k - 1], d: k === 2 ? -1 : 1, w: 0 };
          j = k < 3 ? 'hammer' : 'logs';
        } else if ((party && k % 4 < 3) || (N > 0.5 && S.fire && k % 7 !== 5)) {
          const a = k * 2.4 + (party ? tk * 0.12 : 0),
            R = 56 + (k % 3) * 17;
          m = { x: P.x + Math.cos(a) * R, y: P.y + 12 + Math.sin(a) * R * 0.5, d: Math.cos(a) > 0 ? -1 : 1, w: 0 };
          dance = party;
          if (!party) what = ['warm', 'talk', 'warm', 'sit', 'cook'][k % 5];
        } else {
          // from one thing to do to the next
          const mine = (n) => {
              if (work && hs(n, k + 70) < 0.4)
                return { x: work.x + 34, y: work.y + 18, side: work.side ?? P.side, d: ['try', 'sweep', 'look'] };
              return day[(hs(k * 53 + (who ? who.id : 0), n) * day.length) | 0];
            },
            put = (o, n) => [o.x + (r(n % 97) - 0.5) * 20, o.y + (r((n % 89) + 100) - 0.5) * 12];
          m = slot(
            tk + r(3) * 60,
            child ? 13 : 18 + r(6) * 6,
            child ? 66 : 46,
            (n) => [mine(n - 1), n - 1],
            (n) => [mine(n), n],
            ([a, p], [b, q]) => {
              if (a.side === b.side || !ba) return [put(a, p), put(b, q)];
              const [X, Y] = geo.br,
                L = [X - 58, Y + 8],
                M = [X + 46, Y - 14],
                R = [X + 104, Y + 10];
              return a.side ? [put(a, p), R, M, L, put(b, q)] : [put(a, p), L, M, R, put(b, q)];
            },
          );
          const here = mine(m.n),
            was = mine(m.n - 1),
            doing = (o, n) =>
              (child ? ['hop', 'hop', 'flowers', 'look', 'talk'] : o.d)[(hs(n * 3 + 1, k) * (child ? 5 : o.d.length)) | 0];
          what = m.w ? '' : doing(here, m.n);
          if (m.w && !child) j = { chop: 'logs', hoe: 'basket', pick: 'basket', flowers: 'flowers' }[doing(was, m.n - 1)] || '';
          if (!m.w) {
            if (here.face) m.d = here.face;
            else if (what === 'look') m.d = Math.sin(m.s * 0.8) > 0 ? 1 : -1;
            j =
              {
                chop: 'hammer',
                hoe: 'hoe',
                sweep: 'hoe',
                rod: 'rod',
                stones: 'stones',
                cook: 'stir',
                flowers: 'flowers',
                wave: 'wave',
                try: 'stones',
              }[what] || '';
          }
        }
        if (j === '' && S.lanterns && k % 8 === 7) j = 'lantern';
        if (!j && sky.rain > 0.05 + r(23) * 0.95) j = 'leaf'; // everyone has their own idea of how much is too much
        crowdOf.push({ who, look, r, child, s, m, j, what, dance, k, x: m.x, y: m.y, r_: r, z: 1 });
      }
      for (const a of crowdOf) a.r = a.s * 0.8;
      for (const { who, look, child, s, m, j, what, dance, k, x, y, r_: r } of apart(crowdOf)) {
        m.x = x;
        m.y = y;
        const z = out(Math.min(1, n - k)),
          hop = dance
            ? Math.abs(Math.sin(tk * 4 + k)) * 9
            : m.w
              ? Math.abs(Math.sin(tk * 8 + k)) * 3
              : what === 'hop'
                ? Math.abs(Math.sin(tk * 5 + k)) * 12
                : 0,
          low = what === 'sit' || what === 'cook' || what === 'stones' || what === 'try' ? 0.86 : 1;
        const at = { x: OX + m.x * Z, y: OY + (m.y - hop) * Z, h: s * 2.4 * Z };
        who ? spots.push({ p: who, ...at }) : crowd.push({ id: P.lineage, one: k, ...at });
        A(m.y, () => {
          sh(m.x, m.y, s * 0.75 * z, s * 0.24 * z);
          g.save();
          g.translate(m.x, m.y - hop);
          g.scale(m.d * z, z * low);
          folk(g, q, s, tk * 8 + k, m.w, {
            j,
            sc: P.knows.tent && !child ? SC[(r(12) * 5) | 0] : 0,
            hat: P.knows.field && k % 5 === 1,
            ...look?.o,
          });
          g.restore();
          if (j === 'lantern') lamp(m.x + m.d * s * 0.82, m.y - s * 2.2, 64);
          const up_ = m.y - s * 2.5 - 14,
            X = m.x + m.d * s * 1.2,
            say = (m.s ?? tk) % 6;
          if (what === 'chop') bits(X, m.y - s * 0.6, '#d9b98c', 5, 20, 18, k);
          else if (what === 'hoe') bits(X, m.y, sc('#b08d66'), 4, 16, 14, k);
          // the village speaks with its hands, not with signs over every head: the signs belong to the scenes that tell something
          else if ((what === 'try' || what === 'stones') && say > 4.4 && r(22) < 0.25) bubble(m.x, up_, '!');
        });
      }
    }
  }
  if (P && N < 0.5) haul(A, geo, w, P, act, now);
  if (station) A(2100, () => orbiter(geo));
  for (const v of guests) welcomeGuests(A, v, w, geo, P, SP, now);
  const er = (now - w.eru) / DAY;
  if (er >= 0 && er < 2.5) {
    // a small cone of rock in a free place on the top, in front of what is behind it and behind what is in front
    const [X, Y] = vent(geo, w);
    A(Y, () => volcano(X, Y, er));
  }
  if (DRAMA) scenes2(A, geo, w, act, DRAMA);
  O.sort((a, b) => a[0] - b[0]);
  for (const o of O) o[1]();
  if (DRAMA) offshore(geo, DRAMA);
  shower(geo, sky);
  if (sky.rain < 0.5) above(geo, w, sky);
  if (P && P.knows.boats && dk && prog(dk) >= 1) {
    const H = harbour(geo),
      // a boat needs its own water: not on the jetty, not on another boat, not where the visitors stop
      taken = [H.boat, H.ship, geo.dock, H.end],
      room = (x, y) => taken.every(([a, b]) => Math.abs(a - x) > 130 || Math.abs(b - y) > 110);
    boat(...H.boat, C.roof);
    for (const [k, c, ...at] of [
      [26, '#e6a157', [680 - 560 * geo.s, 500 + 350 * geo.s], [680 + 560 * geo.s, 500 + 330 * geo.s]],
      [44, '#6f93a8', [680 + 610 * geo.s, 500 - 250 * geo.s], [680 - 620 * geo.s, 500 - 220 * geo.s]],
    ]) {
      const p = P.pop > k && at.find(([x, y]) => room(x, y));
      if (!p) continue;
      boat(...p, c);
      taken.push(p);
    }
  }
  if (P && P.knows.flight) balloon(680 + 450 * geo.s, 500 - 330 * geo.s);
  if (snow > 0.12) {
    g.fillStyle = '#fff';
    for (let i = 0; i < 70; i++) {
      const x = 60 + ((hs(i, 1) * 1240 + Math.sin(tk * 0.5 + i) * 30 + tk * 9) % 1240),
        y = 40 + ((hs(i, 2) * 900 + tk * (34 + hs(i, 3) * 30)) % 900);
      g.globalAlpha = 0.85 * cl(snow * 1.6) * Math.min(1, (y - 40) / 90, (940 - y) / 90);
      if (g.globalAlpha <= 0) continue;
      g.beginPath();
      g.arc(x, y, 2 + hs(i, 4) * 2.6, 0, T);
      g.fill();
    }
    g.globalAlpha = 1;
  }
  if (w.flow > 0.2 && N > 0.3)
    for (const [x, y, o] of bugs) {
      g.globalAlpha = Math.max(0, Math.sin(tk * 1.1 + o * 3)) * N;
      el(
        680 + (x - 680) * geo.s + Math.sin(tk * 0.4 + o) * 34,
        500 + (y - 500) * geo.s * 0.9 + Math.cos(tk * 0.5 + o * 2) * 20,
        3.4,
        3.4,
        '#ffe9a0',
      );
      lamp(
        680 + (x - 680) * geo.s + Math.sin(tk * 0.4 + o) * 34,
        500 + (y - 500) * geo.s * 0.9 + Math.cos(tk * 0.5 + o * 2) * 20,
        16,
        0.8 * g.globalAlpha,
      );
    }
  g.globalAlpha = 1;
}
// a boat of a war, on the open sea: dark sails, so that it is told apart from a boat that trades
export function raider(ctx, d) {
  g = ctx;
  OX = 0;
  OY = 0;
  Z = 1;
  g.save();
  g.scale(1.55, 1.55);
  skiff(0, 0, d, false);
  g.restore();
}
export function ship(ctx, x, y, c, d) {
  g = ctx;
  OX = 0;
  OY = 0;
  Z = 1;
  g.save();
  g.translate(x, y);
  g.scale(d, 1);
  const t = tk;
  tk = 0;
  boat(-Math.sin(x * 0) * 26, 0, c);
  tk = t;
  g.restore();
}
export function inventionPortrait(v) {
  const c = document.createElement('canvas');
  c.width = 220;
  c.height = 190;
  const o = g;
  g = c.getContext('2d');
  const a = N,
    b = tk;
  N = 0;
  tk = 2;
  OX = OY = 0;
  Z = 1;
  if (v.sk) {
    // measured first, then drawn as large as it fits
    g.save();
    g.translate(-999, -999);
    const h = made(v.sk, 0, 0, 100);
    g.restore();
    g.translate(110, 172);
    el(0, 0, 70, 12, 'rgba(75,74,107,.12)');
    made(v.sk, 0, 0, Math.min(112, 15000 / h));
  } else {
    g.translate(110, 178);
    g.scale(1.15, 1.15);
    invention({ x: 0, y: 0, v }, 1);
  }
  g = o;
  N = a;
  tk = b;
  return c;
}
