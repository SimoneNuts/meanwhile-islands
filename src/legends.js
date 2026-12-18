// Legends. Nobody wrote any. Something really happens, and whoever was there looks for a reason among the things they were
// doing at that moment. It is usually the wrong one. Then the story is told, and every telling can change it: a number grows,
// someone else takes the part, the reason is lost, two stories become one. It travels with the boats. And it is believed:
// whoever thinks that the sky fell because of a song stops singing. Some beliefs help and some do harm, so they live and die
// like the animals do. Here there is only what a legend is made of, and how it changes.
import EN from './lang/legends.en.js';
import { DAY, keyOf } from './island.js';

const cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
// which facts are worth a story: [what it is about, good or bad, how strong]
const FACTS = {
  meteor: ['fell', -1, 1],
  volcano: ['hill', -1, 0.8],
  frost: ['cold', -1, 0.7],
  damage: ['storm', -1, 0.6],
  visit: ['visit', 0, 0.8],
  voyage: ['boat', 0, 0.8],
  relic: ['old', 0, 0.5],
  mystery: ['sign', 0, 0.7],
  wonder: ['sign', 0, 0.5],
  festival: ['dance', 1, 0.4],
  discovery: ['gift', 1, 0.35],
  invention: ['gift', 1, 0.12],
  meeting: ['boat', 1, 0.4],
  lost: ['gone', -1, 0.6],
  hunger: ['hunger', -1, 0.9],
  war: ['raid', -1, 0.8],
  ally: ['boat', 1, 0.45],
  empire: ['crown', 0, 0.7],
};
const WHERE = ['hill', 'shore', 'river', 'woods', 'village', 'fog', 'ruins'],
  WHO = ['child', 'giant', 'moon', 'stranger', 'old', 'fish'],
  ACTS = ['build', 'try', 'party', 'boats', 'fire', 'field', 'ruins', 'strangers', 'trees', 'beasts'],
  SOMETIMES = ['night', 'rain', 'snow', 'storm'],
  MOST = 6;

// chance of its own, moved by the dice like the rest
const dice = (m) => {
  m.r4 ??= [(m.s[1] ^ 0x51ab3c7) | 0];
  return () => {
    const s = m.r4;
    s[0] = (s[0] + 0x6d2b79f5) | 0;
    let t = Math.imul(s[0] ^ (s[0] >>> 15), 1 | s[0]);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};
export const loreOf = (m, p) => ((m.lore ??= {})[keyOf(p)] ??= []);
const now = (m, at) =>
  !at ||
  (at === 'night'
    ? m.n % DAY < 6 || m.n % DAY > 20
    : at === 'rain'
      ? m.rain > 0.1
      : at === 'snow'
        ? m.snow > 0.3
        : m.n - m.storm < 3 * DAY);
// how much more, or less, this people does something because of what they believe. 1: no belief about it
export function way(m, p, act) {
  let w = 1;
  for (const l of m.lore?.[keyOf(p)] || [])
    if (l.rule?.act === act && now(m, l.rule.at)) w *= l.rule.never ? 1 - 0.88 * l.faith : 1 + 2.2 * l.faith;
  return cl(w, 0.08, 4);
}
export const did = (p, act, n) => {
  (p.did ??= {})[act] = n;
  (p.times ??= {})[act] = (p.times[act] || 0) + 1;
};
// how unusual it is for them: nobody blames what is done every day
const rare = (m, p, act) => {
  const often = (p.times?.[act] || 0) / Math.max(4, (m.n - p.born) / DAY); // times a day
  return 1 / (1 + often * 14);
};

// ---------- how it is said ----------
const level = (l) => (l.gen < 2 ? 0 : l.gen < 6 ? 1 : 2);
const cap = (s) => s[0].toUpperCase() + s.slice(1);
// What the world writes down, word for word as it always did: the saves keep it, so it must not change. The page tells it
// again with the bricks of its language (telling, below)
const WROTE = {
  why: {
    build: 'It happened because they were building.',
    try: 'It happened because someone was trying new things.',
    party: 'It happened because they were singing.',
    boats: 'It happened because a boat was out.',
    fire: 'It happened because the fire was lit.',
    field: 'It happened because they had dug the ground.',
    ruins: 'It happened because someone had gone into the ruins.',
    strangers: 'It happened because there were strangers.',
    trees: 'It happened because a tree had been cut.',
    beasts: 'It happened because they had followed the animals.',
  },
  never: {
    build: 'Nobody builds{at}.',
    try: 'Nobody tries anything new{at}.',
    party: 'Nobody sings{at}.',
    boats: 'No boat goes out{at}.',
    fire: 'They put out the fires{at}.',
    field: 'Nobody digs{at}.',
    ruins: 'Nobody goes near the ruins{at}.',
    strangers: 'They do not talk to strangers{at}.',
    trees: 'Nobody cuts a tree{at}.',
    beasts: 'Nobody touches the animals{at}.',
  },
  always: {
    build: 'So they build{at}.',
    try: 'So they try something new{at}.',
    party: 'So they sing{at}.',
    boats: 'So a boat goes out{at}.',
    fire: 'So they keep a fire lit{at}.',
    field: 'So they plant something{at}.',
    ruins: 'So someone visits the ruins{at}.',
    strangers: 'So strangers eat first{at}.',
    trees: 'So they clear the woods{at}.',
    beasts: 'So they go hunting{at}.',
  },
};
function written(l) {
  const put = (t) =>
    t
      .replace('{on}', EN.on[l.on])
      .replace('{Who}', cap(EN.who[l.who] || l.who))
      .replace('{who}', EN.who[l.who] || l.who)
      .replace('{n}', l.size)
      .replace('{at}', l.rule?.at ? EN.at[l.rule.at] : '');
  return [
    put(EN.what[l.what][level(l)]),
    l.why ? WROTE.why[l.why] : '',
    l.rule ? put(WROTE[l.rule.never ? 'never' : 'always'][l.rule.act]) : '',
  ]
    .filter(Boolean)
    .join(' ');
}
export function telling(l, W = EN) {
  const who = W.who[l.who] || l.who,
    put = (t) =>
      t
        .replace('{on}', W.on[l.on])
        .replace('{Who}', cap(who))
        .replace('{who}', who)
        .replace('{n}', l.size)
        .replace('{at}', l.rule?.at ? W.at[l.rule.at] : ''),
    // every telling can come out a little different, but the same telling is the same for everyone
    k = [...`${l.what}${l.on}${l.who}${l.size}${l.why}`].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, l.gen * 7),
    one = (a) => a[k % a.length];
  return [
    put(W.what[l.what][level(l)]),
    l.why ? one(W.because).replace('{why}', W.why[l.why]) : '',
    l.rule ? one(W.since).replace('{rule}', put(W[l.rule.never ? 'never' : 'always'][l.rule.act])) : '',
  ]
    .filter(Boolean)
    .join(' ');
}
export const titleOf = (l, W = EN) => W.title[l.what];

// ---------- how it begins ----------
const copy = (l) => ({ ...l, rule: l.rule && { ...l.rule }, path: [...l.path] });
function mark(l, n, c, o = {}) {
  l.path.push({ n, c, ...o });
  if (l.path.length > 14) l.path.splice(1, 1);
}
function born(w, i, p, e, r) {
  const m = i.m,
    [what, sense0, strong] = FACTS[e.k],
    sense = sense0 || (r() < 0.5 ? 1 : -1),
    // what were they doing? Whatever is closest in time weighs more
    recent = ACTS.map((a) => [a, p.did?.[a]])
      .filter(([, n]) => n && m.n - n < 5 * DAY)
      .map(([a, n]) => [a, rare(m, p, a) * (1 - (m.n - n) / (6 * DAY)) * (0.4 + r())]),
    why = recent.length && r() < 0.85 ? recent.sort((a, b) => b[1] - a[1])[0][0] : null,
    at = [m.n % DAY < 6 || m.n % DAY > 20 ? 'night' : '', m.rain > 0.1 ? 'rain' : '', m.snow > 0.3 ? 'snow' : ''].filter(Boolean);
  const l = {
    id: `${i.k}.${m.n}`,
    root: { i: i.k, n: e.n, t: e.t, x: e.x },
    what,
    sense,
    on: WHERE[(r() * WHERE.length) | 0],
    who: WHO[(r() * WHO.length) | 0],
    size: 2 + ((r() * 3) | 0),
    why,
    rule: why ? { act: why, never: sense < 0 ? 1 : 0, at: at.length && r() < 0.4 ? at[(r() * at.length) | 0] : '' } : null,
    faith: cl(0.2 + strong * 0.4 + (p.sky - 0.5) * 0.2),
    strong,
    gen: 0,
    told: 0,
    path: [],
  };
  return l;
}
// ---------- how it changes ----------
function change(l, m, i, others, r) {
  l.gen++;
  if (r() > 0.45) return;
  const e = r(),
    n = m.n;
  if (e < 0.3) {
    const was = l.size;
    l.size = Math.min(999, Math.ceil(l.size * (1.3 + r() * 1.2)));
    mark(l, n, 'n', { was, is: l.size });
  } else if (e < 0.48) {
    // a hero from here, if there is one
    const hero = i.lives.cast().filter((p) => p.kind === 'folk' && p.role),
      who = hero.length && r() < 0.6 ? hero[(r() * hero.length) | 0].name : WHO[(r() * WHO.length) | 0];
    if (who !== l.who) mark(l, n, 'who', { is: who });
    l.who = who;
  } else if (e < 0.6) {
    const on = WHERE[(r() * WHERE.length) | 0];
    if (on !== l.on) mark(l, n, 'on', { is: on });
    l.on = on;
  } else if (e < 0.7) {
    const why = ACTS[(r() * ACTS.length) | 0];
    if (why !== l.why) {
      l.why = why;
      l.rule = { act: why, never: l.sense < 0 ? 1 : 0, at: l.rule?.at || '' };
      mark(l, n, 'why');
    }
  } else if (e < 0.77 && l.why) {
    l.why = null; // the rule stays, and nobody knows what it is for
    mark(l, n, 'lost');
  } else if (e < 0.85 && l.rule) {
    l.rule.at = l.rule.at ? '' : SOMETIMES[(r() * SOMETIMES.length) | 0];
    mark(l, n, 'at');
  } else if (e < 0.9) {
    l.sense = -l.sense;
    if (l.rule) l.rule.never = l.rule.never ? 0 : 1;
    mark(l, n, 'sense');
  } else if (others.length) {
    const o = others[(r() * others.length) | 0];
    if (r() < 0.5) l.what = o.what;
    else if (o.rule) [l.rule, l.why, l.sense] = [{ ...o.rule }, o.why, o.sense];
    l.who = o.who;
    l.faith = Math.max(l.faith, o.faith);
    mark(l, n, 'mix');
    o.faith = 0;
  }
}
// what happens next makes them more sure, or less. Mostly more: it is easy to remember only the times it was true
function weigh(l, sense, done, much) {
  if (!l.rule || !sense) return;
  const d = l.rule.never
    ? sense < 0
      ? done
        ? 0.16
        : 0.02
      : done
        ? -0.07
        : 0.05
    : sense > 0
      ? done
        ? 0.12
        : -0.03
      : done
        ? -0.08
        : 0.1;
  l.faith = cl(l.faith + d * (0.15 + much), 0, 0.97);
}
export function carry(a, b, l, w, how = 'sea') {
  const q = b.m.people;
  if (!q) return null;
  const L = loreOf(b.m, q),
    r = dice(b.m),
    same = L.find((o) => o.id === l.id);
  if (same) {
    if (same.faith < l.faith) Object.assign(same, { faith: (same.faith + l.faith) / 2 });
    return null;
  }
  const c = copy(l);
  c.faith *= 0.5 + r() * 0.4;
  c.gen++;
  c.told = 0;
  mark(c, w.n, how, { is: b.k });
  L.push(c);
  return c;
}
const show = (l) => ({ what: l.what, on: l.on, who: l.who, size: l.size, why: l.why, rule: l.rule && { ...l.rule }, gen: l.gen });
function say(m, k, t, l, id) {
  m.say(k, t, written(l), id);
  m.history.at(-1).lg = show(l);
  m.history.at(-1).lt = k === 'legend' ? (t === titleOf(l) ? 0 : 1) : 2;
  m.loud = m.n;
}

export function lore(w, i) {
  const m = i.m,
    p = m.people;
  if (!p) return;
  const r = dice(m),
    L = loreOf(m, p);
  // what has just happened
  const facts = [];
  for (let k = m.history.length - 1; k >= 0 && m.history[k].n === m.n; k--) facts.push(m.history[k]);
  for (let k = w.visits.tales.length - 1; k >= 0 && w.visits.tales[k].n === m.n; k--)
    if (w.visits.tales[k].i === i.k) facts.push({ ...w.visits.tales[k], k: 'visit' });
  // the hard times have no event of their own
  if (m.n % (4 * DAY) === 0) {
    if (p.was > 9 && p.pop < p.was * 0.72)
      facts.push({ k: 'hunger', n: m.n, t: 'Hard days', x: `From ${Math.round(p.was)} to ${Math.round(p.pop)} in four days.` });
    p.was = p.pop;
  }
  for (const e of facts) {
    const F = FACTS[e.k];
    if (!F) continue;
    for (const l of L) if (l.rule) weigh(l, F[1], m.n - (p.did?.[l.rule.act] ?? -1e9) < 3 * DAY, rare(m, p, l.rule.act));
    if (r() > F[2] * 0.75 || L.some((l) => m.n - l.root.n < 2 * DAY && l.root.i === i.k)) continue;
    const l = born(w, i, p, e, r);
    L.push(l);
    if (!m.loud || m.n - m.loud > 6 * DAY) l.soon = m.n + DAY * (1 + ((r() * 3) | 0));
  }
  if (m.n % DAY) return;
  for (const l of [...L]) {
    if (l.soon && m.n >= l.soon) {
      delete l.soon;
      say(m, 'legend', titleOf(l), l, p.lineage);
    }
    l.faith -= 0.008;
    // a good story is told often. Each time it can come out a little different
    if (r() < 0.16 * (0.35 + l.faith) * (0.6 + Math.min(1, l.size / 30) * 0.6)) {
      l.told++;
      l.faith = cl(l.faith + 0.012, 0, 0.97);
      change(
        l,
        m,
        i,
        L.filter((o) => o !== l && o.faith > 0),
        r,
      );
      const all = i.lives.cast().filter((q) => q.kind === 'folk');
      if (all.length > 1 && r() < 0.16) {
        const a = all[(r() * all.length) | 0],
          b = all[(r() * all.length) | 0];
        if (a !== b) i.lives.note(a, `Told ${b.name} a story: ${titleOf(l)}.`);
      }
    }
    if (l.rule && l.faith > 0.66 && !l.law) {
      l.law = 1;
      if (!m.loud || m.n - m.loud > 4 * DAY) say(m, 'custom', 'A rule nobody wrote', l, p.lineage);
    }
  }
  L.sort((a, b) => b.faith - a.faith);
  while (L.length && (L.length > MOST || L.at(-1).faith < 0.08)) L.pop();
  // the boats carry stories too
  for (const R of w.routes) {
    if (R.a !== i.k || r() > 0.05) continue;
    const j = w.I[R.b];
    if (!j.m.people) continue;
    const [a, b] = r() < 0.5 ? [i, j] : [j, i],
      S = loreOf(a.m, a.m.people);
    if (!S.length) continue;
    const c = carry(a, b, S[(r() * r() * S.length) | 0], w);
    if (c && (!b.m.loud || m.n - b.m.loud > 6 * DAY) && r() < 0.5)
      say(b.m, 'legend', 'A story from across the sea', c, b.m.people.lineage);
  }
}
// whoever finds the houses of those who came before also finds something of what they told
export function dig(w, i, p, o) {
  const S = i.m.lore?.[keyOf(o)];
  if (S?.length) carry(i, i, S[0], w, 'ruins');
}
