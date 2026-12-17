// The dice. Once an hour of ours a number nobody could know falls into the world, and from there on everything changes.
// It comes from drand, the public dice of the League of Entropy: a new number every three seconds, numbered, the same for
// whoever asks, and impossible to have before its time. Hour after hour it is already settled which number will count.
// So nobody has to roll for this world: every browser goes and reads the number by itself.
import { EPOCH, ROLLS_FROM } from './config.js';
import { worldHours } from './time.js';

const CHAIN = '52db9ba70e0cc0f6eaf7803dd07447a1f5477735fd3f661792ba94600c84e971', // "quicknet"
  GENESIS = 1692803367,
  PERIOD = 3,
  HOSTS = ['https://api.drand.sh', 'https://api2.drand.sh', 'https://drand.cloudflare.com', 'https://api3.drand.sh'];
// every roll up to this moment: when it was rolled, which number it is, and the hour of the world it falls into.
// Three minutes pass between the two, so that everybody has the time to read it
export function rolls(now) {
  const out = [];
  for (let k = ROLLS_FROM; EPOCH + k * 36e5 <= now; k++) {
    const at = EPOCH + k * 36e5;
    out.push({ hour: Math.ceil(worldHours(k + 0.05)), round: Math.floor((at / 1000 - GENESIS) / PERIOD) + 1, at });
  }
  return out;
}
export async function read(round) {
  for (const host of HOSTS)
    try {
      const a = await fetch(`${host}/${CHAIN}/public/${round}`, { signal: AbortSignal.timeout(5000) }),
        o = a.ok && (await a.json());
      if (o && o.round === round && /^[0-9a-f]{64}$/.test(o.randomness)) return o.randomness;
    } catch {}
  return null;
}
// the ones that are missing, a few at a time
export async function fill(missing, found) {
  const todo = [...missing];
  await Promise.all(
    Array.from({ length: 6 }, async () => {
      for (let r; (r = todo.shift());) {
        const roll = await read(r.round);
        if (roll) found({ ...r, roll });
        else todo.length = 0; // nobody answers: later
      }
    }),
  );
}
