// What nobody can work out in advance: the rolls of the dice, the pages, and where the saves are. They come with the page
// and, if they can, fresh from the server. The latest rolls are not even there: those are read where they are made.
import CR, { DICE } from './chronicle.js';
import { fill, rolls } from './dice.js';
import { wall } from './time.js';

export let pages = CR,
  dice = DICE,
  save = SAVES.save, // the latest one: { n, file }
  past = SAVES.past, // the ones before, from the oldest
  first = SAVES.first, // the oldest hour that can still be visited. Before it there are only stories
  outdated = false; // has the page itself changed while this one was open?
const mine = new Map(), // the rolls this page has read by itself
  last = (a) => a.at(-1)?.hour ?? 0;
let newest = last(DICE);
const merge = (a) => [...new Map([...mine.values(), ...a].map((d) => [d.hour, d])).values()].sort((x, y) => x.hour - y.hour);
const missing = () => {
  const have = new Set(dice.map((d) => d.hour));
  return rolls(wall()).filter((r) => r.hour > first && !have.has(r.hour));
};
export const late = () => missing().length > 0;
// `clock`: what hour it is has to be known before asking for the dice
export async function listen(clock) {
  await Promise.all([clock, news()]);
  await fill(missing(), ({ hour, roll }) => mine.set(hour, { hour, roll }));
  dice = merge(dice);
}
async function news() {
  try {
    const a = await fetch(`news.json?${Math.random()}`, { cache: 'no-store', signal: AbortSignal.timeout(4000) });
    if (!a.ok) return;
    const o = await a.json();
    if (!Array.isArray(o.pages) || !Array.isArray(o.dice) || last(o.dice) < newest) return; // older than ours
    outdated = !!o.build && o.build !== BUILD;
    ({ pages, dice, save = null, past = [], first = 0 } = o);
    newest = last(dice);
    dice = merge(dice);
  } catch {} // the world goes on with what it already knows
}
// tells a world that is already running. False if it has gone past something it did not know
export function tell(world, byHour, since) {
  const from = Math.max(since, first),
    hours = (a) => a.filter((h) => h > from && h <= world.n).join(),
    before = hours([...world.dice.keys()]) + '|' + hours(world.heard.map((c) => c.hour));
  world.dice = byHour(dice);
  world.cr = pages.filter((c) => c.hour > world.n).sort((a, b) => a.hour - b.hour);
  world.heard = pages;
  return before === hours(dice.map((d) => d.hour)) + '|' + hours(pages.map((c) => c.hour));
}
