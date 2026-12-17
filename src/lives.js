// The ones to know: a few inhabitants per island with a name, a character and something they want.
// They never change the world. They live inside it: what happens to the island is what happens to them.
// Own random numbers, so adding or rewriting a line here does not move a single tree.
import { rnd } from './shape.js';

const DAY = 24;
const ADULT = 13; // days
const NAMES =
  'Wick Fen Tilly Moss Juniper Pim Odd Bramble Nell Sorrel Tuck Wren Lark Ivo Mab Osk Thimble Quill Rue Pip Hazel Bo Clove Dune Elio Fable Gus Hum Inka Jot Kit Linnet Marlo Nim Otter Pebble Quince Rook Sedge Tansy Umber Vesper Willa Yarrow Zuzu Acorn Basil Cricket Dot Ember Flint Ginger Hob Iris Jasper Koa Lumen Maple Nettle Olive Pocket Reed Saffron Teasel Ula Velvet Wisp Barley Comet Dabble Eddy Finch Gully Hush Ida June Kelp Loom Mica Noor Orla Plum Ripple Skye Thistle Uno Vale Wander Alder Biscuit Cobble Drift Elm Frost Gale Holly Isle Jolly Knot Lichen Minnow Nook Oakley Poppy Rusk Shell Twill Vetch Willow Yonder Ash Birch Coral Dew Fern Lull Puddle Tumble Briar Sprig'.split(
    ' ',
  );
const TRAITS = [
  'Always the last to leave the fire.',
  'Talks to the boats.',
  'Never in a hurry.',
  'Collects things that are almost round.',
  'Laughs before the end of the story.',
  'Cannot keep a secret.',
  'Counts everything twice.',
  'Afraid of the dark, and goes out anyway.',
  'Remembers every birthday except one.',
  'Says little, notices everything.',
  'Gives things names.',
  'Hums without knowing it.',
  'Wakes up before everyone else.',
  'Gets lost on purpose.',
  'Finishes what others start.',
  'Wears the same scarf in summer.',
];
const WILD_TRAITS = {
  sea: [
    'Always swims against the current.',
    'Stays close to the surface.',
    'Goes in circles, the other way round.',
    'Never with the others.',
  ],
  small: [
    'Sleeps in a different place every night.',
    'Digs holes and forgets them.',
    'Sits down whenever it rains.',
    'Follows the same path every morning.',
  ],
  giant: ['Walks around flowers.', 'Scared of butterflies.', 'Sleeps standing up.', 'Waits for the slow ones.'],
};
// What someone can want. `ok`: does it make sense now? `done`: has the world made it happen?
const WANTS = {
  sea: {
    line: 'Wants to know what is behind the fog.',
    ok: (c) => !c.sailed,
    done: () => false, // only a boat can settle this one
    steps: [
      'Drew the horizon in the sand.',
      'Asked the fishermen how far is far.',
      'Stood on the shore until it was too dark to see.',
    ],
    title: 'sees the other side',
    won: 'Was in the boat. There was something behind the fog, after all.',
  },
  stars: {
    line: 'Wants to know what the stars are.',
    ok: (c) => !c.knows.stars,
    done: (c) => c.knows.stars,
    steps: [
      'Counted up to three hundred, then a cloud came.',
      'Gave a name to the brightest one.',
      'Climbed the hill to be a little closer.',
    ],
    title: 'looks through the dome',
    won: 'Looked up through the dome, the first night. Did not say a word until breakfast.',
  },
  tall: {
    line: 'Wants to build something taller than the hill.',
    ok: (c) => !c.knows.tower && !c.knows.lighthouse,
    done: (c) => c.knows.tower || c.knows.lighthouse,
    steps: ['Stacked stones. They fell.', 'Stacked stones again. They fell more slowly.', 'Measured the hill with a rope.'],
    title: 'made something tall',
    won: 'It stands. From the top you can see both shores.',
  },
  words: {
    line: 'Wants to find a way to keep words.',
    ok: (c) => !c.knows.writing,
    done: (c) => c.knows.writing,
    steps: [
      'Tied a knot for each thing to remember.',
      'Forgot what the third knot was for.',
      'Scratched a small bird on a stone.',
    ],
    title: 'kept a word',
    won: 'Wrote one word on a stone. It was still there the next morning.',
  },
  bridge: {
    line: 'Wants to have breakfast on the other side of the river.',
    ok: (c) => c.river && !c.knows.crossing,
    done: (c) => c.knows.crossing,
    steps: [
      'Threw a piece of bread across. A bird took it.',
      'Waved at the other bank, just in case.',
      'Got wet up to the ears.',
    ],
    title: 'has breakfast on the other side',
    won: 'Crossed at dawn with a basket. The bread tasted the same. Was happy anyway.',
  },
  before: {
    line: 'Wants to know who lived here before.',
    ok: (c) => c.ruins,
    done: (c) => c.relic,
    steps: [
      'Found a spoon. It is too big for anyone here.',
      'Sat inside an empty house for an afternoon.',
      'Asked the oldest ones. They looked away.',
    ],
    title: 'knows a little more',
    won: 'Understood one thing about them: they also left a light on for whoever was late.',
  },
  tree: {
    line: 'Is growing a tree from a seed no one recognises.',
    ok: () => true,
    done: (c, p) => c.n - p.want.n > 34 * DAY && c.calm,
    steps: ['Two leaves.', 'Moved it away from the wind.', 'Told it about the day. It seems to help.'],
    title: 'has a tree',
    won: 'It flowered. The flowers are a colour that has no name yet.',
  },
  song: {
    line: 'Is looking for the end of a song.',
    ok: () => true,
    done: (c, p) => c.party > p.want.n + 8 * DAY,
    steps: [
      'Has the first part. Sings it to the hens, who are not hens.',
      'Thought it was finished. It was not.',
      'Heard the next note in the mill, or in a dream.',
    ],
    title: 'found the end of the song',
    won: 'Sang it at the party, all of it. Someone asked to hear it again.',
  },
  giant: {
    line: 'Wants to be friends with a giant.',
    ok: (c) => c.giants,
    done: (c, p) => c.giants && c.n - p.want.n > 22 * DAY,
    steps: ['Left an apple on a rock.', 'The apple was gone. Left two.', 'Stood very still while something very large breathed.'],
    title: 'has a very large friend',
    won: 'Fell asleep against the side of a giant. The giant did not move all night.',
  },
  dream: {
    line: 'Is trying to remember a dream.',
    ok: () => true,
    done: (c, p) => c.n - p.want.n > 40 * DAY,
    steps: ['There was a door in it.', 'There was a door, and behind it the sea.', 'Tried sleeping on the other side. Nothing.'],
    title: 'remembered',
    won: 'Remembered the dream, all at once, while peeling an apple. Told no one.',
  },
};
const DEEDS = {
  fire: ['Lit the first fire, then was afraid to sleep.', 'fire keeper'],
  tools: ['Broke a stone by accident. Then broke another one on purpose.', 'maker'],
  tent: ['Put up the first tent. It leaned a little.', 'builder'],
  hut: ['Built the first house. Opened and closed the door all afternoon.', 'builder'],
  field: ['Planted the first seeds and sat down next to them.', 'gardener'],
  boats: ['Built the first boat. Went around the island twice.', 'boat builder'],
  crossing: ['Laid the last plank of the bridge.', 'builder'],
  orchard: ['Planted the orchard. Will not see all of it grow.', 'gardener'],
  lanterns: ['Hung the first lantern.', 'lamplighter'],
  mill: ['Convinced everyone that the wind could be useful.', 'miller'],
  masonry: ['Built the first wall. Leaned on it all day.', 'mason'],
  writing: ['Drew the first marks. Says they mean something.', 'scribe'],
  market: ['Opened the first stall. Gave away more than was sold.', 'trader'],
  tower: ['Set the tower clock. Nobody knew what time to put.', 'clock keeper'],
  lighthouse: ['Lit the lighthouse for the first time.', 'lighthouse keeper'],
  festival: ['Had the idea of the party. Danced badly, and a lot.', ''],
  stars: ['Opened the dome for the first time.', 'stargazer'],
  flight: ['Left the ground. Waved. Got smaller.', 'flyer'],
  rocket: ['Keeps a drawing of something very tall under the bed.', 'dreamer'],
};
const PLACE = {
  'lighthouse keeper': 'the lighthouse',
  miller: 'the mill',
  gardener: 'the fields',
  'clock keeper': 'the clock',
  lamplighter: 'the lanterns',
  stargazer: 'the dome',
  'fire keeper': 'the fire',
  scribe: 'the marks',
  'boat builder': 'the boats',
};
// Ordinary days. [line, when it can happen]
const SMALL = [
  ['Spent the day with {f}, doing nothing in particular.', (c) => c.f],
  ['Had an argument with {f} about a bucket.', (c) => c.f && c.knows.tools],
  ['Made peace with {f}. The bucket was never found.', (c) => c.f && c.said('bucket')],
  ['Taught {f} a game. Lost.', (c) => c.f],
  ['Is not speaking to {f}. {f} has not noticed.', (c) => c.f],
  ['Walked around the whole island. It took until sunset.'],
  ['Found a shell that sounds like rain.'],
  ['Slept all day. Nobody minded.'],
  ['Saw something move in the water. It saw something move on the shore.'],
  ['Carved a small bird. It looks like a potato.', (c) => c.knows.tools],
  ['Forgot something on the fire. Everyone ate it anyway.', (c) => c.knows.fire],
  ['Told a story by the fire. Changed the ending.', (c) => c.knows.fire],
  ['Painted the door blue, then green, then blue.', (c) => c.knows.hut],
  ['Fixed a roof for someone who had not asked.', (c) => c.knows.hut],
  ['Grew a pumpkin too big to move. Lives around it.', (c) => c.knows.field],
  ['Brought back a net full of stars. They were starfish.', (c) => c.knows.boats],
  ['Crossed the bridge six times, to be sure.', (c) => c.knows.crossing],
  ['Left a lantern lit for someone who was late.', (c) => c.knows.lanterns],
  ['Got flour in both ears.', (c) => c.knows.mill],
  ['Swapped a hat for a better story.', (c) => c.knows.market],
  ['Wrote a letter and put it in the sea.', (c) => c.knows.writing && c.knows.boats],
  ['Was late, for the first time in history.', (c) => c.knows.tower],
  ['Watched a light go across the sky, very slowly.', (c) => c.knows.stars],
  ['Built someone out of snow. Gave them the scarf.', (c) => c.snow],
  ['Looked for the sun. Found a lighter part of the grey.', (c) => c.dark],
  ['Planted something where the ash was.', (c) => c.dark],
  ['Picked flowers, then felt bad about it.', (c) => c.flowers],
  ['Sat under the pink tree until the petals stopped.', (c) => c.flowers],
  ['Walked through the old ruins and did not touch anything.', (c) => c.ruins],
  ['Followed a giant for an hour, stepping in the footprints.', (c) => c.giants],
  ['Has started saying "when I was your age".', (c) => c.old],
  ['Sits by the door most of the day now. Knows everyone by their steps.', (c) => c.old && c.knows.hut],
];
const CHILD = [
  'Asked why, eleven times.',
  'Learned to swim by falling in.',
  'Has a tooth missing and shows it to everyone.',
  'Hid so well that everyone started to worry.',
  'Carried a stone home. It is called {f}.',
  'Was told not to go near the water. Went near the water.',
];
const WILD = {
  sea: [
    'Looked at the shore for a long time.',
    'Swam around the island. Started again.',
    'Hid under a rock until the storm had passed.',
    'Found warm water near the river.',
    'Jumped. There was no reason.',
    'Followed a smaller one by mistake.',
  ],
  small: [
    'Found a place in the sun and kept it.',
    'Ran away from a leaf.',
    'Shared a hole with someone else for the night.',
    'Watched the waterfall all morning.',
    'Ate something blue. Seems fine.',
    'Stood on two legs for a moment, to see better.',
  ],
  giant: [
    'Lay down, and it counted as a hill.',
    'Drank from the river. It went down a little.',
    'Let the small ones sleep in the shade.',
    'Called out once, at dusk. Something answered.',
    'Scratched against a tree. There was a tree.',
    'Stood in the rain with closed eyes.',
  ],
};

export class Lives {
  constructor(m, k, seed, recent) {
    this.m = m;
    this.k = k;
    this.r = rnd((Math.imul(seed, 613) + k * 92821 + 7) | 0);
    this.recent = recent; // names used lately, shared by the whole world
    this.all = [];
    this.tales = []; // the part of their lives that ends up in the history of the world
    this.who = new Map(); // event of the island -> the one who was there
    this.next = 0;
    this.at = -1;
    this.sailed = 0;
    this.party = 0;
    this.relic = 0;
    this.guest = null;
    this.about = null;
  }
  pick(a) {
    return a[(this.r() * a.length) | 0];
  }
  cast(n = this.m.n) {
    return this.all.filter((p) => p.came <= n && (!p.end || p.end > n) && !(p.away && p.away[0] <= n && p.away[1] > n));
  }
  get(id) {
    return this.all.find((p) => p.id === id);
  }
  note(p, t, big) {
    p.diary.push({ n: this.m.n, t, ...(big ? { big: 1 } : {}) });
  }
  tale(p, t, x) {
    this.tales.push({ n: this.m.n, k: 'life', t, x, who: p.id });
  }
  // once the world forgets, counting those who are left is not enough to tell them apart
  id() {
    return this.born === undefined ? this.k * 10000 + this.all.length + 1 : this.k * 1e7 + 1e6 + ++this.born;
  }
  name() {
    let n = '';
    for (let i = 0; i < 60; i++) {
      n = this.pick(NAMES);
      if (!this.recent.includes(n) && !this.all.slice(-60).some((p) => p.name === n)) break;
    }
    this.recent.push(n);
    if (this.recent.length > 96) this.recent.shift();
    return n;
  }
  add(o) {
    const n = this.m.n,
      p = {
        id: this.id(),
        name: this.name(),
        born: n,
        came: n,
        end: 0,
        kin: { parents: [], kids: [], partner: 0 },
        diary: [],
        life: 52 + this.r() * 50,
        look: { sc: (this.r() * 6) | 0, hat: this.r() < 0.3, flower: this.r() < 0.3, t: this.r() },
        ...o,
      };
    this.all.push(p);
    return p;
  }
  // everything someone could notice about the island right now
  see(p) {
    const m = this.m,
      P = m.peoples.find((q) => q.lineage === p.line);
    return {
      n: m.n,
      knows: P?.knows || {},
      river: !!m.geo.br,
      ruins: m.B.some((b) => b.r && b.p !== p.line),
      giants: m.L.some((l) => l.g.land > 0.5 && l.g.size > 0.55),
      snow: m.snow > 0.3,
      dark: m.dust > 0.3,
      calm: m.dust < 0.2,
      flowers: m.flow > 0.4,
      old: this.age(p) > p.life - 14,
      sailed: this.sailed,
      party: this.party,
      relic: this.relic > (p.want?.n ?? 0),
      said: (w) => p.diary.some((d) => d.t.includes(w)),
    };
  }
  age(p) {
    return (this.m.n - p.born) / DAY;
  }
  want(p, k, from) {
    if (!k) {
      const c = this.see(p),
        taken = this.cast().map((q) => q.want && !q.want.done && q.want.k),
        can = Object.keys(WANTS).filter((w) => WANTS[w].ok(c) && !taken.includes(w));
      if (!can.length) return;
      k = this.pick(can);
    }
    p.want = { k, n: this.m.n, line: WANTS[k].line, step: 0, done: 0, ...(from ? { from } : {}) };
  }
  fulfil(p) {
    const W = WANTS[p.want.k];
    p.want.done = this.m.n;
    this.note(p, W.won, 1);
    this.tale(p, `${p.name} ${W.title}`, W.won);
  }
  // ---------- beginnings and endings ----------
  people(line) {
    const l = this.m.L.find((o) => o.id === line);
    if (!l) return;
    for (const p of this.cast())
      if (p.kind === 'wild' && p.line === line) {
        p.kind = 'folk';
        p.life = Math.max(p.life, this.age(p) + 45);
        this.note(p, 'Sat down in the circle with the others, and stayed.', 1);
        if (this.age(p) < ADULT) p.born = this.m.n - (ADULT + 4) * DAY;
        p.trait = this.pick(TRAITS);
        this.want(p);
      }
    if (this.guest) {
      const o = this.guest;
      this.guest = null;
      const p = this.add({
        ...o,
        id: this.id(),
        line,
        g: { ...l.g },
        came: this.m.n,
        diary: [...o.diary],
        kin: { parents: [], kids: [], partner: 0 },
      });
      this.recent.pop(); // keeps the old name
      this.note(p, 'Did not get back on the boat. This is home now.', 1);
    }
    for (let i = 0; i < 3; i++)
      this.grown(
        line,
        l.g,
        ['Was there the first evening, in the circle.', 'Sat down first. Was tired.', 'Brought the stones to sit on.'][i],
      );
  }
  grown(line, g, first) {
    const p = this.add({
      kind: 'folk',
      line,
      g: { ...g },
      trait: this.pick(TRAITS),
      born: this.m.n - Math.round(ADULT + 2 + this.r() * 18) * DAY,
    });
    this.note(p, first, 1);
    this.want(p);
    return p;
  }
  child(a, b, g) {
    const p = this.add({ kind: 'folk', line: a.line, g: { ...g }, trait: this.pick(TRAITS) });
    for (const q of [a, b])
      if (q) {
        p.kin.parents.push(q.id);
        q.kin.kids.push(p.id);
        this.note(q, `${p.name} was born.`, 1);
      }
    this.note(p, b ? `Born to ${a.name} and ${b.name}.` : `Born to ${a.name}.`, 1);
    this.tale(
      p,
      `${p.name} is born`,
      b ? `The first days with ${a.name} and ${b.name}. Nobody is sleeping much.` : `${a.name} is showing everyone.`,
    );
  }
  // the last line of a life, then what is left of it goes to someone else
  over(p, how, line) {
    const m = this.m;
    p.end = m.n;
    p.how = how;
    if (line) this.note(p, line, 1);
    const open = p.want && !p.want.done && p.kind === 'folk';
    if (how !== 'old') return;
    const did = p.diary.find((d) => d.deed),
      x = [
        did ? did.t : p.trait,
        p.want?.done
          ? `${WANTS[p.want.k].won}`
          : open
            ? `${p.want.line} Never did.`
                .replace('Wants', 'Wanted')
                .replace('Is growing', 'Was growing')
                .replace('Is looking', 'Was looking')
                .replace('Is trying', 'Was trying')
            : '',
      ].join(' ');
    this.tale(p, `Goodbye, ${p.name}`, x.trim());
    for (const q of this.cast())
      if (q.kin.partner === p.id || p.kin.kids.includes(q.id)) this.note(q, `Said goodbye to ${p.name}.`, 1);
    const heirs = this.cast().filter((q) => q.kind === 'folk' && this.age(q) > ADULT - 4),
      kid = heirs.find((q) => p.kin.kids.includes(q.id)),
      heir = kid || (heirs.length ? this.pick(heirs) : null);
    if (!heir) return;
    if (PLACE[p.role] && !heir.role) {
      heir.role = p.role;
      this.note(heir, `Looks after ${PLACE[p.role]} now, the way ${p.name} did.`, 1);
      if (p.role === 'lighthouse keeper')
        this.tale(heir, 'The light stayed on', `${heir.name} went up to the lighthouse in ${p.name}'s place.`);
    }
    if (open && p.want.k !== 'dream' && (!heir.want || heir.want.done || kid)) {
      this.want(heir, p.want.k, p.name);
      this.note(heir, `Is going to finish what ${p.name} started.`, 1);
    }
  }
  // someone gets on the boat and does not come back
  leave() {
    const can = this.cast().filter((p) => p.kind === 'folk' && this.age(p) > ADULT && this.age(p) < p.life - 20);
    if (can.length < 2) return null;
    const p = can.find((q) => q.want?.k === 'sea') || this.pick(can);
    this.over(p, 'left', 'Got on the boat with a small bag.');
    return p;
  }
  sail() {
    this.sailed = this.m.n;
    const can = this.cast().filter((p) => p.kind === 'folk' && this.age(p) > ADULT);
    if (!can.length) return null;
    const p = can.find((q) => q.want?.k === 'sea' && !q.want.done);
    if (p) this.fulfil(p);
    const q = p || this.pick(can);
    if (!p) this.note(q, 'Was in the boat that went through the fog.', 1);
    return q;
  }
  // ---------- what happens to the island happens to them ----------
  hear(e) {
    const m = this.m,
      folk = this.cast().filter((p) => p.kind === 'folk'),
      adults = folk.filter((p) => this.age(p) > ADULT),
      one = (a = adults) => (a.length ? this.pick(a) : null);
    let p = null;
    if (e.k === 'people') this.people(e.id);
    else if (e.k === 'leap' && e.t === 'Someone leaves the water') {
      const l = m.L.find((o) => o.id === e.id);
      if (!l) return;
      p = this.cast().find((q) => q.kind === 'wild' && q.line === l.parent);
      if (p) {
        p.line = l.id;
        p.g = { ...l.g };
      } else p = this.beast(l);
      p.life = Math.max(p.life, this.age(p) + 14);
      this.note(p, 'Put a foot on the shore. Took it back. Then put it down again.', 1);
    } else if (e.k === 'discovery') {
      const P = m.peoples.find((q) => q.lineage === e.id),
        key = P && Object.keys(P.knows).find((k) => P.knows[k] === e.n);
      p = one(adults.filter((q) => !q.role)) || one();
      if (p && DEEDS[key]) {
        this.note(p, DEEDS[key][0], 1);
        p.diary.at(-1).deed = 1;
        if (!p.role && DEEDS[key][1]) p.role = DEEDS[key][1];
      }
    } else if (e.k === 'invention') {
      p = one();
      const v = m.peoples.find((q) => q.lineage === e.id)?.inventions?.at(-1);
      if (p && v) {
        this.note(p, `Finished ${v.ref}. ${e.x}`, 1);
        p.diary.at(-1).deed = 1;
        p.role ||= 'inventor';
      }
    } else if (e.k === 'festival') {
      this.party = m.n;
      const free = adults.filter((q) => !q.kin.partner && !q.kin.parents.length);
      const all = free.length > 1 ? free : adults.filter((q) => !q.kin.partner);
      if (all.length > 1) {
        p = one(all);
        const q = one(
          all.filter(
            (o) =>
              o !== p &&
              !p.kin.parents.includes(o.id) &&
              !p.kin.kids.includes(o.id) &&
              !(o.kin.parents.length && o.kin.parents[0] === p.kin.parents[0]),
          ),
        );
        if (q) {
          this.note(p, `Danced with ${q.name} until very late.`, 1);
          this.note(q, `Danced with ${p.name} until very late.`, 1);
          if (this.r() < 0.6) {
            p.kin.partner = q.id;
            q.kin.partner = p.id;
          }
        }
      }
    } else if (e.k === 'meteor') {
      for (const q of this.cast())
        this.note(
          q,
          this.pick([
            'Saw the star fall. Did not move for a long time.',
            'Was looking the other way. Felt it anyway.',
            'Thought it was beautiful, for a moment.',
          ]),
          1,
        );
    } else if (e.k === 'volcano') {
      p = one(this.cast());
      if (p)
        this.note(
          p,
          p.kind === 'folk' ? "Swept ash off the doorstep, then off the neighbours' doorstep." : 'Slept far from the hill.',
        );
    } else if (e.k === 'frost') {
      p = one(this.cast());
      if (p) this.note(p, 'Touched the snow with one finger, to check.');
    } else if (e.k === 'damage') {
      p = one();
      const f = p && one(adults.filter((q) => q !== p));
      if (p)
        this.note(
          p,
          f ? `Lost a roof. Slept at ${f.name}'s.` : 'Lost a roof. Slept under the stars, pretending it was a choice.',
        );
    } else if (e.k === 'relic') {
      this.relic = m.n;
      p = one(adults.filter((q) => q.want?.k === 'before')) || one();
      if (p) this.note(p, 'Stood in front of the old houses for a long time.');
    } else if (e.k === 'custom') {
      p = one();
      if (p) this.note(p, 'Started something without meaning to. ' + e.x);
    } else if (e.k === 'war') {
      p = one();
      if (p)
        this.note(
          p,
          e.t === 'A raid'
            ? 'Saw the boats too late. Carried what could be carried.'
            : e.t === 'The raid failed'
              ? 'Kept a fire going on the shore all night. It worked.'
              : 'Looked at the sea for a long time, and did not say anything.',
          e.t !== 'A raid' ? 1 : 0,
        );
    } else if (e.k === 'ally' && e.t === 'A wedding across the sea') {
      p = one();
      if (p) this.note(p, 'Danced with someone from across the sea. Wants to learn their words.');
    } else if (e.k === 'peace') {
      p = one();
      if (p) this.note(p, 'Was on the beach when peace was made. Will tell it for years.', 1);
    } else if (e.k === 'meeting') {
      p = one();
      if (p) this.note(p, 'Spent the evening with the people from the boats. Nobody understood a word. It went well.');
    } else if (e.k === 'mystery' || e.k === 'wonder') {
      const a = this.about;
      this.about = null;
      p = (a && this.cast().find((q) => q.name === a)) || (!a && one(this.cast()));
      if (p)
        this.note(
          p,
          a
            ? e.x
            : this.pick([
                'Saw it too, and says so to anyone who asks.',
                'Noticed before the others. Said nothing.',
                'Talks about nothing else.',
              ]),
          !!a,
        );
    } else if (e.k === 'ruins') {
      const gone = folk.filter((q) => q.line === e.id),
        night = m.history.some((o) => o.n === e.n && o.t === 'One night they left'),
        last = gone.length && this.pick(gone);
      for (const q of gone)
        this.over(
          q,
          night ? 'left' : 'lost',
          q === last
            ? night
              ? 'Was the last one by the fire. Left it lit.'
              : 'Was the last one by the fire.'
            : night
              ? 'Left one night with the others. The bread was still warm.'
              : 'Nobody knows what became of them.',
        );
      p = last || null;
    }
    if (p) this.who.set(e, p.id);
  }
  beast(l) {
    const t = l.g.land < 0.5 ? 'sea' : l.g.size > 0.55 ? 'giant' : 'small';
    return this.add({
      kind: 'wild',
      line: l.id,
      g: { ...l.g },
      species: l.name,
      life: 18 + this.r() * 26,
      trait: this.pick(WILD_TRAITS[t]),
    });
  }
  step() {
    const m = this.m;
    if (m.n === this.at) return;
    this.at = m.n;
    while (this.next < m.history.length) this.hear(m.history[this.next++]);
    if (m.n % 6) return;
    const r = () => this.r(),
      dt = 6 / DAY,
      P = m.people,
      now = this.cast();
    for (const p of now) {
      const l = m.L.find((o) => o.id === p.line),
        a = this.age(p);
      if (p.kind === 'wild') {
        if (!l) {
          this.over(
            p,
            'lost',
            this.pick(['Was one of the last.', 'Looked around for the others.', 'Went further out than usual.']),
          );
          continue;
        }
        p.g = { ...l.g };
        p.species = l.name;
        if (a > p.life) {
          this.over(p, 'old', this.pick(['Found a quiet place and stayed there.', 'Grew very slow, and then still.']));
          continue;
        }
        if (r() < 0.16 * dt)
          this.day(
            p,
            WILD[l.g.land < 0.5 ? 'sea' : l.g.size > 0.55 ? 'giant' : 'small'].map((t) => [t]),
          );
        continue;
      }
      if (l) p.g = { ...l.g };
      if (a > p.life && r() < 0.2 * dt) {
        this.over(
          p,
          'old',
          this.pick([
            'Fell asleep by the fire, very old, and did not wake up.',
            'Stopped getting up in the mornings. Everyone came by.',
            'Asked to see the sea once more. Saw it.',
          ]),
        );
        continue;
      }
      const w = p.want,
        c = this.see(p);
      if (w && !w.done) {
        if (c.n - w.n > 6 * DAY && WANTS[w.k].done(c, p)) this.fulfil(p);
        else if (w.step < 3 && r() < 0.08 * dt) this.note(p, WANTS[w.k].steps[w.step++]);
      } else if (a > ADULT && r() < (w ? 0.04 : 0.4) * dt) {
        const had = p.want;
        this.want(p);
        if (p.want !== had)
          this.note(p, had ? 'Has something new in mind.' : 'Is not little any more, and has something in mind.');
      }
      if (r() < 0.1 * dt) this.day(p, a < ADULT ? CHILD.map((t) => [t]) : SMALL);
    }
    // someone new to follow
    const folk = now.filter((p) => p.kind === 'folk' && !p.end),
      wild = now.filter((p) => p.kind === 'wild' && !p.end);
    if (P && folk.length < Math.min(6, 3 + ((P.pop / 10) | 0)) && P.pop > 6 && r() < 0.14 * dt) {
      const l = m.L.find((o) => o.id === P.lineage),
        a = folk.filter((p) => this.age(p) > ADULT && this.age(p) < p.life - 12),
        pair = a.find((p) => p.kin.partner && a.some((q) => q.id === p.kin.partner) && p.kin.kids.length < 3);
      if (l && pair) this.child(pair, this.get(pair.kin.partner), l.g);
      else if (l && a.length && r() < 0.5) this.child(this.pick(a), null, l.g);
      else if (l)
        this.grown(
          P.lineage,
          l.g,
          this.pick([
            'Moved closer to the fire. Nobody remembers a time before.',
            'Used to live up the hill, alone. Came down for soup.',
            'Had always been there. Someone finally asked for a name.',
            'Arrived with a bag and no explanation.',
          ]),
        );
    }
    if (wild.length < (P ? 1 : 2) && m.n > 12 && r() < 0.3 * dt) {
      const can = m.L.filter(
        (l) => l.pop > 4 && l.id !== P?.lineage && (!P || l.g.land > 0.5) && !wild.some((p) => p.line === l.id),
      );
      if (can.length) {
        const land = can.filter((l) => l.g.land > 0.5);
        this.beast(this.pick(land.length ? land : can));
      }
    }
  }
  day(p, lines) {
    const near = this.cast().filter((q) => q !== p && q.kind === p.kind),
      f = near.length ? this.pick(near) : null,
      c = { ...this.see(p), f },
      can = lines.filter(([t, ok]) => (!t.includes('{f}') || f) && (!ok || ok(c)) && !p.diary.some((d) => d.s === t));
    if (!can.length) return;
    const s = this.pick(can)[0];
    p.diary.push({ n: this.m.n, t: s.replaceAll('{f}', f?.name), s });
  }
}
