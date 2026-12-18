// How a moment is told. The world writes down what happened in a few plain words, and often the same ones: a star falls on
// ten islands and ten times it is "A star fell". Here it is told the way a storyteller would, a little differently each time.
// Only the telling changes, never what happened, and the same moment is told the same way to everyone.

// one of the ways, always the same one for this moment
const pick = (e, a, salt = 0) => {
  let h = Math.imul((e.i ?? 0) + 7, 0x9e3779b1) ^ Math.imul((e.n ?? 0) + salt * 101, 0x85ebca6b);
  h ^= h >>> 15;
  h = Math.imul(h, 0x2c1b3c6d);
  h ^= h >>> 12;
  return a[(h >>> 0) % a.length];
};
const fill = (s, o) => s.replace(/\{(\w+)\}/g, (_, k) => o[k] ?? '');

// [title, text]. {P}: the people, as "the Solwicks"
const WAYS = {
  // a star falls: with nobody there, and with someone looking
  meteor: {
    t: 'A light in the sky',
    empty: [
      ['A light in the sky', 'A star fell. Then came the dark.'],
      ['A star came down', 'It crossed the whole sky without a sound, and went out behind the sea. Then the dust came.'],
      ['Something burning', 'A light fell into the sea, close by. For days the sun was only a pale coin.'],
      ['The sky cracks open', 'A streak of fire, a roar, then silence. Half of what lived here did not see the spring.'],
    ],
    folk: [
      ['A light in the sky', 'A star fell. Then came the dark.'],
      ['A star came down', 'For a moment the night was as bright as noon. Then the dark came back, and it stayed for days.'],
      ['Something burning', 'Everyone looked up at the same moment. Nobody agrees on its colour. Everyone agrees on the dust.'],
      ['The sky cracks open', 'A streak of fire over the roofs, then a roar from the sea. In the morning the sun was grey.'],
    ],
  },
  beginning: {
    t: 'Something moves',
    all: [
      ['Something moves', 'The island is bare rock. But in the sea, something has started to swim.'],
      ['Life, in the shallows', 'Nothing grows on the rock yet. In the warm water by the shore, something small is moving.'],
      ['The first swimmers', 'A bare rock, and the sea all around. Look closely: something in the water is alive.'],
      ['A flicker in the water', 'No grass, no trees, no one. Only a few tiny shapes, darting where the waves are calm.'],
    ],
  },
  volcano: {
    t: 'The hill is smoking',
    all: [
      ['The hill is smoking', 'Days of ash. After that, the soil will be richer.'],
      ['The hill wakes up', 'It rumbles at night. Ash falls like grey snow, and everything tastes of smoke.'],
      ['Smoke from the hill', 'A grey plume all day long. The birds have moved to the other side of the island.'],
      ['Ash on the leaves', 'The hill coughed for days. When the rain washes the ash away, the ground will be good for seeds.'],
    ],
  },
  frost: {
    t: 'Snow arrives',
    all: [
      ['Snow arrives', 'The island is white. The furry ones will manage.'],
      ['The first snow', 'It fell all night, without a sound. In the morning every track on the island was new.'],
      ['White everywhere', 'The beach, the hill, the roofs: all the same colour. Only the sea stays dark.'],
    ],
  },
  end: {
    t: 'An experiment',
    all: [
      ['The last experiment', 'They were trying to improve {what}. There was a light until morning, and then nobody came out.'],
      ['A light until morning', 'They were working on {what}, all of them, all night. In the morning the village was silent.'],
    ],
  },
};
// a people is born: who they are, said each time in another way
const BORN = [
  'They sat down in a circle, and never left.',
  'One evening they all came back to the same fire. They have done it every evening since.',
  'They started giving each other names. Then they gave one to themselves.',
  'Someone drew a circle in the sand, and everyone stepped inside.',
  'They began to wait for each other before eating. That is how it starts.',
];
const BORN_TITLE = ['{P} become a people', 'The birth of {p}', '{P} have a name'];
const TAUGHT = [
  'By evening {q} were trying it on their own.',
  'Nobody asked for anything in return.',
  '{Q} will say they always knew.',
  'It took three days and a lot of laughing.',
  'The boat went home lighter, and somehow happier.',
];
const TAUGHT_TITLE = ['A lesson from across the sea', 'What {p} know', 'Teachers in a boat'];
const LUCK = [
  'Nobody was looking for it.',
  'They found it by mistake.',
  'It happened by accident, and it worked.',
  'Someone was doing something else entirely.',
];
const PARTY = [
  'You can hear the drums from the sea.',
  'Even the animals came closer to look.',
  'It will go on until the fire dies down.',
  'Someone is already asleep under a table.',
];
const LEAP = ['It just happened.', 'Nobody taught them.', 'One generation could not, the next one could.'];

const low = (s) => s[0].toLowerCase() + s.slice(1),
  up = (s) => s[0].toUpperCase() + s.slice(1);
// was there a people on that island when it happened?
const folkAt = (i, n) => !!i?.m.peoples?.some((p) => p.born <= n && (p.alive || (p.died ?? p.born) >= n));

// a fire made bigger twice is still a big fire
const tidy = (s) => s.replace(/\b([Bb]ig) (?:big )+/g, '$1 ');

export function retell(e, i) {
  const W = WAYS[e.k];
  let t = tidy(e.t),
    x = tidy(e.x),
    m;
  if (W && e.t === W.t) {
    const a = W.all || (folkAt(i, e.n) ? W.folk : W.empty),
      what = /improve (.+)\. /.exec(e.x)?.[1];
    if (e.k === 'end' && !what) return e;
    [t, x] = pick(e, a).map((s) => fill(s, { what }));
  } else if (e.k === 'people' && (m = /^(The \S+) become a people$/.exec(e.t))) {
    const P = m[1];
    t = fill(pick(e, BORN_TITLE, 1), { P, p: low(P) });
    x = pick(e, BORN);
  } else if (e.t === 'A lesson from across the sea' && (m = /^(The \S+) showed (the \S+) (.+)\.$/.exec(x))) {
    t = fill(pick(e, TAUGHT_TITLE, 1), { p: low(m[1]) });
    x = `${x} ${fill(pick(e, TAUGHT), { q: m[2], Q: up(m[2]) })}`;
  } else if (e.k === 'discovery' && x.endsWith(' Nobody was looking for it.')) {
    x = x.slice(0, -LUCK[0].length) + pick(e, LUCK);
  } else if (e.k === 'festival' && / have hung up the bunting\.$/.test(e.x)) {
    x = `${x} ${pick(e, PARTY)}`;
  } else if (e.k === 'leap' && x.endsWith(' It just happened.')) {
    x = x.slice(0, -LEAP[0].length) + pick(e, LEAP);
  }
  return t === e.t && x === e.x ? e : { ...e, t, x };
}
