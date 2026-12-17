// The grammar of inventions: what it is, what it is made of, which force drives it, which need it answers. And how it looks.
const MATERIALS = [
  ['wood', 'wooden', '#b98a62'],
  ['stone', 'stone', '#cfc8bb'],
  ['glass', 'glass', '#a9d3d6'],
  ['shell', 'shell', '#f3d3c6'],
  ['copper', 'copper', '#d99a72'],
  ['silk', 'silk', '#e3b7cf'],
  ['salt', 'salt', '#eef0ea'],
  ['amber', 'amber', '#e9b04f'],
  ['clay', 'clay', '#d08a6a'],
  ['bone', 'giant-bone', '#efe6d0'],
];
const THINGS = [
  'tower',
  'wheel',
  'bell',
  'dome',
  'machine',
  'fountain',
  'staircase',
  'arch',
  'organ',
  'mirror',
  'garden',
  'well',
  'loom',
  'nest',
  'beacon',
];
const FORCES = [
  'the wind',
  'the river',
  'the morning light',
  'sound',
  'the warmth of the ground',
  'shadows',
  'the tides',
  'lightning',
  'stones that pull at each other',
  'the breath of sleepers',
  'weight',
  'the fog',
];
const NEEDS = [
  'remember names',
  'call the rain',
  'speak with those far away',
  'find the way home in the fog',
  'keep some summer for later',
  'listen to the sea',
  'grow seeds at night',
  'understand the stars',
  'warm the houses',
  'dream together',
  'measure silence',
  'put the little ones to sleep',
  'keep the dark away',
  'find lost things',
  'know when snow is coming',
  'wave goodbye to those who leave',
];
export function invent(r, w, p) {
  const giants = w.dead.some((d) => d.g.land > 0.5 && d.g.size > 0.6),
    M = MATERIALS.filter((m) => m[0] !== 'bone' || giants);
  let c,
    m,
    k = 0;
  do {
    c = THINGS[(r() * THINGS.length) | 0];
    m = M[(r() * M.length) | 0];
  } while (p.inventions.some((v) => v.c === c && v.m === m[0]) && k++ < 9);
  const f = FORCES[(r() * FORCES.length) | 0],
    b = NEEDS[(r() * NEEDS.length) | 0],
    what = m[1] + ' ' + c;
  return {
    t: (/^[aeiou]/.test(what) ? 'An ' : 'A ') + what,
    x: `It uses ${f} to ${b}.`,
    ref: 'the ' + what,
    c,
    m: m[0],
    col: m[2],
    force: 0.8 + r() * (1 + p.inventions.length * 0.12),
    comfort: r() * 3,
    h: 1 + ((r() * 3) | 0),
    top: (r() * 6) | 0,
    extra: (r() * 6) | 0,
    wide: 0.7 + r() * 0.5,
    hue: r(),
  };
}
const Q = [
    'When someone is born',
    'On the first windy evening',
    'After every storm',
    'Each time a boat comes back',
    'When the river is low',
    'On moonless nights',
    'Before building a house',
  ],
  A = [
    'everyone stays silent until a bird goes by',
    'they swap scarves',
    'they leave a light on at the dock',
    'they plant a tree and never say where',
    'they walk backwards to the fire',
    'they tell the same story, a little different each time',
    'they set one stone on top of another',
    'they sing a single note',
    'they apologise to the sea',
  ];
export const custom = (r) => ['A new custom', `${Q[(r() * Q.length) | 0]}, ${A[(r() * A.length) | 0]}.`];
