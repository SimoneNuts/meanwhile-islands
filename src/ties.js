// What peoples are to each other. Nobody decides it: every boat that comes back says something. A lesson, a party, help in the
// hard days bring them closer; hunger, an old story about strangers, a broken promise push them apart. Close enough for long
// enough, they tie their boats together. Far enough, the boats come at night. And whoever wins enough of them rules.
import { DAY, The, the, keyOf } from './island.js';
import { carry, loreOf } from './legends.js';

const ALLY = 0.75, // closer than this for a while: a promise
  APART = -0.1, // a promise is broken below this
  ENMITY = -0.45;
// what happens between two peoples who meet, now and then: nobody wanted it, and it is remembered
const SPATS = [
  ['A net cut in the night', 'Someone cut the nets of {Q}. {P} say it was not them.'],
  ['A boat that did not come back', 'A boat of {Q} went out towards {P} and did not come back. Nobody knows what happened.'],
  ['The same fish', 'The boats of {P} and {Q} met where the fish are. Neither of them moved.'],
  ['A word said wrong', 'One of {P} said something about {Q}. It was meant as a joke.'],
  ['A gift that was too small', '{P} sent a gift to {Q}. {Q} expected more.'],
]; // and below this, boats can come at night
export const who = (i) => i.m.people && `${i.k}/${keyOf(i.m.people)}`;
const pair = (a, b) => (who(a) < who(b) ? `${who(a)}|${who(b)}` : `${who(b)}|${who(a)}`);
const tie = (w, a, b) => ((w.ties ??= {})[pair(a, b)] ??= { v: (w.r() - 0.5) * 0.3, at: w.n });
// a nudge from outside: a lesson, an insult
export function nudge(w, a, b, d) {
  if (!who(a) || !who(b) || a === b) return;
  const t = tie(w, a, b);
  t.v = Math.max(-1, Math.min(1, t.v + d));
}
const lordOf = (w, i) => {
  const p = i.m.people,
    L = p?.lord && w.I.find((o) => who(o) === p.lord);
  return L && L.m.people ? L : null;
};
const ruled = (w, a) => w.I.filter((o) => o !== a && o.m.people?.lord === who(a));
// What one island is to the others, in a few words, for whoever is watching
export function standing(w, i) {
  if (!who(i)) return [];
  const o = [],
    L = lordOf(w, i),
    under = ruled(w, i);
  if (L) o.push(['under', L]);
  if (under.length) o.push(['rules', under]);
  for (const [k, t] of Object.entries(w.ties || {})) {
    const [x, y] = k.split('|'),
      me = x === who(i) ? 1 : y === who(i) ? 2 : 0;
    if (!me) continue;
    const other = w.I.find((u) => who(u) === (me === 1 ? y : x));
    if (!other) continue;
    if (t.war) o.push(['war', other]);
    else if (t.ally) o.push(['ally', other]);
  }
  return o;
}

export function ties(w) {
  const n = w.n,
    r = w.r,
    near = new Set(w.routes.map((R) => `${Math.min(R.a, R.b)}-${Math.max(R.a, R.b)}`)),
    alive = w.I.filter((i) => i.seen >= 0 && who(i)),
    // they know each other if a boat has gone between them, or if both have boats and the sea between is not too wide
    sail = (x) => x.m.people.knows.boats && n - x.m.people.knows.boats > 10 * DAY,
    knows = (a, b) => near.has(`${a.k}-${b.k}`) || (sail(a) && sail(b) && (a.x - b.x) ** 2 + (a.y - b.y) ** 2 < 2900 * 2900);
  // those who are gone take their promises and their quarrels with them
  for (const k in w.ties || {}) {
    const [x, y] = k.split('|');
    if (!alive.some((i) => who(i) === x) || !alive.some((i) => who(i) === y)) delete w.ties[k];
  }
  for (const i of alive) {
    const p = i.m.people;
    if (p.lord && !lordOf(w, i)) {
      delete p.lord;
      i.m.say(
        'free',
        'Free again',
        `There is nobody left to pay. ${The(p.name)} keep the whole harvest, and do not know what to do with it.`,
        p.lineage,
      );
    }
  }
  for (const a of alive)
    for (const b of alive) {
      if (a.k >= b.k || !knows(a, b)) continue;
      const t = tie(w, a, b),
        P = a.m.people,
        Q = b.m.people;
      // the days go by
      const hungry = (x, y) => x.m.people.was > 9 && x.m.people.pop < x.m.people.was * 0.8 && y.m.people.pop > x.m.people.pop,
        fear = a.m.way(P, 'strangers') + b.m.way(Q, 'strangers') - 2;
      t.v += (r() - 0.5) * 0.11 - t.v * 0.01 + fear * 0.012 - (hungry(a, b) || hungry(b, a) ? 0.05 : 0);
      if (lordOf(w, a) === b || lordOf(w, b) === a) t.v -= 0.01; // nobody likes to pay
      // two strong peoples close to each other are rivals, whatever they say
      if ((P.power || 0) + (Q.power || 0) > 8) t.v -= 0.003;
      if (!t.war && r() < 0.005) {
        const [x, y] = r() < 0.5 ? [a, b] : [b, a],
          s = SPATS[(r() * SPATS.length) | 0],
          f = (z) => z.replace(/\{P\}/g, the(x.m.people.name)).replace(/\{Q\}/g, the(y.m.people.name)).replace(/^the/, 'The');
        t.v -= 0.2 + r() * 0.15;
        y.m.say('apart', s[0], f(s[1]), y.m.people.lineage);
      }
      t.v = Math.max(-1, Math.min(1, t.v));
      if (t.war) war(w, t, a, b);
      else if (t.ally) {
        if (t.v < APART) {
          t.ally = 0;
          say(w, a, b, 'apart', 'The promise is over', `${The(P.name)} and ${the(Q.name)} untied their boats. Nobody says why.`);
        } else friends(w, t, a, b);
      } else if (t.v > ALLY && n - t.at > 6 * DAY) {
        t.ally = n;
        say(
          w,
          a,
          b,
          'ally',
          'Tied boats',
          `${The(P.name)} and ${the(Q.name)} have tied their boats together. What happens to one happens to both.`,
        );
      } else if (t.v < ENMITY && n > (t.truce || 0) && r() < 0.1) {
        // who goes? Whoever has boats, and more reasons
        const go = [a, b].filter((x) => x.m.people.knows.boats);
        if (!go.length) continue;
        const A = go.length > 1 && (hungry(b, a) || (!hungry(a, b) && b.m.people.pop > a.m.people.pop)) ? b : go[0],
          B = A === a ? b : a;
        begin(w, t, A, B, hungry(A, B) ? 'hunger' : A.m.way(A.m.people, 'strangers') < 0.8 ? 'story' : '');
      }
    }
  // whoever rules: part of every harvest, and their ways
  for (const i of alive) {
    const L = lordOf(w, i);
    if (!L) continue;
    const p = i.m.people,
      q = L.m.people,
      cut = p.pop * 0.0025;
    p.pop -= cut;
    q.pop += cut * 0.5;
    const k = Object.keys(q.knows).find((k) => !p.knows[k] && k !== 'crossing');
    if (k && r() < 0.05) {
      p.knows[k] = n;
      i.m.discover(p, k, 1);
    }
    const l = loreOf(L.m, q)[(r() * 6) | 0];
    if (l && r() < 0.04) carry(L, i, l, w, 'rule');
    // and one day they stop paying
    const years = (n - (p.since || n)) / (60 * DAY);
    if (r() < 0.0012 * (1 + years) * Math.min(3, (p.pop / (q.pop + 1)) * 2)) {
      delete p.lord;
      const t = tie(w, i, L);
      t.v = Math.min(t.v, -0.6);
      say(w, i, L, 'free', 'They do not pay any more', `${The(p.name)} sent the boats of ${the(q.name)} back empty.`);
    }
  }
}
function friends(w, t, a, b) {
  const r = w.r,
    P = a.m.people,
    Q = b.m.people;
  // what one knows, the other learns
  for (const [x, X, Y] of [
    [b, P, Q],
    [a, Q, P],
  ]) {
    const k = Object.keys(X.knows).find((k) => !Y.knows[k] && k !== 'crossing' && k !== 'boats');
    if (k && r() < 0.03) {
      Y.knows[k] = w.n;
      x.m.discover(Y, k, 1);
    }
  }
  // hard days: the other comes with full boats
  for (const [x, y] of [
    [a, b],
    [b, a],
  ]) {
    const p = x.m.people;
    if (p.was > 9 && p.pop < p.was * 0.8 && w.n - (t.help || -1e9) > 20 * DAY && r() < 0.3) {
      t.help = w.n;
      p.pop += Math.min(8, y.m.people.pop * 0.06);
      t.v = Math.min(1, t.v + 0.15);
      x.m.say(
        'ally',
        'Boats full of food',
        `${The(y.m.people.name)} heard about the hard days, and came with full boats.`,
        p.lineage,
      );
    }
  }
  if (r() < 0.0025) {
    t.v = Math.min(1, t.v + 0.1);
    say(
      w,
      a,
      b,
      'ally',
      'A wedding across the sea',
      `Someone of ${the(P.name)} married someone of ${the(Q.name)}. Both islands came to dance.`,
    );
  }
}
const allies = (w, a) =>
  Object.entries(w.ties || {})
    .filter(([k, t]) => t.ally && k.split('|').includes(who(a)))
    .map(([k]) => w.I.find((i) => who(i) === k.split('|').find((x) => x !== who(a))))
    .filter(Boolean);
function begin(w, t, A, B, why) {
  const P = A.m.people,
    Q = B.m.people;
  t.war = { by: A.k, from: w.n, lost: [0, 0] };
  say(
    w,
    A,
    B,
    'war',
    'Boats in the night',
    `${The(P.name)} have come to take what ${the(Q.name)} have. ${why === 'hunger' ? 'They were hungry.' : why === 'story' ? 'Their stories say that strangers bring bad luck.' : 'Nobody remembers who started it.'}`,
  );
  // the friends of one are not friends of the other any more
  for (const c of allies(w, B)) if (c !== A) nudge(w, A, c, -0.35);
  for (const c of allies(w, A)) if (c !== B) nudge(w, B, c, -0.25);
}
function war(w, t, a, b) {
  const r = w.r,
    A = t.war.by === a.k ? a : b,
    B = A === a ? b : a,
    P = A.m.people,
    Q = B.m.people,
    days = (w.n - t.war.from) / DAY,
    help = allies(w, B).filter((c) => c !== A).length;
  if (r() < 0.22) {
    // a raid. Whoever defends has more chances with friends, a lighthouse, and many hands
    const hold = (Q.pop * (1 + help * 0.5) * (Q.knows.lighthouse ? 1.4 : 1)) / (Q.pop * (1 + help * 0.5) + P.pop);
    if (r() < hold * 0.7) {
      P.pop *= 0.94;
      t.war.lost[0]++;
      B.m.say('war', 'The raid failed', `${The(Q.name)} saw the boats coming and lit every fire on the shore.`, Q.lineage);
    } else {
      const q = 0.12 + r() * 0.14;
      Q.pop *= 1 - q * 0.4;
      P.pop += 2;
      t.war.lost[1]++;
      B.m.say('war', 'A raid', `${The(P.name)} burned what was in the fields, and left before morning.`, Q.lineage);
      B.m.damage(q);
    }
  }
  // how it ends: tired, beaten, or ruled
  const tired = 0.012 + (t.war.lost[0] + t.war.lost[1]) * 0.006 + Math.max(0, days - 10) * 0.002;
  if (t.war.lost[1] >= 2 && P.pop > Q.pop * 1.1 && !lordOf(w, A) && !ruled(w, B).length && r() < 0.18) {
    Q.lord = who(A);
    Q.since = w.n;
    t.war = 0;
    t.truce = w.n + 30 * DAY;
    t.v = -0.2;
    say(w, A, B, 'empire', `Under ${the(P.name)}`, `${The(Q.name)} now give ${the(P.name)} part of every harvest.`);
    const many = ruled(w, A).length;
    if (many >= 2 && !P.empire) {
      P.empire = w.n;
      A.m.say(
        'empire',
        `The empire of ${the(P.name)}`,
        `${The(P.name)} rule ${many + 1} islands now. Their stories are told wherever they rule.`,
        P.lineage,
      );
    }
  } else if (r() < tired) {
    t.war = 0;
    t.truce = w.n + 40 * DAY;
    t.v = Math.max(t.v, -0.1);
    say(w, A, B, 'peace', 'Peace', `${The(P.name)} and ${the(Q.name)} sat down on the beach. Nobody remembers who spoke first.`);
  }
}
function say(w, a, b, k, t, x) {
  a.m.say(k, t, x, a.m.people?.lineage);
  b.m.say(k, t, x, b.m.people?.lineage);
}
