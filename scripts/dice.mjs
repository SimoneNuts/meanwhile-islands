// Once a day, roll. A page comes out every other day on average, but no one knows when.
// Never one while the last is still on its way.
import { randomInt } from 'node:crypto';
import { nowHour, readAll } from './pages.mjs';

const last = readAll().at(-1)?.hour ?? -Infinity;
console.log(last <= nowHour() && randomInt(2) === 0 ? 'WRITE' : 'NOTHING');
