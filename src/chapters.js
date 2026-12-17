// The story of an island, in chapters: one for each people that lived there, and one for the time in between.
// And what each thing that happened looks like, and how much it matters.

const svg = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`,
  ICON = {
    idea: svg('M9.5 18h5M10.5 21h3M9 15c0-1.6-3-3-3-6.300a6 6 0 0 1 12 0c0 3.3-3 4.7-3 6.300z'),
    folk: svg(
      'M9 11a3.2 3.2 0 1 0 0-6.4 3.2 3.2 0 0 0 0 6.400zM3 19.500c0-7 12-7 12 0M15.5 5.200a3 3 0 0 1 0 5.600M17.5 14.200c2.2.8 3.5 2.6 3.5 5.3',
    ),
    heart: svg('M12 20C5 15 3.5 11.5 3.5 9a4.3 4.3 0 0 1 8.5-1.200A4.3 4.3 0 0 1 20.5 9c0 2.5-1.5 6-8.5 11z'),
    party: svg('M6 21V4M6 4.500c4-2 7.5 2.5 13 .5-1.2 2-1.2 4.5 0 7-5.5 2-9-2.5-13-.5'),
    leaf: svg('M5 20c0-9 4-14.5 14.5-15.500C20 14 15 19 7.5 16.500M5 20c1.5-4.5 4-7 8-9'),
    boat: svg('M3.5 15.500h17c-1 3-3 4.5-5 4.500h-7c-2 0-4-1.5-5-4.500zM12 15.500V3.500c4 1.5 6 4.5 6.5 8.500H12'),
    flame: svg('M12 3c1 4 6 6 6 11.500a6 6 0 0 1-12 0c0-2.5 1.5-4 2.5-5.5.5 1.5 1 2 2 2.500C10.5 8 10.5 5.5 12 3z'),
    star: svg(
      'M15.5 3.500l1.8 3.7 4 .6-2.9 2.8.7 4-3.6-1.9-3.6 1.9.7-4-2.9-2.8 4-.6zM8.5 14.5 3 20M6 11.500l-2.5 2.500M12 17.5 9.5 20',
    ),
    snow: svg('M12 3v18M4.2 7.500l15.6 9M19.8 7.500l-15.6 9M9.5 4.5 12 7l2.5-2.500M9.5 19.5 12 17l2.5 2.5'),
    house: svg('M4 11.5 12 5l8 6.500M6 10v10h12V10M12.5 20l-2-4 3-2-1.5-3'),
    book: svg('M12 6.500C9.5 5 7 4.5 3.5 4.800v13c3.5-.3 6 .2 8.5 1.7 2.5-1.5 5-2 8.5-1.700v-13C17 4.5 14.5 5 12 6.500zm0 0v13'),
    ship: svg('M12 11.500c5.5 0 9 1.2 9 3s-3.5 3-9 3-9-1.2-9-3 3.5-3 9-3zM7.5 11.800c0-7 9-7 9 0M7 20l-1 2M17 20l1 2'),
    crown: svg('M4 18h16M5 18 3.500 8l5 4L12 5l3.500 7 5-4L19 18'),
    knot: svg('M9 15a4 4 0 1 1 0-8M15 9a4 4 0 1 1 0 8M9 15h1M14 9h1'),
    spark: svg('M11 4c.8 5 2.2 6.5 7 7.5-4.8 1-6.2 2.5-7 7.5-.8-5-2.2-6.5-7-7.5 4.8-1 6.2-2.5 7-7.500zM19 3v4M17 5h4'),
  };
// [picture, how much it matters]
const KIND = {
  empire: ['crown', 9],
  war: ['flame', 8],
  free: ['leaf', 7],
  peace: ['leaf', 6],
  ally: ['knot', 6],
  apart: ['knot', 4],
  beginning: ['leaf', 9],
  people: ['folk', 10],
  end: ['house', 10],
  mystery: ['spark', 9],
  meteor: ['star', 9],
  visit: ['ship', 8],
  voyage: ['boat', 8],
  wonder: ['spark', 7],
  discovery: ['idea', 6],
  volcano: ['flame', 6],
  relic: ['house', 6],
  meeting: ['boat', 5],
  legend: ['book', 5],
  lost: ['boat', 5],
  invention: ['idea', 4],
  ruins: ['house', 3],
  festival: ['party', 3],
  damage: ['house', 3],
  nature: ['leaf', 3],
  custom: ['party', 3],
  leap: ['leaf', 2],
  frost: ['snow', 2],
  life: ['heart', 1],
};
export const icon = (k) => ICON[(KIND[k] || ['spark'])[0]],
  weight = (e) => (KIND[e.k] || [0, 5])[1];

// what they can do, in two words
export const KNOWN = {
  fire: 'fire',
  tools: 'toolmaking',
  tent: 'tents',
  hut: 'houses',
  field: 'fields',
  boats: 'boats',
  crossing: 'bridges',
  orchard: 'orchards',
  lanterns: 'lamps',
  mill: 'mills',
  masonry: 'stone walls',
  writing: 'letters',
  market: 'markets',
  tower: 'clocks',
  lighthouse: 'lighthouses',
  festival: 'parties',
  stars: 'stargazing',
  flight: 'flying',
  rocket: 'rockets',
};
export const knows = (p) =>
  Object.keys(KNOWN)
    .filter((k) => p.knows[k] !== undefined && p.knows[k] !== false)
    .sort((a, b) => p.knows[a] - p.knows[b]);

// from the first day to now, the last one first
export function chapters(m, now, start = 0) {
  const o = [];
  let at = start,
    last = null;
  for (const p of [...m.peoples].sort((a, b) => a.born - b.born)) {
    if (p.born > now) break;
    if (p.born - at > 24 || !o.length) o.push({ from: at, to: p.born, after: last });
    const end = p.alive ? Infinity : (p.died ?? p.born);
    o.push({ from: p.born, to: end, p });
    at = end;
    last = p;
  }
  if (at < Infinity) o.push({ from: at, to: Infinity, after: last });
  return o.filter((c) => c.to > c.from).reverse();
}
