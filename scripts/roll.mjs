// Brings the world to this moment and writes it down: the rolls of the dice so far, a save now and then, a diary once a day.
// Nothing depends on it happening on time. The dice are read by every browser on its own (src/dice.js), and without a fresh
// save a page only takes a little longer to open.
import fs from 'node:fs';
import { fill, rolls } from '../src/dice.js';
import { worldHours } from '../src/time.js';
import { EPOCH, KEEPERS, SEED } from '../src/config.js';
import { listen as hear, tell as inform } from './keepers.mjs';
import { DAY } from '../src/archipelago.js';
import { islandNames } from '../src/names.js';
import { nowHour, readAll, readDice } from './pages.mjs';
import { EVERY, add, forget, git, load, push, worldAt } from './keep.mjs';

const DRY = process.argv.includes('--dry'); // try it without writing anything outside this folder
const keep = load();
const now = Date.now();
const all = readDice(keep.dice);
const have = new Set(all.map((d) => d.hour)),
  missing = rolls(now).filter((r) => r.hour > keep.first && !have.has(r.hour)), // the forgotten ones are not missing
  found = [];
await fill(missing, (r) => found.push(r));
// with a number missing in the middle, what comes after would be another world: better to try again later
if (found.length < missing.length) throw new Error(`${missing.length - found.length} rolls cannot be read`);
for (const { hour, round, at, roll } of found) all.push({ hour, roll, from: `drand round ${round}`, at: new Date(at).toISOString() });
all.sort((a, b) => a.hour - b.hour);
// is it worth a new save online?
const due = now - (keep.at ?? 0) > 40 * 6e4;
if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, `rolled=${due ? 'yes' : 'no'}\n`);
if (due) keep.at = now;
keep.dice = all;
// the keepers of the islands. If GitHub does not answer, they will be heard next time
const gh = async (method, path, body) => {
  const a = await fetch('https://api.github.com' + (path[0] === '/' ? path : `/repos/${process.env.GITHUB_REPOSITORY}/${path}`), {
    method,
    headers: { authorization: `Bearer ${process.env.GITHUB_TOKEN}`, accept: 'application/vnd.github+json' },
    body: body && JSON.stringify(body),
    signal: AbortSignal.timeout(15000),
  });
  if (a.status === 404) return null;
  if (!a.ok) throw new Error(`${method} ${path}: ${a.status}`);
  return a.json();
};
let after = [];
if (KEEPERS === 'yes' && process.env.GITHUB_TOKEN) {
  const was = structuredClone(keep);
  try {
    after = await hear(keep, gh, now);
  } catch (e) {
    Object.assign(keep, was);
    console.error(`Keepers: ${e.message}`);
  }
}

// up to now, writing down what is worth telling
const TELL = ['people', 'ruins', 'end', 'voyage', 'meteor', 'mystery', 'visit', 'beginning', 'lost', 'relic', 'legend', 'war', 'empire', 'free'];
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
after.push(...inform(keep, w, name));
if (!DRY) push(keep); // from here on it has happened
for (const { issue, text, why } of DRY ? [] : after)
  try {
    if (text) await gh('POST', `issues/${issue}/comments`, { body: text });
    if (why) await gh('PATCH', `issues/${issue}`, { state: 'closed', state_reason: why });
  } catch (e) {
    console.error(e.message);
  }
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
