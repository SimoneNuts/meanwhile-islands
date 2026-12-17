// The archipelago: islands that live on their own, until someone takes to the sea.
import { Island, DAY, The, the, keyOf } from './island.js';
import { berth, island, position, rnd } from './shape.js';
import { Lives } from './lives.js';
import { Visits } from './visits.js';
import { FIND_FROM, FORGET_FROM, LORE_FROM, OPEN_FROM, TIES_FROM } from './config.js';
import { KNOWN, MOST, forget } from './forget.js';
import { find } from './found.js';
import { nudge, ties } from './ties.js';
import { wonder } from './wonders.js';
import { loreOf, lore, carry } from './legends.js';
export { DAY };
const LOOK = { thing: 'c', color: 'col', floors: 'h', top: 'top', extra: 'extra', width: 'wide', hue: 'hue' },
  pick = (o = {}) => Object.fromEntries(Object.entries(o).map(([k, v]) => [LOOK[k], v]));
// Nobody is there to restart this world. If something breaks, it breaks for that hour only, and the same way for everyone
const alive = (f) => {
  try {
    f();
  } catch (e) {
    if (globalThis.LOUD) throw e;
  }
};
// hour -> eight whole numbers
export const byHour = (dice) =>
  new Map(dice.map((d) => [d.hour, Array.from({ length: 8 }, (_, i) => parseInt(d.roll.slice(i * 8, i * 8 + 8), 16) | 0)]));
export class Archipelago {
  // `asks`: what keepers have asked for, each with its hour (see found and leaving)
  constructor(seed, chronicle = [], dice = [], asks = []) {
    this.seed = seed;
    this.n = 0;
    this.I = [];
    this.dice = byHour(dice);
    this.salt = seed;
    this.quiet = 0; // rolls since the last page
    this.sights = []; // whales, lights, fog: everything that has been seen so far
    this.told = [];
    this.routes = [];
    this.phenomena = [];
    this.r = rnd((seed * 977) | 0);
    this.recent = []; // names in use
    this.cr = [...chronicle].sort((a, b) => a.hour - b.hour);
    this.asks = [...asks].sort((a, b) => a.hour - b.hour);
    for (let k = 0; k < 4; k++) this.addIsland();
    this.I[0].seen = 0;
    this.visits = new Visits(this, seed);
  }
  addIsland() {
    if (this.open) return void this.I.push({ k: this.I.length, seen: -1, ...this.raise(this.I.length) });
    const k = this.I.length,
      geo = island(k, this.seed),
      m = new Island(k ? (Math.imul(this.seed, 1009) + k * 433) | 0 : this.seed, geo);
    m.salt = this.salt;
    const lives = new Lives(m, k, this.seed, this.recent);
    lives.step();
    while (m.n < this.n) {
      const v = this.dice.get(m.n + 1);
      if (v) {
        m.stir(v);
        lives.r.stir(Math.imul(v[5], k * 2 + 1));
      }
      m.step();
      lives.step();
    }
    const [x, y] = position(k, this.seed);
    this.I.push({ k, geo, m, lives, x, y, seen: -1 });
  }
  step() {
    this.n++;
    const dt = 1 / DAY,
      v = this.dice.get(this.n);
    if (v) this.roll(v);
    while (this.asks.length && this.asks[0].hour <= this.n) {
      const a = this.asks.shift();
      alive(() => this.ask(a));
    }
    for (const i of this.I) alive(() => i.m.step());
    while (this.cr.length && this.cr[0].hour <= this.n) {
      const c = this.cr.shift();
      try {
        this.apply(c);
      } catch {} // a page that does not fit is a page that did not happen
      this.quiet = 0;
    }
    if (v && this.quiet > 8 && v[7] % 4 === 0) this.wonder(rnd(v[6]));
    this.phenomena = this.phenomena.filter((f) => this.n < f.a);
    const vis = this.I.filter((i) => i.seen >= 0).length,
      wild = this.I.filter((i) => i.seen >= 0 && !i.keeper).length,
      waiting = this.I.filter((i) => i.seen < 0 && i.keeper).length; // more islands out there, more chances to run into one
    for (const a of this.I) {
      if (a.seen < 0) {
        if (a.keeper) alive(() => this.appear(a, dt));
        continue;
      }
      const p = a.m.people;
      if (!p || !p.knows.boats) continue;
      const e = (this.n - p.knows.boats) / DAY,
        d = (b) => Math.sqrt((a.x - b.x) * (a.x - b.x) + (a.y - b.y) * (a.y - b.y));
      if (
        this.n < FIND_FROM &&
        e > 3 &&
        (this.n < FORGET_FROM || wild < KNOWN || vis < this.I.length) &&
        this.r() <
          (a.m.way(p, 'boats') * ((0.05 + Math.min(0.1, p.pop * 0.0018)) * dt * 1.5 * (1 + Math.min(7, waiting)))) /
            (vis * vis * 0.62)
      ) {
        const b = this.I.filter((b) => b.seen < 0 && (b.keeper || wild < KNOWN || this.n < FORGET_FROM)).sort(
          (u, v) => d(u) - d(v),
        )[0];
        if (b && d(b) < 2600 + e * 25) {
          b.seen = this.n;
          b.from = a.k;
          this.routes.push({ a: a.k, b: b.k, n: this.n });
          a.lives.sail();
          a.m.did(p, 'boats');
          const q = b.m.people,
            g = b.m.L.some((l) => l.g.land > 0.5 && l.g.size > 0.6);
          b.m.say(
            'voyage',
            q
              ? 'Someone is already here'
              : g
                ? 'An island full of giants'
                : b.m.peoples.length
                  ? 'An island of empty houses'
                  : 'Another island',
            q
              ? `${The(p.name)} landed. ${The(q.name)} watched them from the shore.`
              : g
                ? `${The(p.name)} stayed in the boat and watched.`
                : b.m.peoples.length
                  ? `${The(p.name)} walk between open doors. Who was here before?`
                  : `${The(p.name)} pulled the boat ashore. No one was waiting for them.`,
            0,
          );
          b.last = this.n;
          const free = (seen) => this.I.filter((i) => !i.keeper && (seen || i.seen < 0)).length;
          while (free() < 3 && (this.n < FORGET_FROM || free(true) < MOST)) this.addIsland();
        }
      }
      for (const R of this.routes) {
        if (R.a !== a.k && R.b !== a.k) continue;
        const b = this.I[R.a === a.k ? R.b : R.a],
          q = b.m.people;
        if (!q) {
          if (p.pop > 20 && b.m.dust < 0.3 && this.r() < 0.03 * dt * a.m.way(p, 'boats')) this.settle(a, b, p);
        } else if (this.r() < 0.035 * dt * b.m.way(q, 'strangers')) {
          const k = Object.keys(p.knows).find((k) => !q.knows[k] && k !== 'crossing' && k !== 'boats');
          if (k) {
            q.knows[k] = this.n;
            b.m.taught(q, p, a.m.craft?.[keyOf(p)]);
            b.m.discover(q, k, 1);
            b.m.did(q, 'strangers');
            if (this.n >= TIES_FROM) nudge(this, a, b, 0.06);
            b.m.say(
              'meeting',
              'A lesson from across the sea',
              `${The(p.name)} showed ${the(q.name)} ${{ fire: 'fire', tools: 'their tools', tent: 'how to pitch a tent', hut: 'how to build a house', field: 'how to grow food', orchard: 'how to plant an orchard', lanterns: 'lanterns', mill: 'how a mill works', masonry: 'how to build with stone', writing: 'their marks', market: 'what a market is', tower: 'how to count time', lighthouse: 'how to light the coast', festival: 'how to throw a party', stars: 'the stars', flight: 'how to fly', rocket: 'where they are looking' }[k]}.`,
              q.lineage,
            );
          } else if (p.power + q.power > 14 && this.r() < 0.03) {
            b.m.say(
              'damage',
              'The boats no longer wave',
              `Something broke between ${the(p.name)} and ${the(q.name)}.`,
              q.lineage,
            );
            b.m.damage(0.35);
            a.m.damage(0.25);
            if (this.n >= TIES_FROM) nudge(this, a, b, -0.4);
          }
        }
      }
    }
    if (this.n >= FIND_FROM) alive(() => find(this));
    for (const i of this.I) alive(() => i.lives.step());
    alive(() => this.visits.step());
    if (this.n >= LORE_FROM) for (const i of this.I) alive(() => lore(this, i));
    if (this.n >= TIES_FROM && this.n % DAY === 12) alive(() => ties(this));
    if (this.n >= FORGET_FROM && this.n % DAY === 0) {
      this.fog();
      forget(this);
    }
  }
  // An island where nobody lives and nobody lands any more is lost again: the fog closes, and no one remembers the way.
  // It goes on without being seen. If it stays lost for very long, what comes out of the fog is another island.
  fog() {
    for (const i of this.I) {
      if (!i.k) continue;
      if (i.keeper) {
        // an island that has a keeper is never forgotten. Unless the keeper lets it go
        i.last = this.n;
        if (i.keeper.gone && this.r() < 0.004) this.leaving(i);
        continue;
      }
      const guests = this.visits.visitors.some((v) => v.i === i.k && v.to > this.n);
      if (i.m.people || guests) i.last = this.n;
      const alone = (this.n - (i.last ?? this.n)) / DAY;
      i.last ??= this.n;
      if (i.seen >= 0 && alone > 40 && this.r() < 0.05) {
        const R = this.routes.find((r) => r.a === i.k || r.b === i.k),
          o = R && this.I[R.a === i.k ? R.b : R.a];
        i.seen = -1;
        this.routes = this.routes.filter((r) => r.a !== i.k && r.b !== i.k);
        if (o?.seen >= 0 && o.m.people)
          o.m.say(
            'lost',
            'Nobody remembers the way',
            `There was another island, the old ones say. The last boat that went looking for it came back with nothing but fog.`,
          );
      } else if (i.seen < 0 && alone > 140 && !this.next(i) && this.r() < 0.01) this.renew(i);
    }
  }
  next(i) {
    return this.visits.next.some((e) => e.i === i.k);
  }
  // an island nobody has seen yet: which one, and where, nobody could have known. It is as old as it can be, up to 150 days
  raise(k, born, from = Math.max(0, this.n - 150 * DAY)) {
    const land = 1000 + ((this.r() * 1e9) | 0),
      geo = island(land, this.seed),
      m = new Island((this.r() * 4294967296) | 0, geo, from),
      lives = new Lives(m, k, (this.r() * 1e9) | 0, this.recent),
      [x, y] = berth(
        this.r,
        this.I.filter((i) => i.k !== k).map((i) => [i.x, i.y]),
      );
    m.salt = this.salt;
    if (born !== undefined) lives.born = born;
    lives.step();
    while (m.n < this.n) {
      m.step();
      lives.step();
    }
    return { geo, land, m, lives, x, y, last: this.n };
  }
  renew(i, gen = (i.gen || 0) + 1) {
    Object.assign(i, this.raise(i.k, i.lives.born ?? i.lives.all.length), gen ? { gen } : {});
  }
  // ---------- keepers ----------
  // Someone asked for an island. Nobody chooses which one: where it is, what it looks like and who will live there come
  // from the dice. It begins as everything began, a bare rock with a few fish, and only its keeper knows that it is there.
  ask(a) {
    const mine = this.I.find((i) => i.keeper?.id === a.id);
    if (a.do === 'found' && !mine) {
      const old = this.I.find((i) => i.free && i.seen < 0 && !i.keeper && !this.next(i)),
        i = old || { k: this.I.length };
      Object.assign(i, this.raise(i.k, old && (i.lives.born ?? i.lives.all.length), this.n), {
        seen: -1,
        free: 0,
        keeper: { id: a.id, name: a.name, from: this.n },
      });
      if (old) i.gen = (i.gen || 0) + 1;
      else this.I.push(i);
    } else if (mine) {
      if (a.do === 'leave') mine.keeper.gone = this.n;
      if (a.do === 'stay') delete mine.keeper.gone;
      if (a.do === 'name') mine.keeper.name = a.name;
    }
  }
  // Or it goes the other way round: nobody has found them, and one day they are the ones who arrive
  appear(a, dt) {
    const p = a.m.people;
    if (!p?.knows.boats || this.n - p.knows.boats < 3 * DAY || this.r() > 0.04 * dt * a.m.way(p, 'boats')) return;
    const d = (o) => (o.x - a.x) * (o.x - a.x) + (o.y - a.y) * (o.y - a.y),
      b = this.I.filter((o) => o.seen >= 0).sort((u, v) => d(u) - d(v))[0],
      q = b.m.people;
    a.seen = this.n;
    a.from = b.k;
    a.keeper.first = 1; // they came out by themselves
    this.routes.push({ a: a.k, b: b.k, n: this.n });
    a.lives.sail();
    a.m.say('voyage', 'There is someone else', `${The(p.name)} always thought they were alone. They are not.`, p.lineage);
    b.m.say(
      'voyage',
      'A sail out of the fog',
      q
        ? `${The(p.name)} landed, from an island nobody had ever heard of. ${The(q.name)} did not know what to say.`
        : `${The(p.name)} landed, from an island nobody had ever heard of. There was no one to tell.`,
      0,
    );
  }
  // The keeper let it go. How it ends, nobody decided: whoever lives there tries to get away, and takes along what they know.
  leaving(i) {
    const d = (o) => (o.x - i.x) * (o.x - i.x) + (o.y - i.y) * (o.y - i.y),
      p = i.m.people,
      near = this.I.filter((o) => o !== i && o.seen >= 0).sort((a, b) => d(a) - d(b)),
      away = p?.knows.boats ? near.find((o) => !o.m.people) || near[0] : null,
      how = (this.r() * 3) | 0;
    if (away && i.seen >= 0) {
      const q = away.m.people;
      if (!q) this.settle(i, away, p);
      else {
        for (const k in p.knows) q.knows[k] ??= this.n;
        away.m.taught(q, p, i.m.craft?.[keyOf(p)]);
        away.m.say(
          'people',
          'Boats full of people',
          `${The(p.name)} came with everything they could carry. ${The(q.name)} made room. They know things now that nobody here knew.`,
          q.lineage,
        );
      }
    }
    if (i.seen >= 0)
      (away || this.I[0]).m.say(
        'lost',
        ['The sea took it back', 'Nobody remembers the way', 'The hill opened'][how],
        [
          'There was an island. The water rose a little every day, and one morning there was only water.',
          'There was an island. The fog closed on it, and the boats that went to look came back with nothing.',
          'There was an island. The smoke was seen from everywhere, for days. Then the sea was flat again.',
        ][how],
      );
    this.routes = this.routes.filter((r) => r.a !== i.k && r.b !== i.k);
    for (const v of this.visits.visitors) if (v.i === i.k && v.to > this.n) v.to = this.n;
    delete i.keeper;
    i.seen = -1;
    i.free = 1;
    this.renew(i);
  }
  settle(a, b, p) {
    const l = a.m.L.find((o) => o.id === p.lineage);
    if (!l) return;
    b.lives.guest = a.lives.leave();
    const m = b.m,
      g = { ...l.g, hue: (l.g.hue + 0.1 + this.r() * 0.15) % 1, ears: Math.min(1, l.g.ears * (0.8 + this.r() * 0.5)) },
      n = m.lineage(g, 9, -1),
      c = m.geo.H.slice().sort((u, v) => (u[3] % 7) - (v[3] % 7))[(this.r() * Math.min(8, m.geo.H.length)) | 0];
    const S = {};
    for (const k of ['fire', 'tools', 'tent', 'boats', 'field']) if (p.knows[k]) S[k] = this.n;
    const q = {
      lineage: n.id,
      name: n.name,
      alive: true,
      born: this.n,
      pop: 7,
      knows: S,
      x: c[0],
      y: c[1],
      side: c[2],
      sea: this.r(),
      soil: this.r(),
      sky: this.r(),
      roof: (this.r() * 4) | 0,
      festivals: 0,
      max: 7,
    };
    m.peoples.push(q);
    m.heirs(q, a.m.craft?.[keyOf(p)]);
    if (this.n >= LORE_FROM) for (const l of loreOf(a.m, p).slice(0, 3)) carry(a, b, l, this);
    p.pop -= 6;
    m.B.push(
      { k: 'fire', x: q.x, y: q.y, b: this.n, d: 1, p: q.lineage },
      { k: 'dock', x: m.geo.dock[0], y: m.geo.dock[1], b: this.n, d: DAY * 2, p: q.lineage },
    );
    m.say(
      'people',
      'Some of them stayed',
      `They were ${the(p.name)}. After a few seasons they began to call themselves ${the(n.name)}.`,
      n.id,
    );
  }
  // Once an hour of ours a number that nobody could know falls into the world, and all its random numbers go another way.
  // No roll, no problem: everything goes on with the last one.
  roll(v) {
    this.quiet++;
    // the first roll also decides which substances react with which, once and for all
    if (!this.rolled) {
      this.rolled = 1;
      this.salt = v[0];
      for (const { m } of this.I) m.salt = this.salt;
    }
    this.r.stir(v[6]);
    // and from the first roll after this hour the fog hides something for real: before, the other islands came from the seed
    if (!this.open && this.n >= OPEN_FROM) {
      this.open = 1;
      for (const i of this.I) if (i.seen < 0) this.renew(i, 0);
    }
    this.visits.r.stir(v[7]);
    for (const { k, m, lives } of this.I) {
      m.stir(v);
      lives.r.stir(Math.imul(v[5], k * 2 + 1));
      if (this.I[k].seen >= 0) m.hope();
    }
  }
  // no page for more than a week: the world writes its own
  wonder(r) {
    const known = this.I.filter((i) => i.seen >= 0),
      i = known[(r() * known.length) | 0],
      o = wonder(
        r,
        i.m,
        this.told,
        this.phenomena.some((f) => f.island === i.k),
      );
    if (!o) return;
    if (o.genes) {
      o.name = i.m.makeName({ brain: 0, hand: 0, diet: 0, armor: 0, fur: 0, ...o.genes });
      o.text = o.text.replace('{name}', o.name);
    }
    this.apply({ ...o, island: i.k }, 'wonder');
  }
  // a page written by the AI enters the world
  apply(c, kind = 'mystery') {
    const i = this.I[c.island] || this.I[0],
      m = i.m;
    i.lives.about = c.about || null;
    if (c.type === 'phenomenon') {
      const f = { ...c, from: this.n, a: this.n + c.days * DAY };
      this.phenomena.push(f);
      this.sights.push(f);
      m.say(kind, c.title, c.text);
    } else if (c.type === 'creature') {
      const l = m.lineage(
        { brain: 0.2, hand: 0.1, soc: 0.4, armor: 0, neck: 0, tail: 0.5, ears: 0.3, fur: 0.3, pat: 0.3, ...c.genes },
        14,
        -1,
      );
      if (c.name && !m.names.includes(c.name)) l.name = c.name;
      l.ai = kind === 'mystery' ? 1 : 2;
      m.say(kind, c.title, c.text, l.id);
    } else if (c.type === 'material') {
      m.arrives(c.name.toLowerCase(), c.color, c.matter);
      m.say(kind, c.title, c.text);
    } else if (c.type === 'invention') {
      const p = m.people;
      if (p) {
        const v = { t: c.title, x: c.text, ref: c.title.toLowerCase(), c: 'ai', m: 'ai', force: 1, comfort: 1, ...pick(c.look) };
        p.inventions = p.inventions || [];
        p.inventions.push(v);
        p.power = (p.power || 0) + 1;
        m.place(p, 'invention', DAY * 3, v);
      }
      m.say(kind, c.title, c.text);
    } else m.say(kind, c.title, c.text);
  }
  // `too`: islands that only whoever is looking knows about
  events(too = []) {
    const o = [];
    for (const i of this.I)
      if (i.seen >= 0 || too.includes(i)) {
        for (const e of i.m.history) o.push({ ...e, i: i.k, who: i.lives.who.get(e) });
        for (const e of i.lives.tales) o.push({ ...e, i: i.k });
      }
    o.push(...this.visits.tales);
    return o.sort((a, b) => a.n - b.n);
  }
}
