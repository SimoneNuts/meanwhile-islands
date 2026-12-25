# Working on Meanwhile Islands

If you are the scheduled session that writes a page of the chronicle, stop reading: `AGENT.md` is all that applies to you.

This file is for whoever changes the code. The README says what the world is; this says how not to break it.

## What it is meant to be

- One small procedural world, the same moment for everyone, that goes on by itself. Nobody controls it, not even the author.
- Nothing is scripted: no fixed events, no timers that say "on day 50 a dragon". Things happen because of what is there, plus the dice. Surprising, never impossible. The aim is a world that comes up with things nobody wrote.
- Calm and cozy to watch. The look stays as it is: flat colours, soft shapes, a small world seen from above. A change must be visible to someone watching, and the text must say what is drawn.
- No server, no sign-in, no tracking. It has to keep going if the AI sessions or the GitHub workflows stop.
- Islands founded by people through a GitHub issue are part of the world like any other: the world decides what happens to them.

## How it works, in one paragraph

The state of the world is a function of the seed, the time, the dice and the pages: `src/archipelago.js` steps it one world hour at a time, and every browser computes it from the last save (`src/save.js`). The dice come from drand once an hour (`src/dice.js`), the pages from `chronicle/` (written once a day by the scheduled session), the founded islands from issues (`scripts/keepers.mjs`). The workflow `.github/workflows/world.yml` keeps the memory in the `world` branch (`keep.json`, written by `scripts/keep.mjs` and `scripts/roll.mjs`) and builds the site to GitHub Pages (`scripts/build.mjs`). The simulation uses only `+ - * /`, `sqrt` and its own random numbers, so every machine gets the same world. Drawing and movement only read the state.

Where things are:

| | |
| --- | --- |
| the world, the islands, the peoples | `archipelago.js`, `island.js`, `lives.js` (people with names), `matter.js` (what they discover) |
| what peoples are to each other | `legends.js`, `ties.js` (allies, wars, empires), `found.js` (how a hidden island is found), `visits.js` |
| forgetting, so it stays light | `forget.js` |
| the shape of an island, where things can stand | `shape.js`, `ways.js` |
| drawing | `draw.js` (islands), `routes.js` (boats between them) |
| the page | `page.html`, `app.js` (the director, the rings and signs; the world is only shown live, the past is only told), `chapters.js` (the Story in chapters) |
| scenes between islands | `draw.js` (`drama`: wars, raids, banners, the first boat; `haul`: who carries logs and fish), `app.js` (`dramaOf`, the fleets) |
| how a moment is told | `retell.js`: the world writes plain, repeated lines; the page tells them in one of a few ways, always the same way for the same moment. Only the telling, never the simulation |
| sound | `sound.js`: the sea, rain, birds, crickets, fire and drums, made by the browser from noise and tones. Silent until asked |
| languages | `i18n.js`, `lang/it.txt`, `src/lang/legends.*.js` |
| time | `time.js`, `config.js` |

## The rule that matters most: the past never changes

Everyone has already seen what happened. A change that alters the past makes two people see two different worlds.

- Anything that changes the simulation (not the drawing) gets a gate in `src/config.js`: `export const SOMETHING_FROM = <hour>`, and the code checks `this.n >= SOMETHING_FROM`. Choose an hour comfortably in the future (`node -e "import('./src/time.js').then(t => console.log(t.hoursNow()))"`; 240 world hours pass in one real hour), so the build is online before it.
- Before pushing: `npm run check`, then `node scripts/past.mjs <hour before the gate> <hour after>`. Before the gate it must say `same`.
- Do not change the order of calls to the random numbers before a gate, do not change `geo` (`shape.js`), which every island is rebuilt from, and do not change saved fields in a way old saves cannot read.
- Pure drawing changes need no gate.
- Do not show or describe the future of the real world. To look at things, use the rehearsal world.

## The second beginning

On 18 December 2026 the world was begun again from the noon of the 17th, with a new seed and every rule of that time switched on from the first hour. The first world is kept in `old-world/`. The keepers came along: `scripts/keep.mjs` gives each of them an island at the hour they asked for it. From then on the rule above holds again: the past of this world never changes. The only gates left are `FORGET_FROM` (hour 24) and `ROOM_FROM` (hour 7200, still to come).

## How to work

- `node scripts/rehearsal.mjs [days]` builds the rehearsal world (seed 330, every gate open, a few pretend keepers) as one page in the temporary folder. `python3 scripts/look.py [it]` takes pictures of it on a phone and a computer. Look at them before saying something works.
- To look at things that are rare, the page has a few handles on `globalThis.__a`: `__a.scenes[k] = { war: true, raid: 0.3, held: -1, landed: -1 }` draws a scene on island `k`, `__a.ping(k, 'war')` throws rings on the sea there, `__a.dir()` says what the director is doing, `__a.traits(k)` what island `k` could be known for (`nickOf` in `app.js` picks the nicknames). They are for scripts in the rehearsal world, not for the real one.
- Every English string shown on the page needs its Italian line in `lang/it.txt`: pairs of lines, English then Italian. Placeholders: `{1}` text, `{n}` a number, `{w}` one word, `{W}` a capitalised word, `{1-}` without its article. `@di @a @da @per @il @un` join the Italian articles. `node scripts/words.mjs it` measures what is missing.
- A page of the chronicle brings its own translations in `lang` (see `AGENT.md`).
- Format: `npx prettier --write --single-quote --print-width 130 src/*.js` (150 for `scripts/`).
- Code, comments, commits and the README are in English, in short plain sentences. Comments say why, not what.
- Push to `main`; the workflow deploys. Check that it ends with success. It has no timer, on purpose: it runs for an island asked on GitHub, for a push, or by hand. Each run also brings the save up to date, and the older the save, the slower the page opens.

## Ideas not built yet

- More languages (Spanish, French, German, Portuguese): one file in `lang/` each, and a line in `LANGS`.
- A second sea when there are more than 40 or 50 islands.
- The stars of the sky, the music of each people, a live picture in the README.
- Pictures for the old moments of the Story too, not only the recent ones (the page would have to live that past again).
- Carriers who walk along the paths and over the bridge, not in a straight line.
