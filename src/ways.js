// Where everybody goes. Nothing is remembered from one frame to the next: the place is worked out from the clock,
// so whoever is watching, anywhere, sees the same one crossing the same field at the same moment.
const hs = (a, b) => {
  let h = Math.imul(a ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(b + 0x7f4a7c15, 0xc2b2ae35);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  h = Math.imul(h ^ (h >>> 13), 0x297a2d39);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
// paths between places, around the hill and never across the river
const maps = new Map();
export function paths(geo, spots, reach) {
  const key = `${geo.k}:${reach}:${spots.length}:${spots[0]}:${spots.at(-1)}`,
    o = maps.get(key);
  if (o && o.spots === spots) return o;
  const h = geo.hill,
    n = spots.length,
    R = (geo.riv || []).flatMap((b) =>
      Array.from({ length: 16 }, (_, i) => {
        const u = i / 15,
          v = 1 - u,
          f = (k) => v * v * v * b[k] + 3 * u * v * v * b[k + 2] + 3 * u * u * v * b[k + 4] + u * u * u * b[k + 6];
        return [f(0), f(1)];
      }),
    ),
    clear = (a, b) => {
      if (a[2] !== b[2]) return false;
      for (let i = 1; i < 10 && R.length; i++) {
        const x = a[0] + ((b[0] - a[0]) * i) / 10,
          y = a[1] + ((b[1] - a[1]) * i) / 10;
        if (R.some((q) => Math.abs(q[0] - x) < 25 && Math.abs(q[1] - y) < 25)) return false;
      }
      if (!h) return true;
      for (let i = 1; i < 8; i++) {
        const x = a[0] + ((b[0] - a[0]) * i) / 8,
          y = a[1] + ((b[1] - a[1]) * i) / 8;
        if (((x - h.x) / (h.rx + 14)) ** 2 + ((y - h.y - 34) / (h.ry + 52)) ** 2 < 1) return false;
      }
      return true;
    },
    D = [],
    next = [];
  for (let i = 0; i < n; i++) {
    D.push(new Float64Array(n).fill(1e9));
    next.push(new Int16Array(n).fill(-1));
    D[i][i] = 0;
    for (let j = 0; j < n; j++) {
      const d = Math.hypot(spots[i][0] - spots[j][0], (spots[i][1] - spots[j][1]) * 1.2);
      if (i !== j && d < reach && clear(spots[i], spots[j])) {
        D[i][j] = d;
        next[i][j] = j;
      }
    }
  }
  for (let k = 0; k < n; k++)
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++)
        if (D[i][k] + D[k][j] < D[i][j]) {
          D[i][j] = D[i][k] + D[k][j];
          next[i][j] = next[i][k];
        }
  const west = spots.map((_, i) => i).sort((p, q) => spots[p][0] - spots[q][0]),
    m = { spots, D, next, west, near: new Map() };
  maps.set(key, m);
  if (maps.size > 60) maps.delete(maps.keys().next().value);
  return m;
}
// along a line of points, `u` from 0 to 1
export function along(P, u) {
  let L = 0;
  const l = P.slice(1).map((p, i) => {
    const d = Math.hypot(p[0] - P[i][0], p[1] - P[i][1]);
    L += d;
    return d;
  });
  let s = u * L;
  for (let i = 0; i < l.length; i++) {
    if (s <= l[i] || i === l.length - 1) {
      const e = l[i] ? Math.min(1, s / l[i]) : 1;
      return {
        x: P[i][0] + (P[i + 1][0] - P[i][0]) * e,
        y: P[i][1] + (P[i + 1][1] - P[i][1]) * e,
        d: P[i + 1][0] >= P[i][0] ? 1 : -1,
      };
    }
    s -= l[i];
  }
  return { x: P[0][0], y: P[0][1], d: 1 };
}
export const long = (P) => P.slice(1).reduce((a, p, i) => a + Math.hypot(p[0] - P[i][0], p[1] - P[i][1]), 0);
// one slot of time: first the way there, then something to do. `w`: walking, `u`: how far into doing it, `s`: its seconds
export function slot(t, every, speed, from, to, way) {
  const n = Math.floor(t / every),
    s = t - n * every,
    P = way(from(n), to(n)),
    L = long(P),
    go = Math.min(every * 0.74, L / speed);
  if (s < go) {
    const v = s / go,
      e = v < 0.08 ? (v * v) / 0.16 : v > 0.92 ? 1 - ((1 - v) * (1 - v)) / 0.16 : v - 0.04 + 0; // starts and stops softly
    const a = along(P, Math.min(1, Math.max(0, v < 0.08 || v > 0.92 ? e : (v - 0.04) / 0.92)));
    return { ...a, n, w: true, u: 0, s: 0, left: go - s };
  }
  const a = along(P, 1);
  return { ...a, n, w: false, u: (s - go) / (every - go), s: s - go, left: every - s };
}
// an animal: it has a home, and wanders around it
export function wander(map, id, k, t, every, speed, range) {
  const { spots, D, next } = map,
    // homes are spread from one end of the island to the other, however many they are
    home = map.west[(((hs(id, 1) + k * 0.618034) % 1) * spots.length) | 0],
    key = home * 10000 + range;
  let pool = map.near.get(key);
  if (!pool) {
    pool = spots.map((_, i) => i).filter((i) => D[home][i] < range);
    map.near.set(key, pool);
  }
  const T = t + hs(id, k + 60) * every,
    at = (n) => pool[(hs(id * 131 + k, n) * pool.length) | 0],
    point = (i, n) =>
      spots[i][4]
        ? [spots[i][0], spots[i][1]]
        : [spots[i][0] + (hs(k + id, n) - 0.5) * 22, spots[i][1] + (hs(n, k + id) - 0.5) * 14],
    m = slot(
      T,
      every,
      speed,
      (n) => [at(n - 1), n - 1],
      (n) => [at(n), n],
      ([a, p], [b, q]) => {
        const P = [point(a, p)];
        for (let i = a, g = 0; i !== b && g++ < 30;) {
          i = next[i][b];
          if (i < 0) break;
          if (i !== b) P.push(spots[i]);
        }
        P.push(point(b, q));
        return P;
      },
    );
  return { ...m, spot: at(m.n), dice: (i) => hs(id * 17 + k * 7 + i, m.n) };
}
// nobody stands inside somebody else: those too close take half a step aside
export function apart(L) {
  // those who are drinking stay where they are: behind them there is room, in front there is the river
  const held = (o) => o.fixed || (o.sp?.[4] && !o.m.w);
  for (let q = 0; q < 2; q++)
    for (let i = 0; i < L.length; i++)
      for (let j = i + 1; j < L.length; j++) {
        const a = L[i],
          b = L[j],
          R = a.r + b.r,
          dx = b.x - a.x || 0.01,
          dy = (b.y - a.y) * 2.2,
          d = Math.hypot(dx, dy);
        if (d >= R) continue;
        if ((held(a) && held(b)) || ((a.kid || b.kid) && a.l && a.l === b.l)) continue; // a little one may stay close
        // those who stand still make room; those who walk pass by, without being thrown from one side to the other
        const rest = (o) => (o.fixed ? 1 : o.m.s === undefined ? 1 : o.m.w ? 0 : Math.min(1, o.m.s / 3, o.m.left / 3)),
          c = Math.min(rest(a), rest(b)),
          soft = Math.min(1, d / (R * 0.6)),
          f = ((R - d) / (held(a) || held(b) ? 1 : 2) / (d || 1)) * (c + (1 - c) * soft * 0.12);
        if (!held(a)) {
          a.x -= dx * f;
          a.y -= (dy * f) / 2.2;
        }
        if (!held(b)) {
          b.x += dx * f;
          b.y += (dy * f) / 2.2;
        }
      }
  return L;
}
export { hs as chance };

// The harbour: the jetty goes straight out to sea from where it starts, the boat of the island waits at its end, and the boats
// from the others stop a little further out, where they cannot cover it or be covered by it
export function harbour(geo) {
  const [x, y] = geo.dock,
    d = Math.hypot(x - 680, y - 500) || 1,
    u = [(x - 680) / d, (y - 500) / d],
    at = (k, dy = 0) => [x + u[0] * k, y + u[1] * k + dy];
  return { a: Math.atan2(u[1], u[0]), u, end: at(150), boat: at(200, 72), ship: at(360, 60) };
}
