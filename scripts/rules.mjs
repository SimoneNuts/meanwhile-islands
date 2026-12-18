import { LANGS } from '../src/i18n.js';
// What a page may look like. Used by validate.mjs when a page is written, and by everything else to leave a bad one out.
export const fileName = (n) => String(n).padStart(4, '0') + '.json';
const GENES = ['size', 'land', 'diet', 'brain', 'hand', 'soc', 'fur', 'neck', 'tail', 'ears', 'armor', 'hue', 'pat'];
const SHAPES = ['whale', 'lights', 'lanterns', 'fog'];
const THINGS = [
  'tower',
  'wheel',
  'bell',
  'dome',
  'machine',
  'fountain',
  'staircase',
  'arch',
  'organ',
  'mirror',
  'garden',
  'well',
  'loom',
  'nest',
  'beacon',
];
const MATTER = 'hard soft stick shine burn clear sound mark bend strong pull warm float grain melt glow heavy long flat sharp hold food metal'.split(
  ' ',
);
const EXTRA = {
  phenomenon: ['shape', 'color', 'days'],
  creature: ['name', 'genes'],
  invention: ['look'],
  material: ['name', 'color', 'matter'],
  custom: [],
};
const LOOK = { floors: [1, 3], top: [0, 5], extra: [0, 5], width: [0.7, 1.2], hue: [0, 1] };

const num = (v, a, b) => typeof v === 'number' && Number.isFinite(v) && v >= a && v <= b;
const text = (s, a, b) => typeof s === 'string' && s.length >= a && s.length <= b && !/[<>{}\\]|https?:|www\.|@/.test(s);
const color = (s) => /^#[0-9a-f]{6}$/i.test(s);

// `previous`: hour of the page before. Gives back the page and what is wrong with it
export function readPage(source, file, i, previous) {
  const errors = [],
    ok = (condition, message) => condition || errors.push(`${file}: ${message}`);
  ok(source.length < 2600, 'too long');
  let c;
  try {
    c = JSON.parse(source);
  } catch {}
  if (!c || typeof c !== 'object') return { c: null, errors: [`${file}: not valid JSON`] };
  ok(file === fileName(i + 1), 'wrong number in the file name');
  ok(Number.isInteger(c.hour) && c.hour > previous, '"hour" must be a whole number, later than the previous page');
  ok(Number.isInteger(c.island) && c.island >= 0 && c.island < 500, '"island" is not valid');
  ok(Object.hasOwn(EXTRA, c.type), '"type" is not valid');
  ok(text(c.title, 3, 48), '"title" must be 3-48 plain characters');
  ok(text(c.text, 10, 190), '"text" must be 10-190 plain characters');
  const allowed = ['hour', 'island', 'type', 'title', 'text', 'about', 'lang', ...(EXTRA[c.type] || [])];
  for (const k of Object.keys(c)) ok(allowed.includes(k), `unknown field "${k}"`);

  // the same page in the other languages of the site: every one of them, so that nobody reads half a page
  const want = Object.keys(LANGS).filter((l) => l !== 'en');
  // (the first page came before this rule)
  ok(
    c.hour <= 4400 || (c.lang && typeof c.lang === 'object' && want.every((l) => c.lang[l])),
    `"lang" needs ${want.map((l) => `"${l}"`).join(', ')}`,
  );
  for (const [l, o] of Object.entries(c.lang || {})) {
    ok(want.includes(l) && o && typeof o === 'object', `"lang.${l}" is not a language of the site`);
    ok(text(o?.title, 3, 60) && text(o?.text, 10, 240), `"lang.${l}" needs "title" (3-60) and "text" (10-240)`);
    ok(
      Object.keys(o || {}).every((k) => ['title', 'text', 'name'].includes(k)),
      `"lang.${l}" may only have title, text, name`,
    );
    ok(o?.name === undefined || (c.type === 'material' && /^[\p{Ll}'’ ]{2,30}$/u.test(o.name)), `"lang.${l}.name" is only for a material`);
  }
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
  if (c.type === 'material') {
    const g = c.matter || {};
    ok(/^[a-z]{3,10}( [a-z]{3,10})?$/.test(c.name || ''), '"name" must be one or two lowercase words');
    ok(color(c.color), '"color" must be #rrggbb');
    ok(Object.keys(g).length >= 2 && Object.keys(g).length <= 8, '"matter" needs 2-8 properties');
    for (const k of Object.keys(g)) ok(MATTER.includes(k) && num(g[k], 0, k === 'melt' ? 2 : 1.2), `property "${k}" is not valid`);
  }
  if (c.type === 'invention') {
    const v = c.look || {};
    ok(THINGS.includes(v.thing), '"look.thing" is not valid');
    ok(color(v.color), '"look.color" must be #rrggbb');
    for (const k of Object.keys(v)) ok(k === 'thing' || k === 'color' || (LOOK[k] && num(v[k], ...LOOK[k])), `"look.${k}" is not valid`);
  }
  return { c, errors };
}
