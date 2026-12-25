// Every page goes through here: right shape, clean text, then a dress rehearsal on a copy of the world.
// With --new, right after writing a page: anything wrong and it is rejected.
// Without, on the server: a bad page is left out and named, and the world goes on. One mistake must not stop everything.
import { DAY } from '../src/archipelago.js';
import { SEED } from '../src/config.js';
import { read, write } from '../src/save.js';
import { load, worldAt } from './keep.mjs';
import { bad, files, freshDice, nowHour, readAll, sureHour } from './pages.mjs';

globalThis.LOUD = true; // here a broken world must be heard
const errors = [...bad];
const now = nowHour();
const pages = readAll();
if (!process.argv.includes('--new')) {
  for (const e of errors) console.log(`LEFT OUT ${e}`);
  console.log(`${pages.length} valid pages.`);
  process.exit(0);
}
const c = pages.at(-1);
if (!errors.length && c && (c.hour < now + 100 || c.hour > now + 5760)) errors.push(`"hour" must be between ${now + 120} and ${now + 5000}`);
if (!errors.length && c) {
  const keep = load();
  const dice = await freshDice(keep);
  const today = worldAt(sureHour(dice, keep.first), keep, pages.slice(0, -1), dice);
  if (!(today.I[c.island]?.seen >= 0)) errors.push('that island has not been discovered yet');
  else if (c.about && !today.I[c.island].lives.cast().some((p) => p.name === c.about)) errors.push(`${c.about} does not live on that island now`);
  // twice from here to twenty days after the page: with it and without it
  const then = write(today);
  const [withPage, without] = [pages, pages.slice(0, -1)].map((p) => {
    const w = read(then, SEED, p, dice, keep.asks);
    while (w.n < c.hour + 20 * DAY) w.step();
    return w;
  });
  const kinds = (w) => w.I.filter((i) => i.seen >= 0).reduce((a, i) => a + i.m.L.length, 0);
  for (const { m } of withPage.I)
    for (const l of m.L)
      if (!Number.isFinite(l.pop) || Object.values(l.g).some((v) => !Number.isFinite(v))) errors.push(`the world breaks: ${l.name}`);
  if (kinds(withPage) < kinds(without) * 0.45) errors.push('twenty days later, more than half of life is gone');
}

if (errors.length) {
  console.error('REJECTED\n- ' + errors.join('\n- '));
  process.exit(1);
}
console.log(`${pages.length} valid pages. The world holds.`);
