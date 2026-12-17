// Once a day, a number nobody could know. It falls into the world an hour from now, and from there on everything changes.
// It comes from drand, the public dice of the League of Entropy: each round can be checked by anyone, for ever.
// If drand does not answer, this machine rolls its own. If nothing rolls at all, the world goes on with the last one.
import fs from 'node:fs';
import { randomBytes } from 'node:crypto';
import { worldHours } from '../src/time.js';
import { EPOCH } from '../src/config.js';
import { DICE, readDice } from './pages.mjs';

const QUICKNET = '52db9ba70e0cc0f6eaf7803dd07447a1f5477735fd3f661792ba94600c84e971';
const HOSTS = ['https://api.drand.sh', 'https://drand.cloudflare.com', 'https://api2.drand.sh', 'https://api3.drand.sh'];
const dice = readDice();
const now = Date.now();
if (now - Date.parse(dice.at(-1)?.at ?? 0) < 18 * 36e5) {
  console.log('Already rolled today.');
  process.exit(0);
}
let roll, from;
for (const host of HOSTS) {
  try {
    const a = await fetch(`${host}/${QUICKNET}/public/latest`, { signal: AbortSignal.timeout(8000) });
    const { round, randomness } = await a.json();
    if (!/^[0-9a-f]{64}$/.test(randomness)) continue;
    [roll, from] = [randomness, `drand round ${round}`];
    break;
  } catch {}
}
if (!roll) [roll, from] = [randomBytes(32).toString('hex'), 'this machine'];
const hour = Math.max(Math.ceil(worldHours((now - EPOCH) / 36e5 + 1)), (dice.at(-1)?.hour ?? 0) + 1);
dice.push({ hour, roll, from, at: new Date(now).toISOString() });
fs.writeFileSync(DICE, '[\n' + dice.map((d) => '  ' + JSON.stringify(d)).join(',\n') + '\n]\n');
console.log(`Hour ${hour}, ${from}: ${roll}`);
