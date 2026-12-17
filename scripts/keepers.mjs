// Who asked for an island, who let it go. People ask with an issue on GitHub, and nobody has to approve anything.
// This reads all the issues that changed and compares them with what the world already knows, so it does not matter which
// one woke it up, or if two arrive together. What people write in them is never read: only who they are, and whether it is open.
import { worldHours } from '../src/time.js';
import { EPOCH } from '../src/config.js';

const WEEK = 7 * 864e5,
  LEAD = 5 / 60, // hours between asking and the island: enough for everyone's browser to hear about it
  SITE = 'https://simonenuts.github.io/meanwhile-islands/';
const nice = (t) => new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' });

// `gh`: (method, path, body) => the answer of GitHub, or null if there is no such thing.
// Returns what there is to say and to close, to be done only after the world has been written down
export async function listen(keep, gh, now = Date.now()) {
  const after = [],
    say = (issue, text, close) => after.push({ issue, text, close }),
    hour = () => Math.max(Math.ceil(worldHours((now - EPOCH) / 36e5 + LEAD)), (keep.asks.at(-1)?.hour ?? 0) + 1),
    ask = (id, what) => keep.asks.push({ hour: hour(), id, name: keep.keepers[id].name, do: what });
  const issues = [];
  for (let page = 1; page <= 10; page++) {
    const since = keep.heard ? `&since=${new Date(keep.heard - 6e5).toISOString()}` : '',
      l = await gh('GET', `issues?labels=island&state=all&sort=updated&direction=asc&per_page=100&page=${page}${since}`);
    issues.push(...l);
    if (l.length < 100) break;
  }
  for (const { number, state, user, pull_request } of issues) {
    if (pull_request || !user || user.login === 'ghost') continue;
    const k = keep.keepers[user.id];
    if (state === 'closed') {
      if (k?.issue === number && !k.leaving) {
        k.leaving = now;
        ask(user.id, 'leave');
        say(number, 'You let it go. Nobody decided how it will end, or when: some day soon, the sea will. Until then, reopening this keeps it.');
      }
      continue;
    }
    if (k?.issue === number) {
      if (k.leaving) {
        delete k.leaving;
        ask(user.id, 'stay');
        say(number, 'It stays.');
      }
      continue;
    }
    if (k) {
      say(number, `You already keep an island, and one is enough to watch: #${k.issue}.`, true);
      continue;
    }
    if (user.type !== 'User') {
      say(number, 'Only people can keep an island.', true);
      continue;
    }
    const u = await gh('GET', `/users/${user.login}`),
      born = Date.parse(u?.created_at);
    if (!(now - born >= WEEK)) {
      say(number, `Your account is too young for the sea. Reopen this on ${nice(born + WEEK + 864e5)} and an island will be yours.`, true);
      continue;
    }
    keep.keepers[user.id] = { name: user.login, issue: number, at: now };
    ask(user.id, 'found');
    say(
      number,
      `**Something is rising from the sea.**\n\nIt is only a rock, for now. You are its Keeper. You cannot tell it what to become. You can watch.\n\n[See your island](${SITE}?keeper=${user.login}&mine): give it about five minutes. Nobody else knows it is here, until a boat finds it.\n\nTo show it to a friend, use [this link](${SITE}?keeper=${user.login}). If one day you want to let it go, close this issue.`,
    );
  }
  keep.heard = now;
  // a few at a time: do they still exist? Have they changed name?
  const old = Object.entries(keep.keepers)
    .filter(([, k]) => !k.leaving)
    .sort((a, b) => (a[1].checked ?? a[1].at) - (b[1].checked ?? b[1].at))
    .slice(0, 5);
  for (const [id, k] of old) {
    if (now - (k.checked ?? k.at) < 864e5) continue;
    let u;
    try {
      u = await gh('GET', `/user/${id}`);
    } catch {
      continue; // GitHub is having a bad day: that is not a reason to lose an island
    }
    k.checked = now;
    if (!u) {
      k.missing = (k.missing || 0) + 1;
      if (k.missing < 4) continue;
      k.leaving = now;
      ask(+id, 'leave');
    } else {
      delete k.missing;
      if (u.login !== k.name) {
        k.name = u.login;
        ask(+id, 'name');
      }
    }
  }
  return after;
}

// what the world did with their islands, once it has come this far
export function tell(keep, world, name) {
  const after = [];
  for (const [id, k] of Object.entries(keep.keepers)) {
    const i = world.I.find((i) => i.keeper?.id === +id);
    if (i) {
      k.there = 1;
      if (i.seen >= 0 && !k.found) {
        k.found = 1;
        after.push({
          issue: k.issue,
          text: `**${i.keeper.first ? 'Its people sailed out of the fog by themselves' : 'A boat found your island'}**, on day ${Math.floor(i.seen / 24) + 1}. It is on the map of everyone now, and it is called ${name(i)}.\n\n[See ${name(i)}](${SITE}?keeper=${k.name}&mine)`,
        });
      }
    } else if (k.there) {
      // it ended. Whoever wants another one can ask again
      after.push({ issue: k.issue, text: 'Your island is gone. What its people knew may still be around, on some other island.' });
      delete keep.keepers[id];
    }
  }
  return after;
}
