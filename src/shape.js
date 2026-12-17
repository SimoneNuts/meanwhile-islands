// The shape of every island grows from its number. Home-made sine, so that every browser lands on the same integers.
import { H, TR, SP } from './home.js';
const T = 6.283185307179586;
export const dsin = (x) => {
    x -= Math.floor(x / T + 0.5) * T;
    if (x > T / 4) x = T / 2 - x;
    else if (x < -T / 4) x = -T / 2 - x;
    const q = x * x;
    return x * (1 - (q / 6) * (1 - (q / 20) * (1 - (q / 42) * (1 - (q / 72) * (1 - q / 110)))));
  },
  dcos = (x) => dsin(x + T / 4);
export const rnd = (s) => () => {
  s = (s + 0x6d2b79f5) | 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
export const BIOMES = {
  meadow: { T: 0, al: 1 },
  snowfield: { T: -0.42, al: 0.7 },
  desert: { T: 0.3, al: 0.34 },
  jungle: { T: 0.2, al: 1.12 },
  autumn: { T: -0.08, al: 0.95 },
};
const bz = (b, u) => {
  const v = 1 - u,
    f = (i) => v * v * v * b[i] + 3 * u * v * v * b[i + 2] + 3 * u * u * v * b[i + 4] + u * u * u * b[i + 6];
  return [f(0), f(1)];
};
const inside = (P, x, y, m) => {
  x = (x - 680) / m + 680;
  y = (y - 500) / m + 500;
  let c = false;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
    const a = P[i],
      b = P[j];
    if (a[1] > y !== b[1] > y && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]) c = !c;
  }
  return c;
};
export const base = (f) => {
  const P = [];
  for (let i = 0; i < 120; i++) {
    const a = (i / 120) * T,
      r = f(a);
    P.push([Math.round(680 + dcos(a) * 585 * r), Math.round(500 + dsin(a) * 345 * r)]);
  }
  return P;
};
const hillShape = (x, y, rx, ry, p) => {
  const P = [];
  for (let i = 0; i < 72; i++) {
    const a = (i / 72) * T,
      r = 1 + dsin(a * 2 + p) * 0.06 + dsin(a * 5) * 0.03;
    P.push([Math.round(x + dcos(a) * rx * r), Math.round(y + dsin(a) * ry * r)]);
  }
  return { x, y, rx, ry, P };
};
export function house() {
  const bay = (a) => {
    const q = (a - 0.62) / 0.3,
      v = q * q;
    return v > 9 ? 0 : 0.2 / (1 + v + (v * v) / 2 + (v * v * v) / 6 + (v * v * v * v) / 24);
  };
  return {
    k: 0,
    s: 1,
    b: 'meadow',
    P: base((a) => 1 + dsin(a * 3 + 1) * 0.045 + dsin(a * 5 + 0.4) * 0.03 + dsin(a * 9) * 0.012 - bay(a)),
    hill: hillShape(905, 285, 255, 112, 2),
    riv: [
      [805, 462, 805, 490, 868, 520, 820, 580],
      [820, 580, 770, 650, 690, 650, 655, 862],
    ],
    top: [905, 262, 812, 280, 805, 372],
    fall: [805, 382, 460],
    br: [800, 505],
    dock: [1120, 640],
    H,
    TR,
    SP,
    sl: { mill: [905, 292], lighthouse: [1030, 262], stars: [962, 262], rocket: [835, 250] },
  };
}
export function island(k, seed) {
  if (k === 0) return house();
  const r = rnd((Math.imul(seed, 7919) + k * 104729) | 0),
    s = 0.6 + r() * 0.42,
    p = [r() * 6, r() * 6, r() * 6, r() * 6],
    q = [0.05 + r() * 0.07, 0.02 + r() * 0.05, 0.02 + r() * 0.1],
    P = base(
      (a) =>
        s * (1 + dsin(a * 3 + p[0]) * q[0] + dsin(a * 5 + p[1]) * q[1] + dsin(a * 2 + p[2]) * q[2] + dsin(a * 8 + p[3]) * 0.014),
    ),
    b = ['snowfield', 'desert', 'jungle', 'autumn', 'meadow'][(k - 1 + (seed % 5)) % 5],
    hl = r() < 0.8,
    hx = (680 + (r() * 2 - 1) * 250 * s) | 0,
    hill = hl ? hillShape(hx, (500 - (150 + r() * 50) * s) | 0, (170 + r() * 80) * s, (78 + r() * 36) * s, r() * 6) : null;
  let riv = null,
    top = null,
    fall = null,
    br = null;
  if (hill && r() < 0.7 && b !== 'desert') {
    const x = Math.round(hill.x + (r() - 0.5) * hill.rx),
      y = Math.round(hill.y + hill.ry * 0.96 + 72),
      w = (r() - 0.5) * 190 * s,
      ey = Math.round(500 + 345 * s * 1.04),
      my = ((y + ey) / 2) | 0,
      ex = Math.round(680 + (r() - 0.5) * 260 * s);
    riv = [
      [x, y, x - 40, y + 60, x + w, my - 40, (x + w * 0.6) | 0, my],
      [(x + w * 0.6) | 0, my, x + w * 0.2, my + 50, ex + 30, ey - 70, ex, ey],
    ].map((a) => a.map(Math.round));
    top = [Math.round(hill.x + hill.rx * 0.1), Math.round(hill.y - 10), x, Math.round(hill.y), x + 3, y - 74];
    fall = [x + 3, y - 76, y + 4];
  }
  const rv = [];
  if (riv) for (const c of riv) for (let i = 0; i <= 24; i++) rv.push(bz(c, i / 24));
  const dR = (x, y) => {
      let d = 1e9;
      for (const a of rv) {
        const q = (a[0] - x) * (a[0] - x) + (a[1] - y) * (a[1] - y);
        if (q < d) d = q;
      }
      return Math.sqrt(d);
    },
    side = (x, y) => {
      if (!riv) return 0;
      let b = 0,
        d = 1e9;
      for (const a of rv) {
        const q = Math.abs(a[1] - y);
        if (q < d) {
          d = q;
          b = a[0];
        }
      }
      return x < b ? 0 : 1;
    },
    hh = (x, y, m) =>
      hill
        ? ((x - hill.x) / (hill.rx * m)) * ((x - hill.x) / (hill.rx * m)) +
            ((y - hill.y - 30) / ((hill.ry + 42) * m)) * ((y - hill.y - 30) / ((hill.ry + 42) * m)) <
          1
        : false;
  if (riv) {
    const a = rv[26];
    br = [Math.round(a[0] - 46), Math.round(a[1])];
  }
  const G = { k, s, b, P, hill, riv, top, fall, br, H: [], TR: [], SP: [] },
    far = (L, x, y, d, ky) => L.every((h) => (h[0] - x) * (h[0] - x) + (h[1] - y) * (h[1] - y) * ky * ky > d * d);
  for (let i = 0; i < 6000 && G.H.length < 40 * s; i++) {
    const x = (80 + r() * 1200) | 0,
      y = (160 + r() * 690) | 0;
    if (!inside(P, x, y, 0.78) || dR(x, y) < 74 || hh(x, y, 1.12) || (br && Math.abs(y - br[1]) < 40 && dR(x, y) < 120)) continue;
    if (far(G.H, x, y, 92, 1.35)) G.H.push([x, y, side(x, y), Math.min(999, Math.round(dR(x, y)))]);
  }
  for (let i = 0; i < 9000 && G.TR.length < 88 * s * s; i++) {
    const x = (70 + r() * 1220) | 0,
      y = (130 + r() * 740) | 0;
    if (!inside(P, x, y, 0.88) || dR(x, y) < 44) continue;
    const on =
      hill &&
      inside(
        hill.P.map((p) => [p[0] - hill.x + 680, p[1] - hill.y + 500]),
        x - hill.x + 680,
        y - hill.y + 500,
        0.82,
      );
    if (!on && hh(x, y, 1.1)) continue;
    if (on && fall && Math.abs(x - fall[0]) < 70) continue;
    if (far(G.TR, x, y, 46, 1.5)) G.TR.push([x, y, 24 + ((r() * 18) | 0), (r() * 5) | 0, side(x, y)]);
  }
  for (let i = 0; i < 5000 && G.SP.length < 36 * s; i++) {
    const x = (80 + r() * 1200) | 0,
      y = (160 + r() * 690) | 0;
    if (!inside(P, x, y, 0.8) || dR(x, y) < 60 || hh(x, y, 1.14)) continue;
    if (far(G.SP, x, y, 66, 1)) G.SP.push([x, y, side(x, y)]);
  }
  const e = P[8 + ((r() * 9) | 0)];
  G.dock = [Math.round(680 + (e[0] - 680) * 0.93), Math.round(500 + (e[1] - 500) * 0.93)];
  const on = (f, g, i) =>
    hill
      ? [Math.round(hill.x + hill.rx * f), Math.round(hill.y + hill.ry * g)]
      : (G.H[G.H.length - 1 - i] || [680, 500]).slice(0, 2);
  G.sl = { mill: on(-0.3, 0.12, 0), lighthouse: on(0.5, -0.2, 1), stars: on(0.18, -0.3, 2), rocket: on(-0.6, -0.25, 3) };
  return G;
}
// where it sits in the sea: a wide, slightly crooked spiral with no end
export function position(k, seed) {
  if (k === 0) return [0, 0];
  const r = rnd((Math.imul(seed, 31) + k * 7717) | 0),
    a = k * 2.39996 + (seed % 7) + (r() - 0.5) * 0.5,
    d = 1500 * Math.sqrt(k) * (0.94 + r() * 0.2);
  return [Math.round(dcos(a) * d), Math.round(dsin(a) * d * 0.74)];
}
