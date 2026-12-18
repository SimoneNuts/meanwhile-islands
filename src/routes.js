import { harbour } from './ways.js';
// How the boats go from one island to another: around the land, never over it. Only for the eyes, the world does not need it.
const SIDES = 20;
const box = (geo) => {
  // how far the land goes from its centre, on each side, plus the shallow water
  let a = 0,
    b = 0;
  for (const [x, y] of geo.P) {
    a = Math.max(a, Math.abs(x - 680));
    b = Math.max(b, Math.abs(y - 500));
  }
  return [a + 45, b + 55];
};
const land = (P, x, y) => {
  let c = false;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
    const a = P[i],
      b = P[j];
    if (a[1] > y !== b[1] > y && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]) c = !c;
  }
  return c;
};
// on this island, or, with m over 1, too close to it
const ashore = (i, x, y, m = 1) => land(i.geo.P, (x - i.x - 680) / m + 680, (y - i.y - 500) / m + 500);
const steps = (p, q, f) => {
  const k = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 25);
  for (let i = 1; i < k; i++) if (f(p[0] + ((q[0] - p[0]) * i) / k, p[1] + ((q[1] - p[1]) * i) / k)) return true;
  return false;
};
// does the way from p to q cross the waters of this island?
const through = (O, p, q) => {
  const ax = (p[0] - O.x) / O.a,
    ay = (p[1] - O.y) / O.b,
    dx = (q[0] - O.x) / O.a - ax,
    dy = (q[1] - O.y) / O.b - ay,
    u = Math.max(0, Math.min(1, -(ax * dx + ay * dy) / (dx * dx + dy * dy || 1)));
  return (ax + dx * u) ** 2 + (ay + dy * u) ** 2 < 1;
};
// corners cut, so that nobody turns on the spot
const soft = (L) => {
  for (let k = 0; k < 3; k++)
    L = L.flatMap((p, i) => {
      if (!i) return [p];
      const o = L[i - 1],
        at = (u) => [o[0] + (p[0] - o[0]) * u, o[1] + (p[1] - o[1]) * u];
      return i === L.length - 1 ? [at(0.25), p] : [at(0.25), at(0.75)];
    });
  return L;
};
function find(A, B, all) {
  const obstacles = all.map((i) => {
      const [a, b] = box(i.geo);
      return { i, x: i.x + 680, y: i.y + 500, a, b };
    }),
    start = [A.x + harbour(A.geo).ship[0], A.y + harbour(A.geo).ship[1]],
    end = [B.x + harbour(B.geo).ship[0], B.y + harbour(B.geo).ship[1]],
    nodes = [start, end];
  for (const O of obstacles)
    for (let k = 0; k < SIDES; k++) {
      const t = (k / SIDES) * Math.PI * 2,
        p = [O.x + Math.cos(t) * O.a * 1.07, O.y + Math.sin(t) * O.b * 1.07];
      if (obstacles.every((o) => o === O || ((p[0] - o.x) / o.a) ** 2 + ((p[1] - o.y) / o.b) ** 2 > 1)) nodes.push(p);
    }
  // near its own dock a boat is in the shallow water: there it only has to stay off the land
  const free = (i, j) =>
    obstacles.every((O) =>
      (i === 0 || j === 0 ? O.i === A : false) || (i === 1 || j === 1 ? O.i === B : false)
        ? !steps(nodes[i], nodes[j], (x, y) =>
            ashore(
              O.i,
              x,
              y,
              Math.min(Math.hypot(x - start[0], y - start[1]), Math.hypot(x - end[0], y - end[1])) > 130 ? 1.08 : 1,
            ),
          )
        : !through(O, nodes[i], nodes[j]),
    );
  const far = nodes.map(() => Infinity),
    from = [],
    done = new Set();
  far[0] = 0;
  for (;;) {
    let i = -1;
    for (let k = 0; k < nodes.length; k++) if (!done.has(k) && far[k] < Infinity && (i < 0 || far[k] < far[i])) i = k;
    if (i < 0) return null;
    if (i === 1) break;
    done.add(i);
    for (let j = 1; j < nodes.length; j++) {
      const d = far[i] + Math.hypot(nodes[i][0] - nodes[j][0], nodes[i][1] - nodes[j][1]);
      if (!done.has(j) && d < far[j] && free(i, j)) ((far[j] = d), (from[j] = i));
    }
  }
  const way = [];
  for (let k = 1; k !== undefined; k = from[k]) way.unshift(nodes[k]);
  const S = soft(way);
  return S.some(([x, y]) => all.some((i) => ashore(i, x, y))) ? way : S;
}
const known = new Map(), // the way of each pair, for the islands that were known when it was found
  latest = new Map();
let busy = 0;
// the way from A to B when these islands are known: its points, and how long it is up to each of them. Finding one takes a
// moment, so there is at most one every few frames: until then the old way will do, or none
export function way(A, B, all) {
  const pair = `${A.k} ${B.k}`,
    key = [A, B, ...all].map((i) => `${i.k}:${i.x}:${i.y}`).join();
  if (!known.has(key)) {
    const t = performance.now();
    if (t < busy) return latest.get(pair);
    if (known.size > 300) known.clear();
    const P = find(A, B, all),
      L = [0];
    for (let i = 1; P && i < P.length; i++) L.push(L[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
    known.set(key, P && { P, L });
    busy = performance.now() + 60;
  }
  latest.set(pair, known.get(key));
  return known.get(key);
}
// where you are after a part u of the way, and whether you are going right
export function along({ P, L }, u) {
  const d = u * L.at(-1);
  let i = 1;
  while (i < L.length - 1 && L[i] < d) i++;
  const v = (d - L[i - 1]) / (L[i] - L[i - 1] || 1),
    a = P[i - 1],
    b = P[i];
  return [a[0] + (b[0] - a[0]) * v, a[1] + (b[1] - a[1]) * v, b[0] - a[0]];
}
