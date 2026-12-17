// The space age: what happens after a people has learned to look up.
// They launch, they settle other worlds, and someone may answer. An encounter leaves real consequences behind:
// a technology, an alliance, a war. Own random numbers, so nothing moves in a world where nobody has looked up yet.
import { rnd } from './shape.js';
import { TECH } from './island.js';

const DAY = 24;
// why someone crosses the dark: [who they are, what they want, how they start: friendly or not]
const AIMS = {
  explorers: ['Explorers', 'to map every world with water', 1],
  traders: ['Traders', 'to exchange what they know', 1],
  refugees: ['Survivors', 'to find a new home, after losing theirs', 1],
  scouts: ['Scouts', 'they have not said', 0],
  empire: ['Soldiers', 'to claim this world', -2],
};
const HOMES = [
  'a world with two suns',
  'a frozen moon',
  'an ocean with no land',
  'a desert of red glass',
  'a planet that never turns',
  'the rings of a gas giant',
  'a ship where they were all born',
];
const NATURE = {
  blob: ['Soft bodies, no bones. They speak by changing colour.', 'They move slowly here: at home, gravity is lighter.'],
  tall: ['They see in the dark and cover their eyes at noon.', 'They bend their whole body to listen.'],
  cube: ['Hard shells, grown in layers, one for every year.', 'They are never alone: one always watches the ship.'],
  jelly: ['They breathe water and carry it with them.', 'They feel sounds through the ground.'],
  egg: ['They curl up when frightened, and roll away.', 'They count in sixes, like their fingers.'],
  human: ['Two legs, two eyes, fur only on the head.', 'They write everything down, then ask again.'],
};
// what a people can learn from them, beyond its own discoveries
const GIFTS = [
  ['generator', 'It lights every house without fire.', { c: 'dome', col: '#a9d3d6', h: 2, top: 2, extra: 3, wide: 1.1 }],
  [
    'water purifier',
    'The river is clean enough to see the bottom.',
    { c: 'fountain', col: '#cfc8bb', h: 1, top: 0, extra: 2, wide: 1 },
  ],
  ['antenna', 'It listens to the sky, day and night.', { c: 'tower', col: '#cfc8bb', h: 3, top: 5, extra: 0, wide: 0.8 }],
  ['greenhouse', 'There is fruit in winter now.', { c: 'garden', col: '#a9d3d6', h: 1, top: 1, extra: 4, wide: 1.2 }],
];

export class Visits {
  constructor(world, seed) {
    this.w = world;
    this.r = rnd((Math.imul(seed, 3571) + 99991) | 0);
    this.visitors = [];
    this.space = {}; // lineage of a people -> how far it got
    this.tales = [];
    this.next = []; // what is going to happen: {n, f, ...}
    this.last = -999;
    this.told = {};
  }
  // the same thing can happen again, but it is never told twice in a row in the same way
  vary(k, a) {
    const n = (this.told[k] = (this.told[k] ?? -1) + 1);
    return a[n < a.length ? n : n % a.length];
  }
  pick(a) {
    return a[(this.r() * a.length) | 0];
  }
  tell(i, t, x, who, v) {
    this.tales.push({ n: this.w.n, k: 'visit', t, x, i, ...(who ? { who } : {}), ...(v ? { v } : {}) });
  }
  here(k, n) {
    return this.visitors.filter((v) => v.i === k && v.from <= n && v.to + 8 > n);
  }
  // is there something of theirs in orbit above this island?
  station(k, n) {
    return Object.values(this.space).some((s) => s.i === k && s.station && s.station <= n && (!s.lost || s.lost > n));
  }
  someone(i, test = () => true) {
    const a = i.lives.cast().filter((p) => p.kind === 'folk' && (this.w.n - p.born) / DAY > 13 && test(p));
    return a.length ? this.pick(a) : null;
  }
  after(days, f, o) {
    this.next.push({ ...o, n: this.w.n + Math.max(1, Math.round(days * DAY)), f });
  }
  step() {
    const w = this.w;
    const due = this.next.filter((e) => e.n <= w.n);
    this.next = this.next.filter((e) => e.n > w.n);
    for (const e of due) this[e.f](e);
    if (w.n % 6) return;
    const known = w.I.filter((i) => i.seen >= 0);
    for (const i of known) {
      const P = i.m.people;
      if (P?.knows.rocket && !this.space[P.lineage] && w.n - P.knows.rocket > 10 * DAY) {
        this.space[P.lineage] = { i: i.k, name: P.name, station: 0, lost: 0 };
        this.launch(i, P);
      }
      const s = P && this.space[P.lineage];
      for (const o of Object.values(this.space)) if (o.i === i.k && !o.lost && o !== s) o.lost = w.n; // nobody left to look after it
    }
    this.help(known);
    if (w.n - this.last < 24 * DAY || this.next.some((e) => e.f === 'orbit' || e.f === 'arrive')) return;
    const up = known.find((i) => i.m.people && this.space[i.m.people.lineage]),
      eyes = up || known.find((i) => i.m.people?.knows.stars && w.n - i.m.people.knows.stars > 9 * DAY);
    if (eyes && this.r() < 0.25 * (up ? 0.14 : 0.05)) this.signal(eyes, !!up);
  }
  // ---------- their own way to the stars ----------
  launch(i, P) {
    const p = this.someone(i, (q) => q.want?.k === 'stars') || this.someone(i);
    this.tell(
      i.k,
      'Lift-off',
      `${this.vary('lift', ['The whole village stood on the beach.', 'The ground shook, and the birds left all at once.', 'They counted backwards together, the little ones louder than the rest.', 'It went up at dawn, and for a moment there were two suns.'])} ${p ? `${p.name} was on board.` : 'There was nobody on board, this time.'}`,
      p?.id,
    );
    if (p) {
      p.away = [this.w.n, this.w.n + 5 * DAY];
      i.lives.note(p, 'Left the world. Was very afraid, and went anyway.', 1);
      this.after(5, 'landed', { i: i.k, p: p.id });
    }
    this.after(20 + this.r() * 15, 'orbiting', { i: i.k, l: P.lineage });
  }
  landed({ i, p: id }) {
    const L = this.w.I[i].lives,
      p = L.get(id);
    if (!p || p.end) return;
    L.note(p, 'Saw the island from above. It looked like a leaf on the water.', 1);
    this.tell(
      i,
      `${p.name} is back`,
      this.vary('back', [
        'The first to see the whole sea at once. There are more islands than anyone thought.',
        'Says that from up there you cannot see the fences.',
        'Slept for two days, then asked when the next one leaves.',
        'Brought back nothing, and talks about nothing else.',
      ]),
      id,
    );
  }
  still(i, l) {
    const P = this.w.I[i].m.people;
    return P && P.lineage === l ? P : null;
  }
  orbiting({ i, l }) {
    const P = this.still(i, l);
    if (!P) return;
    this.space[l].station = this.w.n;
    this.tell(
      i,
      'A new light in the sky',
      `The ${P.name} have built a station. ${this.vary('station', ['It passes over the village every evening.', 'Somebody lives up there now, six at a time.', 'It can be seen from every island.'])}`,
    );
    this.after(30 + this.r() * 25, 'found', { i, l });
  }
  found({ i, l }) {
    const P = this.still(i, l);
    if (!P) return;
    this.tell(
      i,
      'They have found another world',
      this.vary('found', [
        'Small, with water. It will take a lifetime to get there. Some have already packed.',
        'It has two moons and no names yet. The list of volunteers is already full.',
        'Colder than this one. They have started to sew thicker coats.',
      ]),
    );
    this.after(8 + this.r() * 8, 'colony', { i, l });
  }
  colony({ i, l }) {
    const P = this.still(i, l),
      I = this.w.I[i];
    if (!P) return;
    const n = Math.max(3, Math.round(P.pop * 0.18)),
      p = I.lives.leave();
    P.pop = Math.max(5, P.pop - n);
    this.tell(
      i,
      'The first ones have left',
      `${n} of the ${P.name} are on their way to the other world${p ? `. ${p.name} is with them` : ''}. They will not come back.`,
      p?.id,
    );
    this.after(45 + this.r() * 40, 'news', { i, name: P.name });
  }
  news({ i, name }) {
    const P = this.w.I[i].m.people;
    this.tell(
      i,
      'A message from the other world',
      P?.name === name
        ? this.vary('news', [
            'They have lit a fire there. It is the first one.',
            'The first child was born there. She has never seen this sea.',
            'They are well. They have given the hills the same names as here.',
          ])
        : `It was for the ${name}. ${P ? `The ${P.name} heard it, and did not know how to answer.` : 'There was nobody left to hear it.'}`,
    );
  }
  // ---------- the others ----------
  signal(i, up) {
    this.last = this.w.n;
    const p = this.someone(i);
    if (p) i.lives.note(p, 'Was on watch when the signal came. Counted the pulses until dawn.', 1);
    this.tell(
      i.k,
      'A signal',
      `${this.vary('signal', ['Three pulses, a pause, three pulses.', 'A single note, held for eleven seconds, every night.', 'A row of numbers. Someone noticed that they are all prime.'])} ${up ? 'It comes from outside, and it is an answer.' : `The ${i.m.people.name} have been hearing it from the dome for three nights.`}`,
      p?.id,
    );
    this.after(5 + this.r() * 5, 'orbit', { i: i.k });
  }
  orbit({ i }) {
    this.tell(
      i,
      'Something is in orbit',
      this.vary('orbit', [
        'A light that does not move like the others. It has slowed down above the island.',
        'It went around the world twice, then stopped right above.',
        'Larger than the last one. It has turned off its lights.',
      ]),
    );
    this.after(2 + this.r() * 2, 'arrive', { i });
  }
  arrive({ i, old, why }) {
    const w = this.w,
      I = w.I[i],
      P = I.m.people,
      human = !old && this.r() < 0.18 && !this.visitors.some((v) => v.shape === 'human'),
      syl = ['ar', 'zi', 'mu', 'ka', 'lo', 'bri', 'nae', 'tho', 'uun', 'xe', 'ti', 'gla', 'vem', 'ro', 'sha'];
    let v;
    if (old) v = { ...old, log: [...old.log], gifts: [...old.gifts] };
    else {
      const s = this.pick(syl) + this.pick(syl) + (this.r() < 0.4 ? this.pick(syl) : ''),
        shape = human ? 'human' : this.pick(['blob', 'tall', 'cube', 'jelly', 'egg']);
      v = {
        name: human ? 'Humans' : s[0].toUpperCase() + s.slice(1),
        shape,
        hue: this.r(),
        eyes: 1 + ((this.r() * 4) | 0),
        horns: (this.r() * 3) | 0,
        ship: human ? 'pod' : this.pick(['disc', 'ring', 'long', 'pod']),
        aim: human ? this.pick(['explorers', 'refugees', 'scouts']) : this.pick(Object.keys(AIMS)),
        home: human ? 'a blue planet, the third from its sun' : this.pick(HOMES),
        nature: this.pick(NATURE[shape]),
        log: [],
        gifts: [],
      };
      v.rel = AIMS[v.aim][2];
    }
    delete v.faded;
    Object.assign(v, { id: this.visitors.length + 1, i, from: w.n, to: 1e9, stay: 0, war: 0, count: 3 + ((this.r() * 3) | 0) });
    this.visitors.push(v);
    this.last = w.n;
    if (why === 'help') return v;
    if (!P) {
      this.say(
        v,
        'They landed too late',
        `The ${v.name} walked through the empty houses and recorded everything. They left a light on when they went.`,
      );
      this.after(4, 'leave', { v: v.id });
      return v;
    }
    const p = this.someone(I);
    if (p) I.lives.note(p, `Was standing closest when the ship opened. One of the ${v.name} looked straight at ${p.name}.`, 1);
    this.say(
      v,
      old ? `The ${v.name} are back` : 'First contact',
      old
        ? `The ${P.name} recognised the ship before it landed.`
        : `A ship has landed on the shore. The ${v.name} have come from ${v.home}. The ${P.name} are watching from behind the trees.`,
      p?.id,
    );
    this.after(2 + this.r() * 2, old ? 'exchange' : 'contact', { v: v.id });
    return v;
  }
  say(v, t, x, who) {
    v.log.push({ n: this.w.n, t, x });
    this.tell(v.i, t, x, who, v.id);
  }
  get(e) {
    const v = this.visitors[e.v - 1],
      I = this.w.I[v.i];
    return { v, I, m: I.m, P: I.m.people };
  }
  contact(e) {
    const { v, I, P } = this.get(e);
    if (!P) return this.leave(e);
    const p = this.someone(I);
    if (this.r() < 0.62 + v.rel * 0.12) {
      v.rel++;
      if (p) I.lives.note(p, `Learned the first word of the ${v.name}. It means "fire".`, 1);
      this.say(
        v,
        'The first word',
        this.vary('word', [
          'It took two days. The first word they have in common is "fire".',
          'They drew in the sand for a whole afternoon. The first thing both could draw was a house.',
          'A song worked better than words. They repeated it back, almost right.',
        ]),
        p?.id,
      );
    } else {
      v.rel--;
      if (p) I.lives.note(p, `Held out a hand. The ${v.name} took it for a weapon.`, 1);
      this.say(
        v,
        'A misunderstanding',
        this.vary('wrong', [
          `Someone held out a hand. The ${v.name} took it for a weapon. Nobody has slept since.`,
          `A torch, lit to see better. The ${v.name} went back inside and closed the ship.`,
          `A smile. Where the ${v.name} come from, showing teeth means something else.`,
        ]),
        p?.id,
      );
    }
    this.after(3 + this.r() * 3, 'exchange', e);
  }
  exchange(e) {
    const { v, I, m, P } = this.get(e);
    if (!P) return this.leave(e);
    if (v.rel > 0) {
      v.rel++;
      const can = TECH.filter(([k, q]) => !P.knows[k] && q.every((a) => P.knows[a]) && (k !== 'crossing' || I.geo.br)),
        p = this.someone(I);
      if (can.length && this.r() < 0.6) {
        const k = this.pick(can)[0],
          name =
            {
              crossing: 'bridge',
              boats: 'boat building',
              masonry: 'stone',
              field: 'farming',
              stars: 'the stars',
              flight: 'flight',
              rocket: 'rockets',
              festival: 'music',
              tower: 'time',
              hut: 'houses',
            }[k] || k;
        P.knows[k] = this.w.n;
        m.discover(P, k, 1);
        v.gifts.push(name);
        this.say(
          v,
          'A shared discovery',
          `The ${v.name} showed the ${P.name} something they had not worked out yet: ${name}. It would have taken them years.`,
          p?.id,
        );
      } else {
        const [what, x, look] = this.pick(GIFTS.filter((g) => !v.gifts.includes(g[0])).concat([GIFTS[0]])),
          g = {
            t: `A ${v.name} ${what}`,
            x,
            ref: `the ${v.name} ${what}`,
            m: 'alien',
            force: 2.2,
            comfort: 5,
            hue: v.hue,
            ...look,
          };
        (P.inventions ??= []).push(g);
        P.power = (P.power || 0) + g.force;
        P.comfort = (P.comfort || 0) + g.comfort;
        m.place(P, 'invention', DAY * 4, g);
        v.gifts.push(what);
        this.say(v, 'A technology from elsewhere', `The ${v.name} are helping to build a ${what}. ${x}`, p?.id);
      }
      if (p) I.lives.note(p, `Is working with the ${v.name}. Takes notes all night.`);
    } else {
      v.rel--;
      const [t, x, f] = this.pick([
        [
          'A fever',
          `Three days after the landing, people started to fall ill. The ${v.name} say they did not know.`,
          () => (P.pop *= 0.86),
        ],
        ['They have built a post on the hill', `Nobody was asked. The ${v.name} have put up a fence around it.`, () => {}],
        [
          'They are taking samples',
          `Water, soil, leaves. Then an animal, alive. The ${P.name} have asked them to stop.`,
          () => {},
        ],
      ]);
      f();
      this.say(v, t, x);
    }
    this.after(3 + this.r() * 4, 'turn', e);
  }
  turn(e) {
    const { v, I, m, P } = this.get(e);
    if (!P) return this.leave(e);
    const p = this.someone(I);
    if (v.rel >= 2) {
      v.ally = this.w.n;
      if (v.aim === 'refugees' || this.r() < 0.4) {
        v.stay = this.w.n;
        v.to = this.w.n + Math.round((90 + this.r() * 90) * DAY);
        P.comfort = (P.comfort || 0) + 4;
        this.say(
          v,
          v.aim === 'refugees' ? 'They asked to stay' : 'An embassy',
          v.aim === 'refugees'
            ? `The ${v.name} have no home to go back to. The ${P.name} made room by the fire.`
            : `Some of the ${v.name} will live here from now on. The ship will come back for them, one day.`,
          p?.id,
        );
        return;
      }
      this.say(
        v,
        'An alliance',
        `The ${P.name} and the ${v.name} have agreed on one thing: if one calls, the other comes.`,
        p?.id,
      );
      if (p && this.r() < 0.6) {
        const back = this.w.n + Math.round((12 + this.r() * 14) * DAY);
        p.away = [this.w.n, back];
        I.lives.note(p, `Left with the ${v.name}, to see where they come from.`, 1);
        this.next.push({ n: back, f: 'home', v: v.id, p: p.id });
      }
      this.after(2, 'leave', e);
    } else if (v.rel <= -2) {
      v.war = this.w.n;
      m.damage(0.42);
      if (m.people) m.people.pop *= 0.86;
      if (p) I.lives.note(p, `Carried the little ones to the other side of the island when the ${v.name} opened fire.`, 1);
      this.say(
        v,
        'War',
        this.vary('war', [
          `It started at dawn, from the ship. The ${P.name} are fighting with what they have.`,
          `The market is burning. The ${P.name} have moved the little ones to the hill.`,
          `The ${v.name} gave them until sunset to leave. Nobody left.`,
        ]),
        p?.id,
      );
      this.after(2 + this.r() * 3, 'peace', e);
    } else {
      this.say(v, 'They are leaving', `The ${v.name} have seen enough, for now. They marked the island on their map.`);
      this.after(1, 'leave', e);
    }
  }
  peace(e) {
    const { v, I, P } = this.get(e);
    if (!P) {
      this.say(v, 'Nobody is left to fight', `The ${v.name} looked around, and went away. They had not come for this.`);
      return this.leave(e);
    }
    const p = this.someone(I);
    if (this.r() < 0.4 + Math.min(0.35, P.pop * 0.008)) {
      if (p) I.lives.note(p, `Was there when the ${v.name} turned back. Does not like to talk about it.`, 1);
      this.say(
        v,
        'The ship has turned back',
        `The ${P.name} held the shore for days. The ${v.name} left part of their ship behind.`,
        p?.id,
      );
      this.after(8 + this.r() * 8, 'wreck', e);
    } else {
      if (p) I.lives.note(p, `Walked up to the ship with empty hands, and talked until morning.`, 1);
      this.say(
        v,
        'A truce',
        `${p ? p.name : 'Someone'} walked up to the ship with empty hands. The ${v.name} will leave, and will not come back.`,
        p?.id,
      );
    }
    this.leave(e);
  }
  wreck(e) {
    const { v, I, m, P } = this.get(e);
    if (!P) return;
    const can = TECH.filter(([k, q]) => !P.knows[k] && q.every((a) => P.knows[a]) && (k !== 'crossing' || I.geo.br)),
      k = can.length && can[can.length - 1][0];
    if (k) {
      P.knows[k] = this.w.n;
      m.discover(P, k, 1);
    } else P.power = (P.power || 0) + 2;
    this.say(v, 'They are taking the wreck apart', `Piece by piece, the ${P.name} are working out how it flew.`);
  }
  home({ v: id, p: pid }) {
    const { v, I } = this.get({ v: id }),
      p = I.lives.get(pid);
    if (!p || p.end) return;
    const x = this.pick([
      `Has seen ${v.home}. Says the sky there makes no sound.`,
      `Has seen ${v.home}. Brought back a seed, and planted it behind the house.`,
      `Has been to ${v.home}. Missed the smell of the sea every single day.`,
    ]);
    I.lives.note(p, x, 1);
    this.tell(v.i, `${p.name} is back from the stars`, x, pid, id);
  }
  leave({ v: id }) {
    const { v, P } = this.get({ v: id });
    if (v.to < 1e9) return;
    v.to = this.w.n;
    this.last = this.w.n;
    if (v.ally && P && this.r() < 0.5) this.after(50 + this.r() * 60, 'again', { v: id });
  }
  again({ v: id }) {
    const { v, P } = this.get({ v: id });
    if (P && !this.visitors.some((o) => o.name === v.name && o.to > this.w.n)) this.arrive({ i: v.i, old: v });
  }
  // an ally comes when the sky falls
  help(known) {
    for (const i of known) {
      const m = i.m,
        P = m.people;
      if (!P || m.meteor < 0 || this.w.n - m.meteor > 3 * DAY || this.w.n - m.meteor < DAY || this.helped === m.meteor) continue;
      const a = this.visitors.find((v) => v.i === i.k && v.ally && v.to <= this.w.n);
      if (!a) continue;
      this.helped = m.meteor;
      const v = this.arrive({ i: i.k, old: a, why: 'help' });
      m.dust *= 0.45;
      this.say(
        v,
        'They kept their word',
        `The ${P.name} called, and the ${v.name} came. Their ships are clearing the dust from the sky.`,
      );
      this.after(6, 'leave', { v: v.id });
    }
  }
}
export const aimOf = (v) => AIMS[v.aim];
