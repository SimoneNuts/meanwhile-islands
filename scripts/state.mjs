// The world in a few lines, for whoever has to write the next page.
import { DAY } from '../src/archipelago.js';
import { load, worldAt } from './keep.mjs';
import { files, fileName, freshDice, nowHour, readAll, sureHour } from './pages.mjs';

const pages = readAll();
const now = nowHour();
const keep = load();
const dice = await freshDice(keep);
const world = worldAt(sureHour(dice, keep.first), keep, pages, dice);

console.log(`CURRENT HOUR: ${now} (day ${Math.floor(now / DAY) + 1}).`);
console.log(
  `The new page is ${fileName(files.length + 1)} and its "hour" must be between ${now + 120} and ${now + 5000}. An hour of ours is ten days there. If it is about someone with a name, stay close: not after ${now + 480}.`,
);
const last = pages.at(-1);
console.log(last ? `LAST PAGE: hour ${last.hour}, ${last.type}, island ${last.island}, "${last.title}"` : 'LAST PAGE: none yet');

for (const { k, geo, m, seen, lives } of world.I) {
  if (seen < 0) continue;
  const p = m.people;
  console.log(`\nISLAND ${k} (${geo.b}), era: ${m.era()}`);
  if (p) {
    const made =
      (p.inventions || [])
        .map((v) => v.t)
        .slice(-5)
        .join(', ') || 'none';
    console.log(`  people: ${p.name}, ${Math.round(p.pop)} of them; they know: ${Object.keys(p.knows).join(', ')}; inventions: ${made}`);
  } else console.log('  no people');
  const gone = m.peoples.filter((q) => !q.alive).map((q) => q.name);
  if (gone.length) console.log(`  vanished peoples: ${gone.join(', ')}`);
  const tag = (g) => (g.land < 0.5 ? ' (sea)' : g.size > 0.55 ? ' (giants)' : '');
  console.log(`  creatures: ${m.L.map((l) => l.name + tag(l.g)).join(', ')}`);
  for (const q of lives.cast()) {
    const want = q.want && !q.want.done ? q.want.line : '';
    console.log(
      `  - ${q.name} (${q.kind === 'wild' ? 'animal' : q.role || 'inhabitant'}, ${Math.floor((m.n - q.born) / DAY)} days old). ${q.trait} ${want} Lately: ${q.diary
        .slice(-3)
        .map((d) => d.t)
        .join(' ')}`,
    );
  }
  console.log(
    `  latest: ${m.history
      .filter((e) => e.k !== 'farewell')
      .slice(-5)
      .map((e) => e.t)
      .join(' / ')}`,
  );
}
const odd = world.visits.tales.slice(-6);
if (odd.length)
  console.log(
    '\nVISITORS LATELY (the world does these by itself, do not repeat them):\n' +
      odd.map((e) => `  island ${e.i}, day ${Math.floor(e.n / DAY) + 1}: ${e.t}. ${e.x}`).join('\n'),
  );
console.log('\nEVERY PAGE SO FAR:');
pages.forEach((c, i) => console.log(`  ${i + 1}. [${c.type}, island ${c.island}] ${c.title} — ${c.text}`));
for (const { k, seen, m } of world.I)
  if (seen >= 0 && m.strange?.length) console.log(`\nSTRANGE MATERIALS on island ${k}: ${m.strange.map((t) => t.name).join(', ')}`);
