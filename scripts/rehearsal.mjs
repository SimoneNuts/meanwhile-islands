// The rehearsal world: SEED 330, every new rule on from the start, a few pretend keepers, already a given number of days old.
// It is where a change is looked at before it reaches the real world, whose future must not be spoiled.
//   node scripts/rehearsal.mjs [days]      -> <tmp>/meanwhile-rehearsal/dist/index.html, a page that stands alone
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const days = +(process.argv[2] || 300),
  root = path.resolve(new URL('..', import.meta.url).pathname),
  out = path.join(os.tmpdir(), 'meanwhile-rehearsal');
fs.mkdirSync(out, { recursive: true });
for (const d of ['src', 'scripts', 'lang', 'chronicle', 'brand']) {
  fs.rmSync(path.join(out, d), { recursive: true, force: true });
  fs.cpSync(path.join(root, d), path.join(out, d), { recursive: true });
}
for (const f of ['package.json', 'dice.json']) if (fs.existsSync(path.join(root, f))) fs.copyFileSync(path.join(root, f), path.join(out, f));
if (!fs.existsSync(path.join(out, 'node_modules'))) fs.symlinkSync(path.join(root, 'node_modules'), path.join(out, 'node_modules'));
// no pages from the AI: they belong to the real world
for (const f of fs.readdirSync(path.join(out, 'chronicle'))) fs.rmSync(path.join(out, 'chronicle', f));

// the world starts `days` ago: how many of our hours is that?
const { worldHours } = await import(path.join(root, 'src/time.js'));
let a = 0,
  b = 1e5;
for (let i = 0; i < 80; i++) {
  const m = (a + b) / 2;
  worldHours(m) < days * 24 ? (a = m) : (b = m);
}
let cfg = fs.readFileSync(path.join(root, 'src/config.js'), 'utf8');
cfg = cfg
  .replace(/export const SEED = .*/, 'export const SEED = 330;')
  .replace(/export const EPOCH = .*/, `export const EPOCH = ${Math.round(Date.now() - a * 36e5)};`)
  .replace(/export const (\w+_FROM) = .*/g, 'export const $1 = 0;')
  .replace(/export const FORGET_FROM = .*/, 'export const FORGET_FROM = 24;')
  .replace(/export const ROOM_FROM = .*/, 'export const ROOM_FROM = 7200;')
  .replace(/export const ROLLS_FROM = .*/, 'export const ROLLS_FROM = 1e9;') // the dice come from the seed: no network
  .replace(/export const KEEPERS = .*/, "export const KEEPERS = 'try';");
fs.writeFileSync(path.join(out, 'src/config.js'), cfg);

// some islands with a keeper, as if people had asked for them
const asks = [
  [150, 11, 'ada', 'found'],
  [176, 12, 'milo', 'found'],
  [205, 13, 'noor', 'found'],
  [238, 14, 'kenji', 'found'],
  [262, 15, 'sofia', 'found'],
  [268, 11, 'ada', 'leave'],
  [289, 16, 'theo', 'found'],
].map(([d, id, name, w]) => ({ hour: d * 24 + 7, id, name, do: w }));
const k = path.join(out, 'scripts/keep.mjs');
fs.writeFileSync(k, fs.readFileSync(k, 'utf8').replace('asks: [], keepers: {}', `asks: ${JSON.stringify(asks)}, keepers: {}`));

execSync('node scripts/build.mjs', { cwd: out, stdio: 'inherit', env: { ...process.env, INLINE: '1' } });
console.log(path.join(out, 'dist/index.html'));
