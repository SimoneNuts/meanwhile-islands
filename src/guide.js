// The field guide: what a creature is like, read from its genes and from who else lives on the island.
import { hs } from './draw.js';

const NOTES = {
  sea: [
    'Sleeps with one eye open, and is never sure which one.',
    'Comes to the surface when it rains.',
    'Turns around all together, for no reason anyone has found.',
    'Keeps a small stone in its mouth. Maybe the same one.',
    'Glows a little, on nights with no moon.',
    'Swims backwards when it thinks nobody is looking.',
    'Never goes round a rock first.',
  ],
  land: [
    'Yawns before running.',
    'Buries food and leaves a leaf on top, as a reminder.',
    'Says hello by touching noses.',
    'Takes the long way round puddles.',
    'Sits with its back to the wind.',
    'Pretends not to be hungry.',
    'Sneezes at flowers and keeps going back to them.',
    'Waits for the last one before leaving.',
  ],
  giant: [
    'Apologises to trees. At least, it looks that way.',
    'Can be heard coming, but never in a hurry.',
    'Birds sleep on it. It stays still so as not to wake them.',
    'Takes a whole morning to lie down.',
    'Has never noticed the small ones. Or is very polite.',
    'Hums so low that only the ground hears it.',
  ],
  hunter: [
    'Misses more often than it would like known.',
    'Walks in a straight line, which says a lot.',
    'Naps after every attempt, good or bad.',
    'Others go quiet when it goes by.',
    'Shares, but only after a while.',
    'Afraid of exactly one thing. Nobody knows what.',
  ],
  people: ['Asks questions.', 'Puts things on top of other things.', 'Looks at the sea more than it needs to.'],
};
const swims = (g) => g.land < 0.5,
  near = (a, b) => Math.abs(a.land - b.land) < 0.5,
  hunts = (a, b) => a.diet > 0.35 && b.diet < a.diet && near(a, b) && b.size < a.size + 0.3;

export const diet = (g) => (g.diet > 0.5 ? 'Carnivore' : g.diet > 0.25 ? 'Omnivore' : 'Herbivore');
export const place = (g) => (swims(g) ? 'in the sea' : g.size > 0.55 ? 'giants' : g.diet > 0.5 ? 'hunters' : 'in the grass');
const plants = (g) =>
  swims(g) ? 'seaweed' : g.neck > 0.4 || g.size > 0.55 ? 'the leaves nobody else can reach' : 'grass and ferns';
const SIZES = [
  [0.1, 'Fits in a teacup'],
  [0.25, 'As big as a cat'],
  [0.45, 'As tall as a chair'],
  [0.6, 'As tall as a door'],
  [0.8, 'As tall as a house'],
  [2, 'Taller than the trees'],
];

// `l`: the species, `alive`: everyone on the island now, `people`: the people they have become, if any
export function guide(l, alive, people) {
  const g = l.g,
    gone = !!l.died,
    others = gone ? [] : alive.filter((o) => o.id !== l.id && o.pop > 2),
    prey = others.filter((o) => hunts(g, o.g)),
    enemies = others.filter((o) => hunts(o.g, g)),
    body = [
      g.fur > 0.5 && 'thick fur',
      g.armor > 0.4 && 'armour',
      g.neck > 0.4 && 'a long neck',
      g.tail > 0.7 && 'a long tail',
      g.ears > 0.6 && 'big ears',
      g.hand > 0.42 && 'clever hands',
      g.pat < 0.4 ? 'spots' : g.pat < 0.65 && !swims(g) && 'stripes',
    ].filter(Boolean),
    mind =
      g.brain > 0.46
        ? 'Looks back at you as if it knew'
        : g.brain > 0.28
          ? 'Curious'
          : g.brain > 0.12
            ? 'Learns slowly'
            : 'Does not think about it much',
    company = g.soc > 0.6 ? 'always together' : g.soc < 0.25 ? 'mostly alone' : 'in small groups',
    kind = people ? 'people' : g.diet > 0.5 ? 'hunter' : swims(g) ? 'sea' : g.size > 0.55 ? 'giant' : 'land',
    list = NOTES[kind];
  return {
    diet: diet(g),
    note: list[(hs(l.id, 71) * list.length) | 0],
    eats: {
      text: people?.knows.market
        ? 'anything from the market'
        : people?.knows.field
          ? 'what grows in the fields'
          : g.diet <= 0.5
            ? plants(g)
            : prey.length
              ? ''
              : 'whatever it can catch',
      who: g.diet > 0.25 ? prey : [],
    },
    enemies,
    size: SIZES.find(([v]) => g.size < v)[1],
    body: body.length ? body.join(', ') : 'nothing special, and proud of it',
    mind: `${mind}, ${company}`,
  };
}
