// How an island in the fog is found. There is no rule that says "by a boat". An island gives itself away with what there is on
// it at that moment: smoke, lights, music, branches in the water. And the others notice with what they have: boats, a balloon,
// a lighthouse, someone who has always wondered, or only a beach. Every pair of these is a chance, stronger when it is close,
// and the dice do the rest. So nobody can say when, by whom, or why.
import { DAY, The, the } from './island.js';
import { FORGET_FROM } from './config.js';
import { KNOWN, MOST } from './forget.js';
import { titleOf } from './legends.js';

const PACE = 0.0034; // how easily things are noticed
const fresh = (w, t, days) => t > 0 && w.n - t < days * DAY;

// what can be noticed of it: [in words, how it travels, how far, how strong]
function signs(w, { m }) {
  const p = m.people,
    S = p?.knows || {},
    o = [
      ['waves breaking where there was nothing', 'see', 700, 0.2],
      ['a cloud that never moved', 'see', 1200, 0.08],
    ],
    add = (yes, ...s) => yes && o.push(s);
  add(fresh(w, m.eru, 8), 'a column of smoke', 'see', 3600, 3);
  add(fresh(w, m.meteor, 5), 'a glow where something had fallen', 'see', 4200, 3);
  add(fresh(w, m.storm, 2) && m.tree > 0.1, 'leaves that nobody could name', 'drift', 1500, 0.7);
  add(m.tree > 0.25, 'a branch of a tree that grows nowhere else', 'drift', 1400, 0.6);
  add(m.tree > 0.1, 'birds going home where there was no land', 'see', 1900, 0.5);
  add(m.flow > 0.3, 'a smell of flowers, out at sea', 'air', 1200, 0.5);
  add(
    S.fire,
    'a light that came back every evening',
    'see',
    S.lighthouse ? 3400 : S.lanterns ? 2400 : 1700,
    S.lanterns ? 1.6 : 0.9,
  );
  add(S.festival, 'music from the wrong side of the sea', 'air', 1500, 0.9);
  add(S.boats, 'a net that nobody there had made', 'drift', 1700, 0.8);
  add(S.writing, 'a bottle with marks inside', 'drift', 2300, 0.6);
  add(S.flight, 'a balloon with nobody in it', 'air', 3000, 0.5);
  add(!p && m.peoples.length, 'planks with old nails in them', 'drift', 1800, 0.8);
  const l = m.L.filter((l) => l.g.land > 0.5 && l.pop > 8).sort((a, b) => b.pop - a.pop || a.id - b.id)[0];
  add(l && l.id !== p?.lineage, 'an animal that nobody there had ever seen', 'drift', 1100, 0.6);
  return o;
}
// who can notice, and how they tell it: [what they notice, how much further, how strong, the story, do they go there]
function eyes(w, a) {
  const { m, lives } = a,
    p = m.people,
    o = [],
    v = w.visits.visitors.find((v) => v.i === a.k && v.from <= w.n && v.to > w.n);
  if (v) o.push([['see'], 4, 0.8, (s) => `${The(v.name)} had seen it from above: ${s}.`]);
  if (p) {
    const S = p.knows,
      P = The(p.name),
      q = the(p.name),
      boats = S.boats && w.n - S.boats > 3 * DAY,
      k = m.way(p, 'boats'),
      who = lives.cast().find((c) => c.kind === 'folk' && c.want?.k === 'sea' && !c.want.done),
      l = (m.lore?.[`${p.lineage}.${p.born}`] || []).find((l) => ['boats', 'strangers'].includes(l.what));
    if (boats) o.push([['see', 'drift', 'air'], 1.2, (0.5 + Math.min(1, p.pop * 0.018)) * k, (s) => `${P} followed ${s}.`, 1]);
    if (boats && fresh(w, m.storm, 2)) o.push([['see'], 1.6, 2, (s) => `A storm carried ${q} a long way off, towards ${s}.`, 1]);
    if (boats && l)
      o.push([
        ['see', 'air'],
        1.5,
        k,
        (s) => `${P} went looking for a place in an old story, “${titleOf(l)}”, and found ${s}.`,
        1,
      ]);
    if (who)
      o.push([
        ['see', 'drift', 'air'],
        1.3,
        1.2,
        (s) => `${who.name} had always wondered about the fog. One day ${who.name} noticed ${s}.`,
        1,
      ]);
    if (S.flight) o.push([['see'], 1.7, 0.7, (s) => `From the balloon, ${q} saw ${s}.`]);
    if (S.lighthouse) o.push([['see'], 1.5, 0.6, (s) => `Whoever was awake in the lighthouse saw ${s}.`]);
    if (S.stars) o.push([['see'], 2, 0.4, (s) => `${P} were looking at the stars, and lower down they saw ${s}.`]);
    o.push([['drift'], 1, 0.6, (s) => `On the beach, one morning, ${q} found ${s}.`]);
    o.push([['air'], 1, 0.5, (s) => `One evening the wind carried ${s} as far as ${q}.`]);
  }
  // and sometimes nobody tells it: some of them just go
  const l = m.L.filter((l) => l.g.land > 0.5 && l.g.size < 0.5 && l.pop > 14 && l.id !== p?.lineage).sort(
    (a, b) => b.pop - a.pop || a.id - b.id,
  )[0];
  if (l) o.push([['see', 'air'], 0.8, 0.35, (s) => `Some of ${the(l.name)} swam towards ${s}.`, 0, l]);
  return o;
}
const route = (w, i) => w.routes.some((r) => r.a === i.k || r.b === i.k);

export function find(w) {
  const known = w.I.filter((i) => i.seen >= 0),
    wild = known.filter((i) => !i.keeper).length,
    far = (a, b) => (a.x - b.x) * (a.x - b.x) + (a.y - b.y) * (a.y - b.y);
  let all = null;
  for (const b of w.I) {
    if (b.seen >= 0 || !(b.keeper || wild < KNOWN)) continue;
    all ??= known.map((a) => [a, eyes(w, a)]);
    const chances = [];
    let sum = 0;
    for (const s of signs(w, b))
      for (const [a, E] of all)
        for (const e of E) {
          if (!e[0].includes(s[1])) continue;
          const R = s[2] * e[1],
            v = (s[3] * e[2]) / (1 + (far(a, b) / (R * R)) * (far(a, b) / (R * R)));
          sum += v;
          chances.push([v, a, e, s]);
        }
    // many eyes do not make it certain: what everybody could see, somebody has often seen already
    const h = (PACE * (b.keeper ? 1 : 0.35) * sum) / (1 + sum * 0.06);
    if (w.r() >= h / DAY) continue;
    let u = w.r() * sum,
      c = chances[0];
    for (c of chances) if ((u -= c[0]) <= 0) break;
    found(w, b, c[1], c[2], c[3][0]);
    break; // one in an hour is enough
  }
  // an island everyone can see and nobody has reached: sooner or later a boat leaves
  for (const b of known) {
    if (route(w, b)) continue;
    const a = known
      .filter((a) => a !== b && a.m.people?.knows.boats && w.n - a.m.people.knows.boats > 3 * DAY)
      .sort((u, v) => far(u, b) - far(v, b) || u.k - v.k)[0];
    if (!a || w.r() >= (0.09 * a.m.way(a.m.people, 'boats')) / DAY) continue;
    reach(w, b, a);
    if (w.n - b.seen > DAY) b.m.say('voyage', 'The first boat', landed(b, a.m.people), 0);
  }
}
function reach(w, b, a) {
  w.routes.push({ a: a.k, b: b.k, n: w.n });
  a.lives.sail();
  a.m.did(a.m.people, 'boats');
}
const giants = (b) => b.m.L.some((l) => l.g.land > 0.5 && l.g.size > 0.6),
  landed = (b, p) => {
    const who = p ? The(p.name) : 'They';
    return b.m.people
      ? `${who} landed. ${The(b.m.people.name)} watched them from the shore.`
      : giants(b)
        ? `${who} stayed in the boat and watched.`
        : b.m.peoples.length
          ? `${who} walk between open doors. Who was here before?`
          : `${who} pulled the boat ashore. No one was waiting for them.`;
  };
function found(w, b, a, [, , , tell, goes, l], sign) {
  const q = b.m.people,
    p = a.m.people;
  b.seen = w.n;
  b.from = a.k;
  b.last = w.n;
  // whoever swam there stays, if there is something to eat and room for one more
  const stay = l && b.m.moss > 0.25 && b.m.L.length < 8;
  if (stay) {
    const o = b.m.lineage({ ...l.g }, 6, -1);
    if (!b.m.names.includes(l.name)) o.name = l.name;
    l.pop -= 4;
  }
  const sail = goes && p?.knows.boats;
  if (sail) reach(w, b, a);
  b.m.say(
    'voyage',
    q
      ? 'Someone is already here'
      : giants(b)
        ? 'An island full of giants'
        : b.m.peoples.length
          ? 'An island of empty houses'
          : 'Another island',
    `${tell(sign)} ${
      sail
        ? landed(b)
        : l
          ? stay
            ? 'They stayed.'
            : 'There was nothing to eat, and they came back wet. But now everyone knows.'
          : q
            ? 'Someone lives there.'
            : giants(b)
              ? 'Something very big was walking on it.'
              : b.m.peoples.length
                ? 'There were houses, and no smoke.'
                : 'It was an island, and nobody was on it.'
    }`,
    0,
  );
  const free = (seen) => w.I.filter((i) => !i.keeper && (seen || i.seen < 0)).length;
  while (free() < 3 && (w.n < FORGET_FROM || free(true) < MOST)) w.addIsland();
}
