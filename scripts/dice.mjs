// Once a day, roll. A page comes out every other day on average, but no one knows when.
// Never one while the last is still on its way.
import { execFileSync } from 'node:child_process';
import { randomInt } from 'node:crypto';
import { nowHour, readAll } from './pages.mjs';

// Whoever wakes up once a day can also ask GitHub to write down the world, in case nobody has done it lately.
const REPO = 'SimoneNuts/meanwhile-islands';
const gh = (...a) => execFileSync('gh', [...a, '-R', REPO], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], timeout: 30000 });
const last = readAll().at(-1)?.hour ?? -Infinity,
  write = last <= nowHour() && randomInt(2) === 0;
try {
  gh('workflow', 'run', 'world.yml', '--ref', 'main');
  // who is about to write needs the world as it is now
  for (let k = 0; write && k < 24; k++) {
    await new Promise((f) => setTimeout(f, 10000));
    if (k > 1 && gh('run', 'list', '-w', 'world.yml', '-L', '1', '--json', 'status', '-q', '.[0].status').trim() === 'completed') break;
  }
} catch {} // no gh, or not allowed: the world does without
console.log(write ? 'WRITE' : 'NOTHING');
