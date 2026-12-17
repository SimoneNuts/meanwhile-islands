// What nobody can work out in advance: the rolls of the dice and the pages. They come with the page and, if they can,
// fresh from the server, because a tab left open would otherwise never hear about tomorrow.
import CR, { DICE } from './chronicle.js';

export let pages = CR,
  dice = DICE,
  outdated = false; // has the page itself changed while this one was open?
const hours = (a) => a.map((o) => o.hour).join();
export async function listen() {
  try {
    const a = await fetch(`news.json?${Math.random()}`, { cache: 'no-store', signal: AbortSignal.timeout(4000) });
    if (!a.ok) return;
    const o = await a.json();
    outdated = !!o.build && o.build !== BUILD;
    if (!Array.isArray(o.pages) || !Array.isArray(o.dice) || o.dice.length < dice.length) return; // older than ours
    pages = o.pages;
    dice = o.dice;
  } catch {} // the world goes on with what it already knows
}
// tells a world that is already running. False if it has gone past something it did not know
export function tell(world, byHour) {
  const before = hours([...world.dice.keys()].filter((h) => h <= world.n).map((hour) => ({ hour }))),
    known = hours(world.heard.filter((c) => c.hour <= world.n));
  world.dice = byHour(dice);
  world.cr = pages.filter((c) => c.hour > world.n).sort((a, b) => a.hour - b.hour);
  world.heard = pages;
  return before === hours(dice.filter((d) => d.hour <= world.n)) && known === hours(pages.filter((c) => c.hour <= world.n));
}
