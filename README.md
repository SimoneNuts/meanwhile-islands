![Meanwhile Islands](brand/cover.png)

# Meanwhile Islands

**A tiny world that goes on without you.**

### [Look at the world right now](https://simonenuts.github.io/meanwhile-islands/)

There is one sea, and it is the same for everyone. You can look around, zoom in and go back to what has just happened. You can have an island of your own in it. You cannot tell anyone what to do.

It starts with a bare rock and something swimming. After that, nobody decides: creatures leave the water, giants come and go, someone sits down in a circle and lights a fire. They build boats, the fog lifts, and there are other islands, which have been living their own lives all along. Sometimes a whole people disappears, and whoever comes next finds the houses.

![One island, from bare rock to village](brand/growing.gif)

*The pictures come from a rehearsal world: here, 105 days in eleven seconds. The real one began on 17 December 2026 (begun again the next day with new rules: the first one is in `old-world/`), and nobody has seen how it goes.*

## Watching it

Nothing has to be done, and nobody moves the camera of whoever is looking. When you arrive, it shows you one moment: someone, and what is on their mind. Then the world is yours.

- **Watch** hands the camera to a director, like a film. It stays on an island for a few faces, about twenty seconds each, and moves to another island only now and then, or when something big happens. The first touch gives the camera back.
- **When something big happens somewhere else**, rings spread on the sea around that island, a line at the bottom says what it is, and a small sign on the edge of the screen points to it for a while. Tap either to go there.
- **Names only when they mean something**: the one you follow, the one the director shows, the one under your mouse. The rest of the village is busy: people carry logs home from the woods and fish up from the dock.
- **What happens between islands can be seen.** A war is a few boats with dark sails crossing the sea, fires keeping watch on the beach, fields burning after a raid, every fire on the shore lit when a raid fails. An island ruled by another flies its banner by the dock. The first boat from elsewhere is pulled up on the sand, with footprints going inland.
- **Islands become known for something.** Nobody names them: the one whose boats went out most is the island of sailors, the one that lit every fire on the shore is the island of the fires on the shore. Only what sets it apart counts, and a name goes to two islands at most.
- **Light and sound.** The day has a pink morning and a golden evening before the night. The speaker at the top turns on the sound of the island in the middle of the screen: the sea, the rain, birds by day and crickets by night, the fire, the drums of a feast. Nothing is recorded: the browser makes it.
- **The Story is a picture book.** Every recent moment shows the island as it was that day, and the great moments get a page of their own, with a big picture and a big first letter. The past is only told: the world itself is always shown live, and tapping a moment takes you to that island as it is now. The same moment is told a little differently from the next one, so ten falling stars are not ten copies of one line.

## How can it be the same for everyone without a server?

The world is a function of three things: a seed, the time, and the dice that have fallen so far. Your browser takes the last save, lives through the few days since then in a moment, and lands exactly where everybody else does. From there it goes on by itself.

For this to work, the simulation only uses `+ - * /` and `sqrt`, with integer random numbers and a home-made sine, because `Math.sin` is allowed to differ between browsers. `npm run check` runs two worlds for 400 days, saves and reopens one of them along the way, and compares them.

**The time is not yours.** The page takes it from the server that sends it, so a wrong clock, or one turned forward to peek, changes nothing.

The small things are shared too. Who crosses the field, who drinks at the river, who is trying two stones together: it is all worked out from the clock, with nothing remembered from one frame to the next. Two people on two phones see the same one stop to drink.

## Time

Six minutes here are a whole day there. Leave it open for a quarter of an hour and you will see houses go up. Come back tomorrow and two hundred and forty days have gone by, with everything that fits in them.

It was not always like this: the first day had other speeds, from a sprint through two weeks of bare rock to the pace of now. The whole curve is in [`src/time.js`](src/time.js).

## It forgets

A world that remembers everything gets heavier every day, until it cannot move. So this one forgets, as we do ([`src/forget.js`](src/forget.js)). The last weeks are clear. Of the years before, only what mattered is left, and the names of the last ones who are gone. Ruins disappear under the grass. An island where nobody lands any more goes back into the fog, and one day something else may come out of it.

- **A save, every sixty of their days**, in the [`world`](../../tree/world) branch. Tap a moment and your browser goes back to the save before it, and lives it again on the spot. This works for about a year and a half of theirs, two days of ours. The first 45 days can always be seen again, from the bare rock.
- **A diary, every day of ours**, in `history/`: what mattered, and every roll of the dice. The world forgets, the diary does not.

## Nobody told them about fire

There is no tech tree. There is matter, with properties, and there are hands that try things ([`src/matter.js`](src/matter.js)). A stone is hard, dry grass burns, clay is soft until it is heated. Someone strikes two stones too close to the grass, and that is fire. One people finds boats first, another one walls, another one music. Some never find fire at all.

- **What is made becomes something to make things with.** A polished piece of glass, a wall, a wall with a fire on top that can be seen from the sea.
- **Their own chemistry.** Some substances, heated together, become a new one. Which pairs, and what comes out, is decided by the seed and the first roll of the dice. There is no table of it anywhere: we do not know either.
- **Strange materials.** Now and then the sea brings something their island has never had. It only has properties and a colour. What it is good for is up to them.
- **Their own words.** Every people has its sounds, and names what it makes. Words travel by boat, with the things.
- **No picture was drawn for any of it.** Each thing is drawn from its parts.

### Does it run dry?

Most artificial worlds surprise you for a while, then repeat themselves. Making one that does not is an open problem in artificial life, called open-ended evolution. We do not claim to have solved it, but we can measure it: `npm run novelty` runs many worlds and counts how many things that had never existed one people makes in a hundred days, with parts of the engine switched off.

| Days | 0-100 | 100-200 | 200-300 | 300-400 | 400-500 | 500-600 |
| --- | --- | --- | --- | --- | --- | --- |
| Everything on | 31.7 | 27.2 | 35.2 | 36.0 | 40.2 | 38.7 |
| Needs never change | 26.7 | 29.0 | 41.8 | 40.9 | 39.6 | 41.3 |
| No chemistry | 20.7 | 11.3 | 7.5 | 4.9 | 4.6 | 4.5 |
| Neither | 21.1 | 10.0 | 5.7 | 3.5 | 3.2 | 2.6 |

Twelve worlds, 600 days. With a chemistry of its own the world keeps going, without it the world slowly runs out of ideas. Changing needs, which we expected to matter most, hardly do. What we do not know: whether it lasts for thousands of days (the properties are still a fixed list, so probably not for ever), and how to tell a new thing from a new thing that matters. If you have an idea, the file is short and the command is one line. The question and the way of asking it come from work like the [MODES toolbox](https://doi.org/10.1162/artl_a_00280) and [POET](https://www.uber.com/blog/poet-open-ended-deep-learning/).

## The dice

With a seed alone, anyone could run the code forward and read the future. So every hour a number that did not exist before falls into the world, and from that moment every random choice goes another way: the weather, who is born, who finds fire, who gets on a boat.

The number comes from [drand](https://drand.love), a public source of randomness run by many organisations together. It makes a new one every three seconds, the same for whoever asks, and nobody can have it before its time. Which one counts is settled in advance ([`src/dice.js`](src/dice.js)): the one that comes out on the hour. Your browser reads it by itself, so there is nobody in the middle, not even us, who could choose another.

What you can check, and what you cannot: from one save to the next, anyone can live those days again and must get the same world. The whole story from the first hour, no: after some time the saves in between are gone, and what is left of them is the diary.

## Keep an island

Press [Found an island](https://github.com/SimoneNuts/meanwhile-islands/issues/new?template=island.yml) and send the request. Nobody has to approve it. It closes by itself when the island is yours, and in about three minutes something rises from the sea: a bare rock with a few fish, somewhere in the fog. You cannot choose it, or tell it what to become. You are its Keeper: you watch, and you remember.

Everyone watching can see it, but nobody on the other islands knows it is there until someone finds it, or until its own people come out of the fog by themselves. It never ends, unless you [let it go](https://github.com/SimoneNuts/meanwhile-islands/issues/new?template=goodbye.yml). Then it does, and nobody knows when, or how.

One island each, for GitHub accounts that are at least a week old. Where it is, what it looks like and who will live there come from the dice. The rules are in [`scripts/keepers.mjs`](scripts/keepers.mjs), and what people write in the request is never read.

## Legends

Something happens: a star falls, a boat comes out of the fog. Whoever was there looks for a reason among the things they were doing, and picks the most unusual one. It is almost always wrong. That is how a legend starts ([`src/legends.js`](src/legends.js)).

Nobody wrote any. A legend is a small structure: what happened, where, who it was about, why, and what must be done so that it happens again, or never does. Every telling can change a piece of it. A number grows, a local hero takes the part, the reason is lost and the rule stays, two stories become one. They travel with the boats, and can be put together again from what is left in the ruins.

And they are believed. A people that thinks the sky fell because of a song stops singing. One that thinks a song brought the good year has almost three times the parties. Tap a legend and you see what really happened, and how it changed on the way.

## It goes on by itself

Everything here runs on GitHub, for free, and every piece can disappear without stopping the world:

| If this stops | This happens |
| --- | --- |
| drand | The world goes on with the last roll, and whoever reads the next one catches up |
| The AI | After some hours without a page, the world writes its own ([`src/wonders.js`](src/wonders.js)) |
| A bad page | It is left out, the rest goes on |
| A save that cannot be read | The one before takes its place |
| The workflow, which only runs when someone asks for an island or something is published | The dice keep falling and the world keeps living in the browsers. Only, without fresh saves, every day there is more to catch up with, and opening it gets slower |

## The purple dots

Once a day, a scheduled [Claude](https://claude.com) session wakes up, rolls a die and, half of the time, goes back to sleep. Every other day on average, it reads the state of the world and writes one page in [`chronicle/`](chronicle): a creature, an invention, a custom, something in the sky. It never explains why.

Those commits are written by an AI, and they are part of the world. Each page goes through [`validate.mjs`](scripts/validate.mjs), which checks it and rehearses it on a copy of the world before it can enter the real one. The full instructions are in [`AGENT.md`](AGENT.md).

## What can happen

- **Life.** Species branch, grow, hunt, freeze and vanish. Some change suddenly, for no visible reason.
- **Weather that nobody schedules.** The sea and the trees fill the air with water, the wind brings more or takes it away, the hill makes it rise. It rains when the air cannot hold it, and stops when there is not enough left. After a dry month the fields give less. After the rain there are more flowers. Lightning can bring the first fire.
- **Peoples, and no list of inventions.** They try things with what they find, and keep what works. See below.
- **A field guide that writes itself.** Tap any creature to see what it eats, who it hides from, what it came from and what it became. Nothing is listed in advance: it is read from the genes and from whoever else lives there.
- **Someone to follow.** A few inhabitants have a name, a character and something they want. Their diary is written by what really happens to the island: whoever dreams of the other side of the river has to wait until there is a bridge. Some never make it, and leave the wish to a child.
- **The space age.** They launch, build a station, find another world and send their first settlers. And someone may answer: explorers, traders, survivors, soldiers. A visit can leave a technology behind, an alliance, or a war. Sometimes the visitors are humans.
- **Endings.** They cut the last tree, argue, try one experiment too many, or just leave one night with the bread still on the table.
- **More sea.** There are always islands nobody has seen, and the fog does not show them. Where they are, what shape they have and who lives there came from the dice, not from the seed. Nine can be known at the same time: when one is lost, there is room for another.

## Friends and enemies

Peoples who meet start to mean something to each other, and nobody decides what. A lesson, a wedding, boats full of food in the hard days bring them closer. A cut net, a boat that did not come back, hunger, an old story about strangers push them apart. Close enough for long enough, they tie their boats together and help each other. Far enough, the boats come at night. Whoever wins enough raids makes the others pay part of every harvest, and its stories spread where it rules, until one day the tax boats come back empty. Islands founded by people on GitHub are part of it like any other.

## Languages

The world speaks English, because its words are part of what everybody shares. The page translates them a moment before showing them, with the sentences in [`lang/`](lang). To add a language, copy [`lang/it.txt`](lang/it.txt), change the second line of each pair, do the same with [`src/lang/legends.it.js`](src/lang/legends.it.js), and add its name in [`src/i18n.js`](src/i18n.js). `node scripts/words.mjs it` lives a few worlds and lists what is still missing.

## Grow your own

Fork it, change the numbers in [`src/config.js`](src/config.js) (`SEED` is yours, `EPOCH` is today, the hours that end in `_FROM` can stay as they are), choose how fast it goes in [`src/time.js`](src/time.js), empty `chronicle/` and `dice.json` (leave `[]`), and you have a different world.

```sh
npm install
npm run build   # dist/index.html, a single static page
npm run check   # validates the chronicle and compares two worlds
npm run state   # the world right now, in words
npm run novelty # does it keep making new things? (takes a few minutes)
```

| File | What it does |
| --- | --- |
| `src/island.js` | Climate, creatures, peoples, collapse |
| `src/archipelago.js` | Boats, encounters, new islands, the pages of the chronicle |
| `src/guide.js` | The field guide of the creatures |
| `src/lives.js` | The ones with a name, and their stories |
| `src/visits.js` | The space age and first contact |
| `src/time.js` | What time it is, and how fast their time goes |
| `src/save.js` | How a world is written down and opened again |
| `src/forget.js` | What it forgets |
| `scripts/keep.mjs` | The `world` branch: saves and dice |
| `src/dice.js` | Where the dice come from |
| `scripts/roll.mjs` | What is written down at every run of the workflow |
| `src/matter.js` | Matter, hands, needs, chemistry, words |
| `src/wonders.js` | What the world writes when nobody writes for it |
| `src/words.js` | The grammar of inventions and customs |
| `src/shape.js` | The shape of each island |
| `src/ways.js` | Where everybody walks, and when: the same for everyone who is watching |
| `src/legends.js` | What they tell each other, and believe |
| `src/i18n.js`, `lang/` | Other languages |
| `src/routes.js` | How the boats go around the land |
| `src/draw.js` | All the drawing, on a 2D canvas, with no images |
| `src/app.js` | Camera, fog, history, page |

Changing the rules changes what happens between one save and the next, so rule changes only go into a running world from an hour that has not come yet. Bug fixes in the drawing are always welcome.

## License

[MIT](LICENSE)
