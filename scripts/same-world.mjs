// The promise of the project: two machines, same seed, same hour, same world. Byte for byte.
import { createHash } from 'node:crypto';
import { Archipelago } from '../src/archipelago.js';
import { SEED } from '../src/config.js';
import { readAll } from './pages.mjs';

const print = (w) => createHash('sha1').update(JSON.stringify([w.strange.tales, w.strange.seen, w.strange.visitors, w.I.map((i) => [i.seen, i.m.L, i.m.B, i.m.history, i.lives.all, i.lives.tales])])).digest('hex');
const a = new Archipelago(SEED, readAll());
const b = new Archipelago(SEED, readAll());
while (a.n < 9600) a.step();
while (b.n < 2500) b.step();
b.events(); // looking at the world must not change it
while (b.n < 9600) b.step();
if (print(a) !== print(b)) {
  console.error('The two worlds are different.');
  process.exit(1);
}
console.log('Two worlds, 400 days, identical.');
