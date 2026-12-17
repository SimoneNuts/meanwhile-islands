// What the world comes up with when nobody writes for it. If no page has come for a while, the dice open one of these.
// Same rule as for the pages: surprising, never impossible.
const SIDE = ['north', 'south', 'east', 'west'];
const WHALE = {
  t: [
    'A whale stays',
    'Something large near the shore',
    'A visitor in the bay',
    'Breathing in the dark',
    'A shadow in the water',
  ],
  a: [
    'A whale has stopped off the {side} shore.',
    'A whale and her calf are resting off the {side} beach.',
    'An old whale, covered in shells, has come close to land.',
    'A whale has been circling the island since dawn.',
    'A whale sleeps near the {side} rocks, upright, like a tree.',
  ],
  wild: [
    'The small fish follow it everywhere.',
    'Everyone else in the water makes room.',
    'At night you can hear it breathe.',
    'The birds use it as a rock.',
    'When it turns over, the beach gets wet.',
  ],
  folk: [
    'Nobody has taken the boats out.',
    'The children have given it three names.',
    'They sing to it in the evening. It seems to stay for that.',
    'Someone has moved their chair to the beach.',
    'They speak quietly, so as not to wake it.',
  ],
};
const LIGHTS = {
  t: ['Lights in the north', 'The sky is moving', 'A green night', 'Nobody sleeps tonight', 'Curtains of light'],
  a: [
    'For a few nights the sky turns green, then violet.',
    'Long ribbons of light hang over the hill.',
    'The lights came back, lower than anyone had seen them.',
    'It starts as a thin line. By midnight it covers half the sky.',
  ],
  wild: [
    'The animals look up, then go back to sleep.',
    'The fish come to the surface to see.',
    'The sea has the same colour.',
    'In the morning there is frost on the grass.',
  ],
  folk: [
    'They put out the fires to see it better.',
    'Someone counts the colours. Someone else disagrees.',
    'The little ones are allowed to stay up.',
    'The oldest says it means good fish. It usually does.',
  ],
};
const FOG = {
  t: ['The fog comes ashore', 'Days without a horizon', 'A white morning', 'Everything sounds closer', 'Where is the hill'],
  a: [
    'The fog came in from the {side} and did not leave.',
    'You cannot see from one tree to the next.',
    'The fog is so thick that it drips from the leaves.',
    'From the water there is no island any more, only a white shape.',
  ],
  wild: [
    'Everyone stays close to the others.',
    'Steps can be heard, and then nothing.',
    'The moss has never been so green.',
    'Two of them walked into each other, and stayed together.',
  ],
  folk: [
    'They ring something every hour, for whoever is out at sea.',
    'They have tied a rope from door to door.',
    'Everyone says hello to everyone, just in case.',
    'Soup is ready, if you can find the house.',
  ],
};
const LANTERNS = {
  t: ['A night of lanterns', 'Lights over the water', 'For those who are away', 'The longest evening'],
  a: [
    'They let paper lanterns go from the {side} beach, one for each house.',
    'Tonight every house sends up a lantern.',
    'Someone lit a lantern and let it go. Then everyone did.',
    'The lanterns go up slowly, and the wind takes them out to sea.',
  ],
  folk: [
    'They watch until the last one is too small to see.',
    'The little ones chase them along the shore.',
    'One of them landed in a tree. It was decided that it counts.',
    'Nobody says who theirs is for.',
  ],
};
const COMING = {
  land: {
    t: ['New tracks on the beach', 'Someone came with the tide', 'After the storm, someone new', 'Who lives in the tall grass'],
    a: [
      'The {name} came on a raft of branches, after a storm.',
      'A fallen tree drifted ashore. The {name} were in it, wet and hungry.',
      'The {name} swam over from a rock nobody had noticed.',
      'The {name} must have hatched here. Nobody saw who left the eggs.',
    ],
    b: [
      'They shook off the water and looked around.',
      'They sleep all together under one bush.',
      'So far they only come out at dusk.',
      'They eat a little of everything, carefully.',
    ],
  },
  sea: {
    t: ['Unknown fins', 'A warm current', 'New colours in the water', 'Someone under the rocks'],
    a: [
      'A warm current brought the {name}.',
      'The {name} followed a floating tree, and stayed when it sank.',
      'The {name} came up from deeper water.',
      'After the full moon, the bay is full of {name}.',
    ],
    b: [
      'They turn all together, like one thing.',
      'They keep to the shade of the rocks.',
      'They are curious about everything that floats.',
      'The others are still deciding what to think.',
    ],
  },
};
const FOUND = [
  [
    'A tree full of bees',
    'A swarm has settled in the old tree near the river. They leave a bowl there, and it comes back with honey.',
  ],
  [
    'The tide went further out',
    'For one morning the sea went out much further than usual. They walked where the fish live, and came back with full pockets.',
  ],
  ['Amber in the net', 'A net came up heavy. No fish, just a piece of amber with a small wing inside.'],
  ['A path under the grass', 'Heavy rain uncovered flat stones in a row. Someone walked here long ago, and often.'],
  ['The good clay', 'A piece of the bank fell into the river, and behind it there was red clay. Everyone has a new cup.'],
  ['A very good year', 'So much fruit that the branches are held up with sticks. They leave baskets on every doorstep.'],
  ['A nest in the bucket', 'A bird has made its nest in the bucket by the door. They have made another bucket.'],
  ['Seeds in a bird', 'A tired bird from far away slept on a roof for two days. Where it slept, something is growing.'],
  ['Someone else is cooking', 'For three evenings the wind has smelled of a soup that nobody here knows how to make.'],
  ['An echo in the hill', 'They found the place where the hill answers. There is a queue to talk to it.'],
  [
    'The night of the turtles',
    'Hundreds of small turtles crossed the beach at night. They put out the lanterns, so that only the moon was left.',
  ],
  ['The first ice', 'One morning there was a thin sheet of ice on the well. The children wore it as glasses.'],
  [
    'A bell in the water',
    'When the waves are high, something rings under the {side} rocks. A shell, probably. They like to think it is not.',
  ],
  ['The long rain', 'It rained for six days. On the seventh everyone was outside, even those who never are.'],
  [
    'A message in the sand',
    'Someone wrote in the sand before dawn. The tide got there first. Everyone has an idea about what it said.',
  ],
  ['The loudest frog', 'There is one frog, and it is very loud. Four people have gone to look for it. It stops every time.'],
  ['Mushrooms for everyone', 'After the rain the woods are full of mushrooms. Two families are no longer saying where.'],
  ['The old pot', 'Digging a hole for a tree, they found a pot. It was empty, and very carefully closed.'],
  ['A calm like glass', 'No wind for five days. The sea is so flat that the boats look like they are standing on boats.'],
  [
    'Driftwood',
    'A whole tree came in on the tide, of a kind that does not grow here. It took the afternoon to agree on what it will become.',
  ],
  ['The bees moved', 'The bees have moved into an empty house. The house is now considered theirs.'],
  ['Everyone has a cold', 'It went from door to door in three days. So did the soup.'],
  ['A very small earthquake', 'All the cups rang at once. Then nothing. They told each other where they were, for a week.'],
  ['The fish came back', 'The silver fish are back, two weeks early. They ate on the beach, all of them, at one long table.'],
  ['Somebody left bread', 'There is warm bread on the wall near the fire, every morning. Nobody has admitted it.'],
  ['The big tide', 'The highest tide anyone remembers came up to the first doorstep, stayed a moment, and went back.'],
  ['The night without wind', 'It was so quiet that they could hear the waves on the {side} side from the other shore.'],
  [
    'A whistle from the sea',
    'On windy days a hole in the {side} rocks plays one long note. The children have learned to answer it.',
  ],
  ['The apples argue', 'Two trees, two kinds of apple. It took a whole evening to vote. Then they ate the evidence.'],
  ['A bird that repeats', 'A grey bird has learned to say good morning. It says it at all hours.'],
  ['Late flowers', 'Something flowered in the middle of the path. The path now goes around it.'],
  ['The longest shadow', 'On the last evening of the season they went to see how far their shadows reach. It is a contest now.'],
  ['Salt on the windows', 'After the storm the windows were white with salt. Someone drew on theirs, then everyone did.'],
  ['A lost mitten', 'A single mitten was found on the {side} beach. It belongs to nobody here.'],
  ['The warm stone', 'There is a stone that stays warm long after sunset. It is never free.'],
  ['The best stone', 'They agreed on which is the best stone on the beach. It took four evenings. It is grey.'],
];
const QUIET = [
  ['A ring of mushrooms', 'A perfect circle of mushrooms came up overnight. Nobody steps inside it.'],
  ['The old tree fell', 'The oldest tree came down in the night, slowly. By morning there were already three nests in it.'],
  ['A spring on the {side} side', 'Water started to come out between two rocks. The grass around it is a different green.'],
  ['The shore is full of shells', 'After the storm the {side} beach is white with shells. It sounds different to walk on.'],
  ['A very loud spring', 'All the birds arrived on the same day, and everyone had something to say.'],
  ['The night of the fireflies', 'For one night the tall grass was full of small lights. The next night, nothing.'],
  [
    'The tide went further out',
    'For one morning the sea went out much further than usual. There were steps in the wet sand, going both ways.',
  ],
  [
    'Something rolled down the hill',
    'A round stone came down from the hill and stopped just before the water. It has been a good place to sit ever since.',
  ],
  [
    'A long drought',
    'The river is so low that you can hear every stone in it. Everyone drinks at the same hour, and nobody fights.',
  ],
  ['A nest on the beach', 'Someone has dug a hole in the {side} beach, covered it well, and gone back to the water.'],
  [
    'The big tide',
    'The highest tide so far came up into the grass, stayed a moment, and went back. It left a fish, which also went back.',
  ],
  ['A calm like glass', 'No wind for five days. In the still water there is a second island, upside down.'],
  ['Moths', 'One warm night the air was full of white moths. In the morning they were all asleep on the same tree.'],
  ['The driftwood bridge', 'The tide left a long trunk between two rocks. The small ones use it all day, for no reason.'],
  ['A very small earthquake', 'The ground shook, just a little. Every bird went up at once, and came down somewhere else.'],
  ['The first ice', 'One morning the puddles had a skin of ice. Someone stepped on every single one.'],
  ['Two flocks', 'Two flocks crossed above the island, one going north, one going south. For a moment they were one.'],
  ['A bone on the beach', 'The sea brought a bone as long as a tree. Whoever it belonged to was not from here.'],
  ['Berries', 'The bushes on the {side} side are heavy with berries. Everyone has a purple mouth.'],
  ['The big rain', 'It rained for six days. The moss has taken back two rocks.'],
  ['A whistle from the rocks', 'On windy days a hole in the {side} rocks plays one long note. Someone always answers.'],
  ['The night without wind', 'It was so quiet that you could hear them chewing.'],
  ['Feathers everywhere', 'The whole beach is covered in feathers. Everyone is a little smaller, and a little cross.'],
];

// `r`: random numbers. `m`: the island. `told`: what has already been said, so that it is not said again
export function wonder(r, m, told, busy) {
  const pick = (a) => a[(r() * a.length) | 0],
    P = m.people,
    // chance picks among what could really happen here, now: no river without a river, no boats before boats
    warm = m.geo.b === 'desert' || m.geo.b === 'jungle',
    knows = P?.knows || {},
    cold = m.snow > 0.3,
    NEEDS = [
      [/river/, m.geo.riv],
      [/hill/, m.geo.hill],
      [/lantern/, knows.lanterns],
      [/boats|\bnets?\b/, knows.boats],
      [/apple|fruit/, knows.orchard && !cold],
      [/bread/, knows.field],
      [/ ice|frost|mitten/, m.snow > 0.05 && !warm],
      [/warm|bees|berries|flower|drought|firefl|moth|frog|grass|turtle|spring/i, !cold],
      [/rain|moss|mushroom|frog|firefl/, m.geo.b !== 'desert'],
      // the weather has its own mind: these can only be told when they are true
      [/rain|storm|puddle/, (m.ground ?? 0.5) > 0.5],
      [/drought|so low/, (m.ground ?? 0.5) < 0.2],
      [/fog|see from one tree/, (m.air2 ?? 0.6) > 0.5],
      [/No wind|without wind/, Math.abs(m.wind ?? 0) < 0.12],
      [/tree|woods|bush|leaves/, m.tree > 0.3],
      [/seed|flower|berries/, m.flow > 0.2],
    ],
    fits = (t) => NEEDS.every(([word, ok]) => ok || !word.test(t)),
    say = (f) => {
      let o,
        ok = false;
      for (let i = 0; i < 80 && !ok; i++) {
        o = f();
        ok = fits(o.title + ' ' + o.text) && !told.slice(-70).includes(o.text);
      }
      if (!ok) return null; // nothing fits: then nothing happens
      const side = pick(SIDE);
      o.title = o.title.replace('{side}', side);
      told.push(o.text);
      o.text = o.text.replace('{side}', side);
      return o;
    },
    sky = (shape, S, color, days) =>
      say(() => ({
        type: 'phenomenon',
        shape,
        color,
        days,
        title: pick(S.t),
        text: `${pick(S.a)} ${pick(P ? S.folk : S.wild)}`,
      }));
  const u = r();
  if (u < 0.5 && !busy) {
    const v = r();
    if (v < 0.35) return sky('whale', WHALE, pick(['#6f8fa8', '#7d8fb0', '#5f8a94', '#8c93a8']), 4 + ((r() * 8) | 0));
    if (v < 0.6 && !warm) return sky('lights', LIGHTS, pick(['#8fd8b0', '#a3c9e8', '#b7a3e0', '#9fe0c8']), 4 + ((r() * 4) | 0));
    if (v < 0.8 || !P?.knows.lanterns) return sky('fog', FOG, pick(['#e8efec', '#dfe8ea', '#efe9dd']), 4 + ((r() * 4) | 0));
    return sky('lanterns', LANTERNS, pick(['#f3c27a', '#f0a86b', '#f6d9a0']), 4);
  }
  // something their island has never had. What it is good for, nobody knows, here least of all
  if (u < 0.62) {
    const props = {},
      all = [
        'hard',
        'soft',
        'stick',
        'shine',
        'burn',
        'clear',
        'sound',
        'mark',
        'bend',
        'strong',
        'pull',
        'warm',
        'float',
        'grain',
        'melt',
        'glow',
      ];
    for (let i = 0; i < 5; i++) props[all[(r() * (r() < 0.9 ? 15 : 16)) | 0]] = Math.round((0.3 + r() * 0.75) * 100) / 100;
    if (props.bend > 0.5) props.long = 0.7;
    if (props.soft > 0.5) delete props.hard;
    const [name, color] = pick([
      ['blue stone', '#7f9fc9'],
      ['white clay', '#e6ddd0'],
      ['sea glass', '#a9d9cf'],
      ['silver bark', '#cfd3d6'],
      ['old wax', '#e3c67a'],
      ['red sand', '#c9785a'],
      ['star stone', '#8d86a8'],
      ['black resin', '#4d4652'],
      ['sea silk', '#d9bfa0'],
      ['grey ash', '#b3b0ac'],
      ['yellow crystal', '#e8cf6a'],
      ['blue moss', '#8fa7b0'],
    ]);
    if (!m.strange?.some((t) => t.name === name))
      return say(() => ({
        type: 'material',
        name,
        color,
        matter: props,
        title: pick(['Something new on the beach', 'After the storm', 'What the sea left', 'Nobody has seen this before']),
        text: pick([
          `The waves brought ${name}. There is a whole line of it on the {side} beach.`,
          `Part of the {side} shore came down, and behind it there was ${name}.`,
          `The {side} beach is full of ${name}, as if it had rained in the night.`,
        ]),
      }));
  }
  if (u < 0.78 && m.L.length < 8 && m.moss > 0.3) {
    const land = r() < 0.65 ? 0.9 : 0.05,
      S = land > 0.5 ? COMING.land : COMING.sea,
      o = say(() => ({ type: 'creature', title: pick(S.t), text: `${pick(S.a)} ${pick(S.b)}` }));
    if (!o) return o;
    o.genes = {
      land,
      size: 0.08 + r() * 0.34,
      diet: r() * 0.5,
      hue: r(),
      pat: r(),
      ears: r() * 0.8,
      tail: 0.2 + r() * 0.8,
      neck: r() * 0.5,
    };
    if (land > 0.5) Object.assign(o.genes, { fur: r() * 0.8, armor: r() * 0.5, brain: 0.1 + r() * 0.2 });
    return o;
  }
  return say(() => {
    const [title, text] = pick(P && P.knows.hut ? FOUND : QUIET);
    return { type: 'custom', title, text };
  });
}
