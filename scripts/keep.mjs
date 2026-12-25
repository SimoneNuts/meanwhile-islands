// The memory of the world, kept in the `world` branch: a save every sixty of its days for the last year and a half of theirs,
// and the dice since then. It is a single commit, written again at every run of the workflow, so it never grows.
// The site, the checks and the daily session all start from here. If it is not there (a new world, a fork), from the bare rock.
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { gunzipSync, gzipSync } from 'node:zlib';
import { Archipelago, DAY } from '../src/archipelago.js';
import { EPOCH, SEED } from '../src/config.js';
import { read, write } from '../src/save.js';
import { worldHours } from '../src/time.js';

const ROOT = new URL('../', import.meta.url);
export const DIR = new URL('.world/', ROOT);
export const EVERY = 60 * DAY, // a save every so often
  KEEP = 8, // how many of them
  EARLY = 45 * DAY; // the rolls of the beginning stay: that film can always be seen again
export const git = (args, o = {}) =>
  execFileSync('git', args, { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 1 << 28, ...o });

const WORLD = `${SEED} ${EPOCH}`;
export let base = ''; // the commit it was read from
const empty = () => ({ world: WORLD, first: 0, told: 0, saves: [], dice: [], diary: [], asks: [], keepers: {} });
export function load() {
  fs.rmSync(DIR, { recursive: true, force: true });
  fs.mkdirSync(DIR, { recursive: true });
  try {
    git(['fetch', '-q', '--depth=1', 'origin', '+refs/heads/world:refs/remotes/origin/world']);
    base = git(['rev-parse', 'refs/remotes/origin/world']).trim();
    for (const f of git(['ls-tree', '--name-only', base]).split('\n').filter(Boolean))
      fs.writeFileSync(new URL(f, DIR), git(['cat-file', 'blob', `${base}:${f}`], { encoding: 'buffer' }));
    const keep = JSON.parse(fs.readFileSync(new URL('keep.json', DIR), 'utf8'));
    if (keep.world === WORLD) return { ...empty(), ...keep };
    // Another world: a fork with numbers of its own, or this one begun again. Whoever kept an island keeps one here too: it
    // rises at the hour of this world when they asked for it, or in its first days if they asked before it began
    const o = empty(),
      kept = Object.entries(keep.keepers || {})
        .filter(([, k]) => !k.leaving)
        .sort((a, b) => a[1].at - b[1].at);
    let last = 0;
    kept.forEach(([id, k], i) => {
      const asked = k.at > EPOCH ? Math.ceil(worldHours((k.at - EPOCH) / 36e5 + 2 / 60)) : 48 * (i + 1);
      last = Math.max(asked, last + 1);
      o.keepers[id] = { ...k, there: undefined, found: undefined };
      o.asks.push({ hour: last, id: +id, name: k.name, do: 'found' });
    });
    return o;
  } catch (e) {
    // no branch is a new world. No network is another story: better to stop than to start again from nothing
    if (base || !/couldn't find remote ref|not a git repository|No such remote|does not appear to be a git/i.test(String(e.stderr || e))) throw e;
    return empty();
  }
}
export const textOf = (s) => gunzipSync(fs.readFileSync(new URL(s.file, DIR))).toString();
// the world at a given hour, from the closest save that can be read
export function worldAt(hour, keep, pages, dice) {
  for (const s of keep.saves.filter((s) => s.n <= hour).reverse())
    try {
      return until(read(textOf(s), SEED, pages, dice, keep.asks), hour);
    } catch (e) {
      console.error(`${s.file}: ${e.message}`);
    }
  if (keep.first > 0) throw new Error('no save can be read');
  return until(new Archipelago(SEED, pages, dice, keep.asks), hour);
}
const until = (w, hour) => {
  while (w.n < hour) w.step();
  return w;
};
export function add(keep, world) {
  const file = `world-${world.n}.json.gz`;
  fs.writeFileSync(new URL(file, DIR), gzipSync(write(world), { level: 9 }));
  keep.saves.push({ n: world.n, file });
}
export function forget(keep) {
  while (keep.saves.length > KEEP) {
    fs.rmSync(new URL(keep.saves.shift().file, DIR), { force: true });
    keep.first = keep.saves[0].n;
  }
  keep.asks = keep.asks.filter((a) => a.hour > keep.first);
  keep.dice = keep.dice.filter((d) => d.hour <= EARLY || d.hour > keep.first);
}
export function push(keep) {
  fs.writeFileSync(new URL('keep.json', DIR), JSON.stringify(keep));
  const env = {
    ...process.env,
    GIT_INDEX_FILE: new URL('.world.index', ROOT).pathname,
    GIT_WORK_TREE: DIR.pathname,
    GIT_DIR: new URL('.git', ROOT).pathname,
  };
  fs.rmSync(env.GIT_INDEX_FILE, { force: true });
  git(['add', '-A', '-f', '.'], { env, cwd: DIR });
  const tree = git(['write-tree'], { env }).trim(),
    me = ['-c', 'user.name=The world', '-c', 'user.email=41898282+github-actions[bot]@users.noreply.github.com'],
    commit = git([...me, 'commit-tree', tree, '-m', 'What the world remembers']).trim();
  fs.rmSync(env.GIT_INDEX_FILE, { force: true });
  git(['push', '-q', `--force-with-lease=refs/heads/world:${base}`, 'origin', `${commit}:refs/heads/world`]);
  base = commit;
}
