// Does a change leave the past of the real world as it was? The world at some hours, with the code as it is now and with the
// code of a git ref (HEAD if not given), from the same memory (the world branch) and the same dice.
//   node scripts/past.mjs 4000 4559 [ref]
// The hours before the gate of a new rule must give the same fingerprint. After it, they may differ: that is the new rule.
import { execSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const root = path.resolve(new URL('..', import.meta.url).pathname),
  args = process.argv.slice(2),
  ref = args.find((a) => !/^\d+$/.test(a)) || 'HEAD',
  hours = args.filter((a) => /^\d+$/.test(a)).map(Number),
  old = fs.mkdtempSync(path.join(os.tmpdir(), 'meanwhile-past-'));
execSync(`git archive ${ref} src | tar -x -C ${old}`, { cwd: root });
let keep = { dice: [], asks: [] };
try {
  execSync('git fetch -q origin +refs/heads/world:refs/remotes/origin/world', { cwd: root });
  keep = JSON.parse(execSync('git show origin/world:keep.json', { cwd: root, maxBuffer: 1 << 28 }).toString());
} catch {
  console.log('(no world branch: without the dice and the keepers)');
}
const dice = [...JSON.parse(fs.readFileSync(path.join(root, 'dice.json'), 'utf8')), ...keep.dice];
const print = async (dir) => {
  const { Archipelago } = await import(path.join(dir, 'src/archipelago.js')),
    { SEED } = await import(path.join(dir, 'src/config.js')),
    w = new Archipelago(SEED, [], dice, keep.asks || []),
    o = [];
  for (const h of hours) {
    while (w.n < h) w.step();
    o.push(
      createHash('sha1')
        .update(JSON.stringify([w.visits.tales, w.routes, w.I.map((i) => [i.seen, i.m.L, i.m.B, i.m.history, i.lives.all, i.m.peoples])]))
        .digest('hex')
        .slice(0, 12),
    );
  }
  return o;
};
const [a, b] = [await print(old), await print(root)];
hours.forEach((h, i) => console.log(`${h}  ${ref}: ${a[i]}  now: ${b[i]}  ${a[i] === b[i] ? 'same' : 'DIFFERENT'}`));
fs.rmSync(old, { recursive: true, force: true });
