// The promise of the project: two machines, same seed, same hour, same world. Byte for byte.
import { createHash } from 'node:crypto';
import { Archipelago } from '../src/archipelago.js';
import { SEED } from '../src/config.js';
import { read, write } from '../src/save.js';
import { readAll, readDice } from './pages.mjs';

globalThis.LOUD = true; // an error must stop everything here, and only here
const print = (w) =>
  createHash('sha1')
    .update(JSON.stringify([w.visits.tales, w.visits.visitors, w.I.map((i) => [i.seen, i.m.L, i.m.B, i.m.history, i.lives.all, i.lives.tales])]))
    .digest('hex');
// the real dice so far, then some invented ones, so that the pages the world writes by itself are tested too
const dice = readDice();
for (let h = (dice.at(-1)?.hour ?? 0) + 70; h < 9600; h += 70) dice.push({ hour: h, roll: createHash('sha256').update(`test ${h}`).digest('hex') });
const a = new Archipelago(SEED, readAll(), dice);
let b = new Archipelago(SEED, readAll(), dice);
while (a.n < 9600) a.step();
while (b.n < 2500) b.step();
b.events(); // looking at the world must not change it
// saved and opened again, three times: nothing may get lost on the way
for (const stop of [2500, 4801, 7300, 9600]) {
  while (b.n < stop) b.step();
  b = read(write(b), SEED, readAll(), dice);
}
if (print(a) !== print(b)) {
  console.error('The two worlds are different.');
  process.exit(1);
}
console.log('Two worlds, 400 days, identical. One of them was saved and reopened on the way.');
