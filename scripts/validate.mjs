// Every page goes through here: right shape, clean text, then a dress rehearsal on a copy of the world.
// Use --new right after writing a page: it also checks that the page enters in the near future.
import { Archipelago, DAY } from '../src/archipelago.js';
import { SEED } from '../src/config.js';
import { files, fileName, nowHour, raw } from './pages.mjs';

const GENES = ['size', 'land', 'diet', 'brain', 'hand', 'soc', 'fur', 'neck', 'tail', 'ears', 'armor', 'hue', 'pat'];
const SHAPES = ['whale', 'stones', 'lights', 'ring', 'lanterns', 'fog'];
const THINGS = ['tower', 'wheel', 'bell', 'dome', 'machine', 'fountain', 'staircase', 'arch', 'organ', 'mirror', 'garden', 'well', 'loom', 'nest', 'beacon'];
const EXTRA = { phenomenon: ['shape', 'color', 'days'], creature: ['name', 'genes'], invention: ['look'], custom: [] };
const LOOK = { floors: [1, 3], top: [0, 5], extra: [0, 5], width: [0.7, 1.2], hue: [0, 1] };

const errors = [];
const check = (ok, file, message) => ok || errors.push(`${file}: ${message}`);
const num = (v, a, b) => typeof v === 'number' && Number.isFinite(v) && v >= a && v <= b;
const text = (s, a, b) => typeof s === 'string' && s.length >= a && s.length <= b && !/[<>{}\\]|https?:|www\.|@/.test(s);
const color = (s) => /^#[0-9a-f]{6}$/i.test(s);
const isNew = process.argv.includes('--new');
const now = nowHour();
const pages = [];
let previous = -1;

files.forEach((file, i) => {
  const ok = (condition, message) => check(condition, file, message);
  const source = raw(file);
  ok(source.length < 1600, 'too long');
  let c;
  try {
    c = JSON.parse(source);
  } catch {
    errors.push(`${file}: not valid JSON`);
    return;
  }
  ok(file === fileName(i + 1), 'wrong number in the file name');
  ok(Number.isInteger(c.hour) && c.hour > previous, '"hour" must be a whole number, later than the previous page');
  previous = c.hour;
  ok(Number.isInteger(c.island) && c.island >= 0 && c.island < 500, '"island" is not valid');
  ok(Object.hasOwn(EXTRA, c.type), '"type" is not valid');
  ok(text(c.title, 3, 48), '"title" must be 3-48 plain characters');
  ok(text(c.text, 10, 190), '"text" must be 10-190 plain characters');
  const allowed = ['hour', 'island', 'type', 'title', 'text', 'about', ...(EXTRA[c.type] || [])];
  for (const k of Object.keys(c)) ok(allowed.includes(k), `unknown field "${k}"`);

  ok(c.about === undefined || /^[A-Z][a-z]{1,11}$/.test(c.about), '"about" must be the name of one inhabitant');

  if (c.type === 'phenomenon') {
    ok(SHAPES.includes(c.shape), '"shape" is not valid');
    ok(color(c.color), '"color" must be #rrggbb');
    ok(num(c.days, 1, 120), '"days" must be 1-120');
  }
  if (c.type === 'creature') {
    const g = c.genes || {};
    ok(/^[A-Z][a-z]{2,15}$/.test(c.name || ''), '"name" must be one capitalised word');
    for (const k of Object.keys(g)) ok(GENES.includes(k) && num(g[k], 0, 1), `gene "${k}" is not valid`);
    for (const k of ['size', 'land', 'diet', 'hue']) ok(num(g[k], 0, 1), `gene "${k}" is missing`);
    ok(!(g.diet > 0.6 && g.size > 0.7), 'too dangerous for the others');
  }
  if (c.type === 'invention') {
    const v = c.look || {};
    ok(THINGS.includes(v.thing), '"look.thing" is not valid');
    ok(color(v.color), '"look.color" must be #rrggbb');
    for (const k of Object.keys(v)) ok(k === 'thing' || k === 'color' || (LOOK[k] && num(v[k], ...LOOK[k])), `"look.${k}" is not valid`);
  }
  if (isNew && i === files.length - 1) ok(c.hour >= now + 12 && c.hour <= now + 240, `"hour" must be between ${now + 12} and ${now + 240}`);
  pages.push(c);
});

if (!errors.length && pages.length) {
  const end = Math.max(pages.at(-1).hour, now) + 20 * DAY;
  const withPage = new Archipelago(SEED, pages);
  const without = new Archipelago(SEED, pages.slice(0, -1));
  const kinds = (w) => w.I.filter((i) => i.seen >= 0).reduce((a, i) => a + i.m.L.length, 0);
  while (withPage.n < end) {
    withPage.step();
    without.step();
  }
  const last = pages.at(-1);
  if (isNew && last.about) {
    const today = new Archipelago(SEED, pages.slice(0, -1));
    while (today.n < now) today.step();
    if (!today.I[last.island]?.lives.cast().some((p) => p.name === last.about)) errors.push(`${last.about} does not live on that island now`);
  }
  if (isNew && !(pages.at(-1).island in withPage.I && withPage.I[pages.at(-1).island].seen >= 0)) errors.push('that island has not been discovered yet');
  for (const { m } of withPage.I)
    for (const l of m.L) if (!Number.isFinite(l.pop) || Object.values(l.g).some((v) => !Number.isFinite(v))) errors.push(`the world breaks: ${l.name}`);
  if (kinds(withPage) < kinds(without) * 0.45) errors.push('twenty days later, more than half of life is gone');
}

if (errors.length) {
  console.error('REJECTED\n- ' + errors.join('\n- '));
  process.exit(1);
}
console.log(`${pages.length} valid pages. The world holds.`);
