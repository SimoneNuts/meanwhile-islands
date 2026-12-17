// A world that remembers everything gets heavier every day, and one day it cannot move. So it forgets, as we do:
// the last weeks are clear, of the years before only what mattered is left, and the names of those who are missed.
// What falls out of here is still told in history/, written once a day.
const DAY = 24;
export const GREAT = ['people', 'ruins', 'end', 'voyage', 'meteor', 'mystery', 'visit', 'beginning', 'empire'];
export const MOST = 14, // islands in this sea. When one is lost for long enough, what comes out of the fog is another one
  KNOWN = 9; // and how many can be known at the same time

// nobody looks after this world: if a number ever goes mad, whatever carries it is gone, and the rest goes on
const sound = (o) => Object.values(o).every((v) => typeof v !== 'number' || Number.isFinite(v));

export function forget(w) {
  const n = w.n,
    fresh = (t, days) => n - t < days * DAY,
    some = (a, days, most, great = () => false, few = 0) => {
      const near = a.filter((e) => fresh(e.n, days)).slice(-most),
        old = few ? a.filter((e) => !near.includes(e) && great(e)) : [],
        far = old.length > few ? [...old.slice(0, 3), ...old.slice(3 - few)] : old; // and how it all started
      return near.length + far.length === a.length ? a : [...far, ...near];
    };
  for (const i of w.I) {
    const { m, lives } = i;
    m.L = m.L.filter((l) => sound(l) && sound(l.g));
    for (const k of ['dust', 'snow', 'moss', 'fern', 'tree', 'flow', 'air', 'T']) if (!Number.isFinite(m[k])) m[k] = 0;
    m.history = some(m.history, 45, 70, (e) => GREAT.includes(e.k), 24);
    lives.next = m.history.length;
    for (const e of lives.who.keys()) if (!m.history.includes(e)) lives.who.delete(e);
    lives.tales = some(lives.tales, 45, 40);
    // whoever is alive, and the last ones who are gone
    lives.born ??= lives.all.length;
    const gone = lives.all.filter((p) => p.end);
    if (gone.length > 24) {
      const old = new Set(gone.slice(0, -24));
      lives.all = lives.all.filter((p) => !old.has(p));
    }
    for (const p of lives.all) if (p.diary.length > 40) p.diary = [p.diary[0], ...p.diary.slice(-39)];
    // after long enough, the grass has closed over the ruins
    m.B = m.B.filter((b) => !b.r || fresh(b.r, 160));
    const past = m.peoples.filter((p) => !p.alive);
    if (past.length > 4) {
      const old = past.slice(0, -4).filter((p) => !m.B.some((b) => b.p === p.lineage));
      m.peoples = m.peoples.filter((p) => !old.includes(p));
    }
    for (const p of m.peoples) if (p.inventions?.length > 12) p.inventions = p.inventions.slice(p.alive ? -12 : -4);
    if (m.lore) {
      const keys = new Set(m.peoples.map((p) => `${p.lineage}.${p.born}`));
      for (const k in m.lore) if (!keys.has(k)) delete m.lore[k];
    }
    if (m.craft) {
      const keys = new Set(m.peoples.map((p) => `${p.lineage}.${p.born}`));
      for (const k in m.craft) if (!keys.has(k)) delete m.craft[k];
      for (const p of m.peoples) {
        const c = m.craft[`${p.lineage}.${p.born}`];
        if (!c) continue;
        if (!p.alive && c.seen.length) {
          c.seen = [];
          c.things = c.things.filter((t) => t.word).slice(-16);
        }
        if (c.words.length > 300) c.words = c.words.slice(-260);
      }
    }
    if (m.dead.length > 24) m.dead = m.dead.slice(-24);
    if (m.names.length > 160) m.names = m.names.slice(-120);
  }
  const V = w.visits;
  V.tales = some(V.tales, 60, 30);
  // a visitor of long ago keeps its place in the list, and little else
  V.visitors = V.visitors.map((v) =>
    v.faded || v.to > n || fresh(v.to, 90)
      ? v
      : v.ally
        ? { ...v, log: [], faded: 1 }
        : { id: v.id, name: v.name, i: v.i, from: v.from, to: v.to, log: [], gifts: [], faded: 1 },
  );
  for (const k in V.space) if (V.space[k].lost && !fresh(V.space[k].lost, 100)) delete V.space[k];
  if (w.told.length > 120) w.told = w.told.slice(-90);
  if (w.sights.length > 16) w.sights = w.sights.slice(-12);
}
