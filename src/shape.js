// The shape of every island grows from its number. Home-made sine, so that every browser lands on the same integers.
const T = 6.283185307179586;
export const dsin = (x) => {
    x -= Math.floor(x / T + 0.5) * T;
    if (x > T / 4) x = T / 2 - x;
    else if (x < -T / 4) x = -T / 2 - x;
    const q = x * x;
    return x * (1 - (q / 6) * (1 - (q / 20) * (1 - (q / 42) * (1 - (q / 72) * (1 - q / 110)))));
  },
  dcos = (x) => dsin(x + T / 4);
export const rnd = (s) => {
  const next = () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  next.at = () => s; // where it has got to: rnd(next.at()) goes on from here
  next.stir = (v) => void (s = (s ^ v) | 0); // and from now on, another story
  return next;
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
// Where everything can stand. Buildings get a place each, in loose rows, so that nobody hides anybody else.
const WIDE = 102, // room for one building
  DEEP = 88; // a building is about this tall: the row behind stays visible
function layout(G, r) {
  const { s, P, hill, riv, fall, top, dock } = G,
    rv = [];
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
  if (riv && !G.br) {
    const a = rv[26];
    G.br = [Math.round(a[0] - 46), Math.round(a[1])];
  }
  const br = G.br,
    far = (L, x, y, d, ky) => L.every((h) => (h[0] - x) * (h[0] - x) + (h[1] - y) * (h[1] - y) * ky * ky > d * d);
  G.H = [];
  G.TR = [];
  G.SP = [];
  for (let j = 0; j < 9; j++) {
    const x0 = 60 + (j % 2) * (WIDE / 2) + r() * 24;
    for (let i = 0; i < 13; i++) {
      const x = Math.round(x0 + i * WIDE + (r() - 0.5) * 14),
        y = Math.round(196 + j * DEEP + (r() - 0.5) * 12);
      if (!inside(P, x, y, 0.82) || dR(x, y) < 72 || hh(x, y, 1.1)) continue;
      if (br && Math.abs(y - br[1]) < 44 && dR(x, y) < 124) continue;
      if (Math.abs(x - dock[0]) < 96 && Math.abs(y - dock[1]) < 60) continue;
      G.H.push([x, y, side(x, y), Math.min(999, Math.round(dR(x, y)))]);
    }
  }
  // the order is the order in which a new people looks at them: shuffled, or they would always start from the north
  for (let i = G.H.length - 1; i > 0; i--) {
    const j = (r() * (i + 1)) | 0;
    [G.H[i], G.H[j]] = [G.H[j], G.H[i]];
  }
  const onHill = (x, y, m) =>
    hill &&
    inside(
      hill.P.map((p) => [p[0] - hill.x + 680, p[1] - hill.y + 500]),
      x - hill.x + 680,
      y - hill.y + 500,
      m,
    );
  // what belongs on the hill: [half width on the ground, half width in the air]
  const stream = [];
  if (top)
    for (let i = 0; i <= 10; i++) {
      const u = i / 10,
        v = 1 - u;
      stream.push([v * v * top[0] + 2 * u * v * top[2] + u * u * top[4], v * v * top[1] + 2 * u * v * top[3] + u * u * top[5]]);
    }
  const placed = [];
  G.sl = {};
  for (const [k, base, air, up] of [
    ['mill', 32, 68, 0.08],
    ['lighthouse', 36, 36, 0.3],
    ['stars', 30, 30, -0.04],
    ['rocket', 26, 26, 0.2],
  ]) {
    let best = null,
      bs = -1;
    if (hill)
      for (let x = Math.round(hill.x - hill.rx); x < hill.x + hill.rx; x += 8)
        for (let y = Math.round(hill.y - hill.ry); y < hill.y + hill.ry; y += 8) {
          if (!onHill(x, y, 0.8)) continue;
          if (stream.some((a) => Math.abs(a[0] - x) < base + 18 && Math.abs(a[1] - y) < 34 && a[1] > y - 22)) continue;
          if (placed.some((a) => Math.abs(a[0] - x) < a[2] + air + 4)) continue;
          // as high as possible, and not in the middle of the space that is left
          const gap = placed.reduce((m, a) => Math.min(m, Math.abs(a[0] - x) - a[2] - air), 60),
            v = 1000 - Math.abs(y - hill.y + hill.ry * up) - gap * 0.5 - (k === 'lighthouse' ? (hill.x + hill.rx - x) * 0.2 : 0);
          if (v > bs) {
            bs = v;
            best = [x, y];
          }
        }
    if (!best)
      best = (G.H.pop() || [680, 500]).slice(0, 2); // no room up there: a place in the village
    else placed.push([best[0], best[1], air]);
    G.sl[k] = best;
  }
  // trees grow in woods, not scattered like pepper: a few woods, away from the middle where a people would settle, and only a
  // tree here and there in the open. An island you can read at a glance: the village, the fields, the wild
  const woods = [];
  for (let i = 0; i < 600 && woods.length < 2 + ((r() * 2) | 0); i++) {
    const x = 120 + r() * 1120,
      y = 190 + r() * 640;
    if (!inside(P, x, y, 0.78) || Math.hypot(x - 560, (y - 510) * 1.6) < 330) continue;
    if (woods.some(([a, b]) => Math.hypot(a - x, (b - y) * 1.5) < 280)) continue;
    woods.push([x, y, 115 + r() * 70]);
  }
  G.woods = woods.map((w) => w.map(Math.round));
  let lone = 0; // trees alone in the open: a few, or they would fill the island before the woods
  const wood = (x, y) => woods.reduce((m, [a, b, R]) => Math.max(m, 1 - Math.hypot(a - x, (b - y) * 1.45) / R), 0);
  for (let i = 0; i < 9000 && G.TR.length < 84 * s * s; i++) {
    const x = (70 + r() * 1220) | 0,
      y = (130 + r() * 740) | 0;
    const inWood = wood(x, y) > 0;
    if (inWood ? r() > 0.2 + wood(x, y) * 2 : r() > 0.06 || lone >= 10 * s) continue;
    if (!inside(P, x, y, 0.88) || dR(x, y) < 46) continue;
    const on = onHill(x, y, 0.82);
    if (!on && hh(x, y, 1.1)) continue;
    if (on && fall && Math.abs(x - fall[0]) < 70) continue;
    if (far(G.TR, x, y, 54, 1.45)) {
      G.TR.push([x, y, 24 + ((r() * 18) | 0), (r() * 5) | 0, side(x, y)]);
      if (!inWood) lone++;
    }
  }
  for (let i = 0; i < 5000 && G.SP.length < 40 * s; i++) {
    const x = (80 + r() * 1200) | 0,
      y = (160 + r() * 690) | 0;
    if (!inside(P, x, y, 0.8) || dR(x, y) < 60 || hh(x, y, 1.14)) continue;
    if (far(G.SP, x, y, 62, 1)) G.SP.push([x, y, side(x, y), Math.round(Math.min(999, dR(x, y)))]);
  }
  return G;
}
export function firstIsland() {
  const bay = (a) => {
    const q = (a - 0.62) / 0.3,
      v = q * q;
    return v > 9 ? 0 : 0.2 / (1 + v + (v * v) / 2 + (v * v * v) / 6 + (v * v * v * v) / 24);
  };
  return layout(
    {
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
    },
    rnd(20261217),
  );
}
export function island(k, seed) {
  if (k === 0) return firstIsland();
  const r = rnd((Math.imul(seed, 7919) + k * 104729) | 0),
    s = 0.8 + r() * 0.22,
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
  const e = P[8 + ((r() * 9) | 0)],
    dock = [Math.round(680 + (e[0] - 680) * 0.93), Math.round(500 + (e[1] - 500) * 0.93)];
  return layout({ k, s, b, P, hill, riv, top, fall, br, dock }, r);
}
// where it sits in the sea: a wide, slightly crooked spiral with no end
export function position(k, seed) {
  if (k === 0) return [0, 0];
  const r = rnd((Math.imul(seed, 31) + k * 7717) | 0),
    a = k * 2.39996 + (seed % 7) + (r() - 0.5) * 0.5,
    d = 1500 * Math.sqrt(k) * (0.94 + r() * 0.2);
  return [Math.round(dcos(a) * d), Math.round(dsin(a) * d * 0.74)];
}
// Once the dice are rolling, where an island is comes from them: somewhere in the open sea, not on top of another one.
export function berth(r, others) {
  const wide = Math.max(1, Math.sqrt(others.length / 14)); // the more islands there are, the larger the sea
  const apart = (x, y) => others.reduce((a, [u, v]) => Math.min(a, (x - u) * (x - u) + ((y - v) * (y - v)) / 0.55), 1e12);
  let best = [0, 0],
    most = -1;
  for (let i = 0; i < 60; i++) {
    const a = r() * T,
      d = 1500 + ((i / 60) * 4200 + r() * 600) * wide,
      x = Math.round(dcos(a) * d),
      y = Math.round(dsin(a) * d * 0.74),
      q = apart(x, y);
    if (q > 1450 * 1450) return [x, y];
    if (q > most) [best, most] = [[x, y], q];
  }
  return best;
}
// Can a building stand here, on the flat ground of the village? Not on the sand, not on the side of the hill, not on its top
// where only what belongs to the hill stands, and not just behind it, where the hill would be under its roof
const grounds = new WeakMap();
const scale = (P, m, dy = 0, cx = 680, cy = 500) => P.map((p) => [cx + (p[0] - cx) * m, cy + (p[1] - cy) * m + dy]);
const within = (P, x, y) => {
  let c = false;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++)
    if (P[i][1] > y !== P[j][1] > y && x < ((P[j][0] - P[i][0]) * (y - P[i][1])) / (P[j][1] - P[i][1]) + P[i][0]) c = !c;
  return c;
};
export function ground(geo, x, y) {
  let G = grounds.get(geo);
  if (!G) {
    const h = geo.hill;
    G = {
      lawn: scale(geo.P, 0.87, -10),
      hill: h ? [-110, -55, 0, 40, 84].map((dy) => scale(h.P, 1.07, dy, h.x, h.y)) : [],
    };
    grounds.set(geo, G);
  }
  return within(G.lawn, x, y) && !G.hill.some((P) => within(P, x, y));
}

// Can a house stand here? Not on the sand, and not on the edge of the hill, half up and half down
export function firm(geo, x, y) {
  if (!inside(geo.P, x, y, 0.84)) return false;
  const h = geo.hill;
  if (!h) return true;
  const at = (m, dy) =>
    inside(
      h.P.map((p) => [p[0] - h.x + 680, p[1] - h.y + 500 + dy / m]),
      x - h.x + 680,
      y - h.y + 500,
      m,
    );
  return !(at(1.1, 96) || at(1.1, 48) || at(1.1, 0)) || at(0.8, -4);
}
