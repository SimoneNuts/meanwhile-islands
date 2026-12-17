// Every page goes through here: right shape, clean text, then a dress rehearsal on a copy of the world.
// With --new, right after writing a page: anything wrong and it is rejected.
// Without, on the server: a bad page is left out and named, and the world goes on. One mistake must not stop everything.
import { Archipelago, DAY } from '../src/archipelago.js';
import { SEED } from '../src/config.js';
import { bad, files, nowHour, readAll, readDice } from './pages.mjs';

const errors = [...bad];
const now = nowHour();
const pages = readAll();
const dice = readDice();
if (!process.argv.includes('--new')) {
  for (const e of errors) console.log(`LEFT OUT ${e}`);
  console.log(`${pages.length} valid pages, ${dice.length} rolls.`);
  process.exit(0);
}
if (!errors.length && pages.length === files.length && pages.length) {
  const c = pages.at(-1);
  if (c.hour < now + 12 || c.hour > now + 240) errors.push(`"hour" must be between ${now + 12} and ${now + 240}`);
}
if (!errors.length && pages.length) {
  const end = Math.max(pages.at(-1).hour, now) + 20 * DAY;
  const withPage = new Archipelago(SEED, pages, dice);
  const without = new Archipelago(SEED, pages.slice(0, -1), dice);
  const kinds = (w) => w.I.filter((i) => i.seen >= 0).reduce((a, i) => a + i.m.L.length, 0);
  while (withPage.n < end) {
    withPage.step();
    without.step();
  }
  const last = pages.at(-1);
  if (last.about) {
    const today = new Archipelago(SEED, pages.slice(0, -1), dice);
    while (today.n < now) today.step();
    if (!today.I[last.island]?.lives.cast().some((p) => p.name === last.about)) errors.push(`${last.about} does not live on that island now`);
  }
  if (!(pages.at(-1).island in withPage.I && withPage.I[pages.at(-1).island].seen >= 0)) errors.push('that island has not been discovered yet');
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
