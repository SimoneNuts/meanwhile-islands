// Shared helpers: read the chronicle and the dice, know what time it is in the world.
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

export const readDice = () => {
  let dice = [];
  try {
    dice = JSON.parse(fs.readFileSync(DICE, 'utf8'));
  } catch {}
  let last = 0;
  return dice.filter((d) => Number.isInteger(d?.hour) && d.hour > last && /^[0-9a-f]{64}$/.test(d.roll) && (last = d.hour));
};
