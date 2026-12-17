// Once an hour, a number nobody could know. It falls into the world an hour from now, and from there on everything changes.
// It comes from drand, the public dice of the League of Entropy: each round can be checked by anyone, for ever.
// If drand does not answer, this machine rolls its own. If nothing rolls at all, the world goes on with the last one.
// Then the world is brought to this moment, and what happened is written down: a save now and then, a diary once a day.
import fs from 'node:fs';
import { randomBytes } from 'node:crypto';
import { worldHours } from '../src/time.js';
import { EPOCH, SEED } from '../src/config.js';
import { DAY } from '../src/archipelago.js';
import { islandNames } from '../src/names.js';
import { nowHour, readAll, readDice } from './pages.mjs';
import { EVERY, add, forget, git, load, push, worldAt } from './keep.mjs';

const QUICKNET = '52db9ba70e0cc0f6eaf7803dd07447a1f5477735fd3f661792ba94600c84e971';
const HOSTS = ['https://api.drand.sh', 'https://drand.cloudflare.com', 'https://api2.drand.sh', 'https://api3.drand.sh'];
const DRY = process.argv.includes('--dry'); // try it without writing anything outside this folder
const keep = load();
const now = Date.now();
const all = readDice(keep.dice);
const due = now - Date.parse(all.at(-1)?.at ?? 0) > 40 * 6e4;
if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, `rolled=${due ? 'yes' : 'no'}\n`);
if (due) {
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
  const hour = Math.max(Math.ceil(worldHours((now - EPOCH) / 36e5 + 1)), (all.at(-1)?.hour ?? 0) + 1);
  all.push({ hour, roll, from, at: new Date(now).toISOString() });
  console.log(`Hour ${hour}, ${from}: ${roll}`);
} else console.log('Already rolled this hour.');
keep.dice = all;

// up to now, writing down what is worth telling
const TELL = ['people', 'ruins', 'end', 'voyage', 'meteor', 'mystery', 'visit', 'beginning', 'lost', 'relic'];
const pages = readAll(),
  here = nowHour(),
  name = islandNames(SEED),
  last = keep.saves.at(-1)?.n ?? 0;
const tell = (w) => {
  for (const e of w.events()) if (e.n > keep.told && TELL.includes(e.k)) keep.diary.push({ n: e.n, i: name(w.I[e.i]), t: e.t, x: e.x });
  keep.told = w.n;
};
let w = worldAt(Math.min(here, Math.max(last, Math.min(keep.told, here))), keep, pages, all);
while (w.n < here) {
  w.step();
  if (w.n % (20 * DAY) === 0) tell(w);
  if (w.n % EVERY === 0 && w.n > last) add(keep, w);
}
tell(w);
forget(keep);

// what hour it was here when it was that hour there
const when = (n) => {
  let a = 0,
    b = (now - EPOCH) / 36e5;
  for (let i = 0; i < 60; i++) worldHours((a + b) / 2) < n ? (a = (a + b) / 2) : (b = (a + b) / 2);
  return new Date(EPOCH + b * 36e5);
};
const date = (d) => d.toISOString().slice(0, 10),
  today = date(new Date(now));
for (const e of keep.diary) e.d ??= date(when(e.n));
if (!DRY) push(keep); // from here on it has happened
console.log(`Day ${Math.floor(here / DAY) + 1}. ${keep.saves.length} saves, ${keep.dice.length} rolls.`);

// the days that are over, one file each. The world forgets, this does not
const HISTORY = new URL('../history/', import.meta.url);
fs.mkdirSync(HISTORY, { recursive: true });
for (const d of [...new Set(keep.diary.map((e) => e.d))].filter((d) => d < today)) {
  const file = new URL(`${d}.md`, HISTORY);
  if (fs.existsSync(file)) continue;
  const E = keep.diary.filter((e) => e.d === d),
    R = all.filter((r) => r.at?.slice(0, 10) === d),
    day = (n) => Math.floor(n / DAY) + 1,
    [from, to] = [day(E[0].n), day(E.at(-1).n)],
    span = from === to ? `Day ${from}` : `Days ${from} to ${to}`,
    nice = new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
  fs.writeFileSync(
    file,
    `# ${nice}\n\n${span} of the world.\n\n` +
      E.map((e) => `- **Day ${day(e.n)}, ${e.i}.** ${e.t}. ${e.x}`).join('\n') +
      `\n\n## The dice\n\n| Hour of the world | Where it comes from | Roll |\n| --- | --- | --- |\n` +
      R.map((r) => `| ${r.hour} | ${r.from} | \`${r.roll}\` |`).join('\n') +
      '\n',
  );
  if (DRY) continue;
  try {
    git(['add', '-f', `history/${d}.md`]);
    const me = ['-c', 'user.name=The world', '-c', 'user.email=41898282+github-actions[bot]@users.noreply.github.com'];
    git([...me, 'commit', '-qm', `${span}: ${E.at(-1).t.toLowerCase()}`]);
    for (let k = 0; ; k++)
      try {
        git(['push', '-q', 'origin', 'HEAD:main']);
        break;
      } catch (e) {
        if (k > 2) throw e;
        git([...me, 'pull', '-q', '--rebase', 'origin', 'main']);
      }
  } catch (e) {
    console.error(`history/${d}.md will be written next time: ${e.stderr || e.message}`);
    git(['reset', '-q', '--hard', 'origin/main']);
  }
}
