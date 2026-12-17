// Once a day, roll. A page comes out every four or five days on average, but no one knows when.
// Never two pages less than a day apart.
import { randomInt } from 'node:crypto';
import { nowHour, readAll } from './pages.mjs';

const last = readAll().at(-1)?.hour ?? -Infinity;
console.log(last > nowHour() - 24 || randomInt(4) > 0 ? 'NOTHING' : 'WRITE');
