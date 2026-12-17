// Who asked for an island, who let it go. People ask with an issue on GitHub, and nobody has to approve anything.
// An open issue is a request nobody has answered yet: this answers all of them and closes them, so it does not matter which one
// woke it up, or if two arrive together. One label asks for an island, another lets it go. What people write is never read.
import { worldHours } from '../src/time.js';
import { EPOCH } from '../src/config.js';

const WEEK = 7 * 864e5,
  LEAD = 2 / 60, // hours between the answer and the island: enough for the browsers that are open to hear about it
  SITE = 'https://simonenuts.github.io/meanwhile-islands/';
const nice = (t) => new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' });

// `gh`: (method, path, body) => the answer of GitHub, or null if there is no such thing.
// Returns what there is to say and to close, to be done only after the world has been written down
export async function listen(keep, gh, now = Date.now()) {
  const after = [],
    say = (issue, text, why = 'completed') => after.push({ issue, text, why }),
    hour = () => Math.max(Math.ceil(worldHours((now - EPOCH) / 36e5 + LEAD)), (keep.asks.at(-1)?.hour ?? 0) + 1),
    ask = (id, what) => keep.asks.push({ hour: hour(), id, name: keep.keepers[id].name, do: what }),
    open = async (label) => {
      const o = [];
      for (let page = 1; page <= 10; page++) {
        const l = await gh('GET', `issues?labels=${label}&state=open&sort=created&direction=asc&per_page=100&page=${page}`);
        o.push(...l);
        if (l.length < 100) break;
      }
      return o.filter((i) => !i.pull_request && i.user && i.user.login !== 'ghost');
    };
  for (const { number, user } of await open('island')) {
    const k = keep.keepers[user.id];
    if (k?.leaving) {
      delete k.leaving;
      ask(user.id, 'stay');
      say(number, 'It stays.');
      continue;
    }
    if (k) {
      // the same one again: it has been answered, only closing it did not work
      if (k.issue === number) say(number, '');
      else say(number, `You already keep an island, and one is enough to watch: #${k.issue}.`, 'not_planned');
      continue;
    }
    if (user.type !== 'User') {
      say(number, 'Only people can keep an island.', 'not_planned');
      continue;
    }
    const u = await gh('GET', `/users/${user.login}`),
      born = Date.parse(u?.created_at);
    if (!(now - born >= WEEK)) {
      say(number, `Your account is too young for the sea. Ask again on ${nice(born + WEEK + 864e5)} and an island will be yours.`, 'not_planned');
      continue;
    }
    keep.keepers[user.id] = { name: user.login, issue: number, at: now };
    ask(user.id, 'found');
    say(
      number,
      `**Something is rising from the sea.** It comes up in about two minutes.\n\n### [Go to your island](${SITE}?keeper=${user.login})\n\nYou can open it now: the page counts the minutes and takes you there. The link is also the one to give to friends.\n\nIt is only a rock, for now, and you are its Keeper. You cannot tell it what to become. You can watch. Everyone watching can see it, but nobody on the other islands knows it is there, until someone finds it: you will read about it in this issue, which is closed because there is nothing left to do. The island stays. If one day you want to let it go, [say goodbye](https://github.com/SimoneNuts/meanwhile-islands/issues/new?template=goodbye.yml).`,
    );
  }
  for (const { number, user } of await open('goodbye')) {
    const k = keep.keepers[user.id];
    if (!k) say(number, 'There is no island of yours in this sea.', 'not_planned');
    else if (k.leaving) say(number, 'You already let it go.', 'not_planned');
    else {
      k.leaving = now;
      ask(user.id, 'leave');
      say(
        number,
        'You let it go. Nobody decided how it will end, or when: some day soon, the sea will. Until then, asking for an island again keeps it.',
      );
    }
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
          text: `**${i.keeper.first ? 'Its people sailed out of the fog by themselves' : 'Your island has been found'}**, on day ${Math.floor(i.seen / 24) + 1}. It is on the map of everyone now, and it is called ${name(i)}.\n\n[See ${name(i)}](${SITE}?keeper=${k.name})`,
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
