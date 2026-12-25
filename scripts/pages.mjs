// Shared helpers: read the chronicle and the dice, know what time it is in the world.
import { fill, rolls } from '../src/dice.js';
import fs from 'node:fs';
import { hoursNow } from '../src/time.js';
import { fileName, readPage } from './rules.mjs';
export { fileName };

const DIR = new URL('../chronicle/', import.meta.url);
export const DICE = new URL('../dice.json', import.meta.url);
export const files = fs
  .readdirSync(DIR)
  .filter((f) => f.endsWith('.json'))
  .sort();
export const nowHour = () => Math.max(0, Math.floor(hoursNow()));

// what is wrong with the pages, one line each
export const bad = [];
const good = [];
files.forEach((file, i) => {
  const { c, errors } = readPage(fs.readFileSync(new URL(file, DIR), 'utf8'), file, i, good.at(-1)?.hour ?? -1);
  if (errors.length) bad.push(...errors);
  else good.push(c);
});
export const readAll = () => [...good];

// the last hour that is certain: no roll of the dice before it is still missing from this copy
// `from`: the oldest save still kept. The rolls before it are forgotten on purpose, and that is not a gap
export const sureHour = (dice, from = 0) => {
  const have = new Set(dice.map((d) => d.hour)),
    gap = rolls(Date.now()).find((r) => r.hour > from && !have.has(r.hour));
  return Math.min(nowHour(), gap ? gap.hour - 1 : Infinity);
};
// the first rolls are in dice.json, the ones after in the memory of the world (scripts/keep.mjs)
export const readDice = (more = []) => {
  let dice = [];
  try {
    dice = JSON.parse(fs.readFileSync(DICE, 'utf8'));
  } catch {}
  dice = [...new Map([...dice, ...more].map((d) => [d.hour, d])).values()].sort((a, b) => a.hour - b.hour);
  let last = 0;
  return dice.filter((d) => Number.isInteger(d?.hour) && d.hour > last && /^[0-9a-f]{64}$/.test(d.roll) && (last = d.hour));
};
// The same, with the rolls nobody has written down yet: the memory can be days old. Without network, what there is
export const freshDice = async (keep) => {
  const dice = readDice(keep.dice),
    have = new Set(dice.map((d) => d.hour));
  await fill(
    rolls(Date.now()).filter((r) => r.hour > keep.first && !have.has(r.hour)),
    ({ hour, roll }) => dice.push({ hour, roll }),
  );
  return dice.sort((a, b) => a.hour - b.hour);
};
