// The memory of the world, written down. A world that lives 240 days in one of ours cannot be lived again from the
// beginning every time someone looks at it, so every few hours all of it is saved, and whoever comes starts from there.
// Going on from a save or never stopping gives the same world: scripts/same-world.mjs checks it at every build.
import { Archipelago, byHour } from './archipelago.js';
import { Island } from './island.js';
import { Lives } from './lives.js';
import { Visits } from './visits.js';
import { island, rnd } from './shape.js';

const KINDS = { Archipelago, Island, Lives, Visits };
const special = (kind, v, id) => ({ $: kind, v, ...(id ? { id } : {}) });

// the pages and the dice are not part of the save: they are read again every time
const given = (o, k) =>
  o instanceof Archipelago && (k === 'cr' || k === 'dice' || k === 'heard' || k === 'asks' || k === 'asked');

export function write(world) {
  // things that are mentioned more than once must stay one thing
  const times = new Map(),
    lands = new Map(world.I.map((i) => [i.geo, i.land ?? i.k]));
  const count = (o) => {
    if (o === null || typeof o !== 'object' || lands.has(o)) return;
    times.set(o, (times.get(o) || 0) + 1);
    if (times.get(o) > 1) return;
    if (o instanceof Map) for (const [k, v] of o) (count(k), count(v));
    else for (const k in o) if (!given(o, k)) count(o[k]);
  };
  count(world);
  const ids = new Map();
  const put = (o) => {
    if (typeof o === 'function') return special('rnd', o.at());
    if (o === undefined) return special('none');
    if (typeof o === 'number' && (!Number.isFinite(o) || Object.is(o, -0)))
      return special('num', Object.is(o, -0) ? '-0' : String(o));
    if (o === null || typeof o !== 'object') return o;
    if (lands.has(o)) return special('land', lands.get(o));
    if (ids.has(o)) return special('same', ids.get(o));
    let id = 0;
    if (times.get(o) > 1) ids.set(o, (id = ids.size + 1));
    if (o instanceof Map)
      return special(
        'Map',
        [...o].map(([k, v]) => [put(k), put(v)]),
        id,
      );
    if (Array.isArray(o)) {
      const a = o.map(put);
      return id ? special('one', a, id) : a;
    }
    const plain = {};
    for (const k in o) if (!given(o, k)) plain[k] = put(o[k]);
    const kind = Object.keys(KINDS).find((k) => o.constructor === KINDS[k]);
    return kind || id ? special(kind || 'one', plain, id) : plain;
  };
  return JSON.stringify({ seed: world.seed, n: world.n, world: put(world) });
}

export function read(text, seed, pages, dice, asks = []) {
  const save = JSON.parse(text),
    ones = [];
  if (save.seed !== seed) throw new Error('another world');
  const fill = (to, from) => {
    if (Array.isArray(from)) for (const v of from) to.push(get(v));
    else for (const k in from) to[k] = get(from[k]);
    return to;
  };
  const get = (o) => {
    if (o === null || typeof o !== 'object') return o;
    if (Array.isArray(o)) return fill([], o);
    if (!('$' in o)) return fill({}, o);
    const { $: kind, v, id } = o;
    if (kind === 'none') return undefined;
    if (kind === 'num') return Number(v);
    if (kind === 'rnd') return rnd(v);
    if (kind === 'land') return land(v);
    if (kind === 'same') return ones[v];
    const to = kind === 'Map' ? new Map() : KINDS[kind] ? Object.create(KINDS[kind].prototype) : Array.isArray(v) ? [] : {};
    if (id) ones[id] = to; // before its content, which may mention it
    if (kind !== 'Map') return fill(to, v);
    for (const [a, b] of v) to.set(get(a), get(b));
    return to;
  };
  const lands = [],
    land = (k) => (lands[k] ??= island(k, seed));
  const world = get(save.world);
  world.cr = pages.filter((c) => c.hour > world.n).sort((a, b) => a.hour - b.hour);
  world.dice = byHour(dice);
  world.asks = asks.filter((a) => a.hour > world.n).sort((a, b) => a.hour - b.hour);
  return world;
}

// one save, from the server
export async function open(file, seed, pages, dice, asks) {
  const a = await fetch(file, { signal: AbortSignal.timeout(20000) });
  if (!a.ok) throw new Error(file);
  return read(await a.text(), seed, pages, dice, asks);
}
