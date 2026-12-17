![Meanwhile Islands](brand/cover.png)

# Meanwhile Islands

**A tiny world that goes on without you.**

### [Look at the world right now](https://simonenuts.github.io/meanwhile-islands/)

There is one sea, and it is the same for everyone. You can look around, zoom in and scroll back through the past. You cannot touch anything.

It starts with a bare rock and something swimming. After that, nobody decides: creatures leave the water, giants come and go, someone sits down in a circle and lights a fire. They build boats, the fog lifts, and there are other islands, which have been living their own lives all along. Sometimes a whole people disappears, and whoever comes next finds the houses.

![One island, from bare rock to village](brand/growing.gif)

*The pictures come from a rehearsal world: here, 105 days in eleven seconds. The real one began on 17 December 2026, and nobody has seen how it goes.*

## How can it be the same for everyone without a server?

The world is a function of three things: a seed, the time, and the dice that have fallen so far. Your browser replays every hour since day one in a moment, and lands exactly where everybody else does.

For this to work, the simulation only uses `+ - * /` and `sqrt`, with integer random numbers and a home-made sine, because `Math.sin` is allowed to differ between browsers. `npm run check` runs two worlds for 400 days and compares them.

Two small things keep it honest and quick:

- **The time is not yours.** The page takes it from the server that sends it, so a wrong clock, or one turned forward to peek, changes nothing.
- **A save, once a day.** A scheduled build works out the whole history from the beginning and writes down the result. The page starts from there and only lives through the last few days. The save is a shortcut, not a source of truth: the check saves and reopens one of its two worlds along the way, and without a save the page starts from the bare rock. Tap an old moment and your browser lives the past again, on the spot.

The small things are shared too. Who crosses the field, who drinks at the river, who is trying two stones together: it is all worked out from the clock, with nothing remembered from one frame to the next. Two people on two phones see the same one stop to drink.

## Time

Deep time runs fast, history runs slow. The first three hours were a sprint through two weeks of bare rock. For the first days, half an hour of ours is a whole day of theirs. Then their time slows down, and after two months their days are our days. The curve is in [`src/time.js`](src/time.js).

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
| Everything on | 26.6 | 27.0 | 39.3 | 36.8 | 37.7 | 38.5 |
| Needs never change | 20.3 | 24.2 | 40.1 | 38.0 | 37.3 | 40.0 |
| No chemistry | 18.9 | 12.2 | 7.6 | 6.8 | 5.5 | 4.6 |
| Neither | 18.3 | 8.8 | 6.5 | 4.3 | 3.2 | 2.8 |

Eight worlds, 600 days. With a chemistry of its own the world keeps going, without it the world slowly runs out of ideas. Changing needs, which we expected to matter most, hardly do. What we do not know: whether it lasts for thousands of days (the properties are still a fixed list, so probably not for ever), and how to tell a new thing from a new thing that matters. If you have an idea, the file is short and the command is one line. The question and the way of asking it come from work like the [MODES toolbox](https://doi.org/10.1162/artl_a_00280) and [POET](https://www.uber.com/blog/poet-open-ended-deep-learning/).

## The dice

With a seed alone, anyone could run the code forward and read the future. So once a day a number that did not exist before falls into the world, an hour ahead, and from that moment every random choice goes another way: the weather, who is born, who finds fire, who gets on a boat.

The number comes from [drand](https://drand.love), a public source of randomness run by many organisations together. Each roll is written in [`dice.json`](dice.json) with its round, so anyone can check that nobody picked it. The past is written down, the future does not exist yet.

## It goes on by itself

Everything here runs on GitHub, for free, and every piece can disappear without stopping the world:

| If this stops | This happens |
| --- | --- |
| drand | GitHub's machine rolls its own number |
| The daily roll | The world goes on with the last one |
| The AI | After a week or so without a page, the world starts writing its own ([`src/wonders.js`](src/wonders.js)) |
| A bad page | It is left out, the rest goes on |
| The daily save | The page starts from the bare rock and takes a moment longer |
| Every commit, for good | The site stays online and the world keeps living in the browsers |

## The purple dots

Once a day, a scheduled [Claude](https://claude.com) session wakes up, rolls a die and, most of the time, goes back to sleep. Every four or five days on average, it reads the state of the world and writes one page in [`chronicle/`](chronicle): a creature, an invention, a custom, something in the sky. It never explains why.

Those commits are written by an AI, and they are part of the world: the git log is its diary. Each page goes through [`validate.mjs`](scripts/validate.mjs), which checks it and rehearses it on a copy of the world before it can enter the real one. The full instructions are in [`AGENT.md`](AGENT.md).

## What can happen

- **Life.** Species branch, grow, hunt, freeze and vanish. Some change suddenly, for no visible reason.
- **Weather that nobody schedules.** The sea and the trees fill the air with water, the wind brings more or takes it away, the hill makes it rise. It rains when the air cannot hold it, and stops when there is not enough left. After a dry month the fields give less. After the rain there are more flowers. Lightning can bring the first fire.
- **Peoples, and no list of inventions.** They try things with what they find, and keep what works. See below.
- **A field guide that writes itself.** Tap any creature to see what it eats, who it hides from, what it came from and what it became. Nothing is listed in advance: it is read from the genes and from whoever else lives there.
- **Someone to follow.** A few inhabitants have a name, a character and something they want. Their diary is written by what really happens to the island: whoever dreams of the other side of the river has to wait until there is a bridge. Some never make it, and leave the wish to a child.
- **The space age.** They launch, build a station, find another world and send their first settlers. And someone may answer: explorers, traders, survivors, soldiers. A visit can leave a technology behind, an alliance, or a war. Sometimes the visitors are humans.
- **Endings.** They cut the last tree, argue, try one experiment too many, or just leave one night with the bread still on the table.
- **More sea.** Islands never run out. New ones are made as the fog opens.

## Grow your own

Fork it, change the numbers in [`src/config.js`](src/config.js) (`HANDS_FROM` and `SKY_FROM` can be 0), empty `chronicle/` and `dice.json` (leave `[]`), and you have a different world.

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
| `src/save.js` | The daily save |
| `src/matter.js` | Matter, hands, needs, chemistry, words |
| `src/wonders.js` | What the world writes when nobody writes for it |
| `src/words.js` | The grammar of inventions and customs |
| `src/shape.js` | The shape of each island |
| `src/ways.js` | Where everybody walks, and when: the same for everyone who is watching |
| `src/draw.js` | All the drawing, on a 2D canvas, with no images |
| `src/app.js` | Camera, fog, history, page |

Changing the rules changes the past too, so rule changes never go into a world that is already running. Bug fixes in the drawing are always welcome.

## License

[MIT](LICENSE)
