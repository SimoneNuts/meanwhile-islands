// Does this world keep making new things, or does it run dry? Anyone can ask: `npm run novelty`.
//
// Open-ended evolution is an unsolved problem: most artificial worlds surprise you for a while and then repeat themselves.
// This counts, on many worlds at once, how many things that had never existed appear in every stretch of time, and how
// complicated the most complicated one is. The same worlds are then run with the engine switched off in different places,
// because a number alone says nothing: it has to be compared with something.
import { createHash } from 'node:crypto';
import { Archipelago } from '../src/archipelago.js';
import { SWITCH } from '../src/matter.js';

const WORLDS = +(process.argv[2] || 12),
  DAYS = +(process.argv[3] || 600),
  STEP = DAYS / 6;
const RUNS = {
  'everything on': {},
  'no new needs': { needs: false },
  'no chemistry': { chemistry: false },
  'neither of them': { needs: false, chemistry: false },
};
console.log(`${WORLDS} worlds, ${DAYS} days each. New kinds of things made by one people in 100 days, in every stretch of ${STEP} days:\n`);
for (const [name, off] of Object.entries(RUNS)) {
  Object.assign(SWITCH, { needs: true, chemistry: true }, off);
  const fresh = Array(6).fill(0),
    deep = Array(6).fill(0),
    lived = Array(6).fill(0); // days of all the peoples together: more islands make more things, and that is not the point
  for (let s = 1; s <= WORLDS; s++) {
    const dice = [];
    for (let h = 24; h < 24 * DAYS; h += 24) dice.push({ hour: h, roll: createHash('sha256').update(`${s} ${h}`).digest('hex') });
    const w = new Archipelago(s * 7919, [], dice),
      ever = new Set();
    for (let d = 0; d < DAYS; d++) {
      for (let h = 0; h < 24; h++) w.step();
      const k = (d / STEP) | 0;
      for (const { m } of w.I) {
        if (m.people) lived[k]++;
        for (const c of Object.values(m.craft || {}))
          for (const t of c.things)
            if (t.word && !ever.has(t.key)) {
              ever.add(t.key);
              fresh[k]++;
              deep[k] = Math.max(deep[k], t.deep);
            }
      }
    }
  }
  console.log(name.padEnd(18) + fresh.map((n, i) => ((n / lived[i]) * 100).toFixed(1).padStart(8)).join('') + '    most complex: ' + deep.join(' '));
}
