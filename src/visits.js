// Visitors. They come only if someone on the islands has looked at the sky for long enough, or has sent something up.
// They never touch the rules of the world: they are seen, talked about, and sometimes change the life of someone with a name.
// Own random numbers, like the lives.
import { rnd } from './shape.js';

const DAY = 24;
const SHIPS = ['plate', 'teapot', 'umbrella', 'stone'];
const SHAPES = ['blob', 'tall', 'cube', 'jelly', 'egg'];
const pick3 = {
  manner: [
    'Greet everyone by lying down.',
    'Answer before the question.',
    'Arrive a little before they leave.',
    'Only talk to whoever is asleep.',
    'Are convinced that the stones are in charge.',
    'Apologise to doors.',
    'Take turns having a face.',
    'Count down, but never say to what.',
  ],
  pay: [
    'with shadows',
    'with Tuesdays',
    'with the smell of rain',
    'with one very long nod',
    'with buttons that are still warm',
    'in advance, for something else',
  ],
  fear: ['spoons', 'the number four', 'being thanked', 'anything round', 'their own hats', 'the sound of soup'],
  like: [
    'stairs that go nowhere',
    'holding the rope',
    'watching water boil',
    'the word "perhaps"',
    'queues',
    "other people's birthdays",
  ],
  say: [
    '"You were taller in the picture."',
    '"Is this still the same day?"',
    '"We came as soon as you will call."',
    '"Who is feeding the moon?"',
    '"We have met your grandchildren. Lovely."',
    '"Please do not mind the ship, it is shy."',
  ],
};
const HUMAN = {
  manner: 'Look at a small light in their hand, then at the sea, then at the light again.',
  pay: 'with a thin card that nobody here can use',
  fear: 'silence',
  like: 'measuring things',
  say: '"What is the password?"',
};
// what can happen while they are here: [title, text, needs someone with a name]
const MEET = [
  ['A gift', '{V} gave {p} a box. Inside there is a slightly smaller afternoon.'],
  ['Another gift', '{V} left a jar of somebody else\'s summer by the fire. It is labelled "not yet".'],
  ['They have been talking to the mill', 'For two days. {V} thought it was in charge. The mill has not denied it.', 'mill'],
  ['Dinner', '{P} cooked for everyone. {V} ate the plates and thanked the soup.'],
  ['A new game', '{V} are teaching {p} a game. Nobody knows the rules. {P} are winning.'],
  ['A very small war', 'It lasted eleven minutes and it was about a hat. Both sides apologised to the hat.'],
  ['They tried to buy the sea', '{V} made a fair offer. {P} said they would have to ask it.'],
  ['They have opened a shop', 'It sells one thing. It is not for sale.', 'market'],
  ['A wedding, probably', 'There were flowers, and someone cried, and {v} threw the rice back.'],
  ['They corrected the stars', '{V} moved one a little to the left. It does look better.', 'stars'],
  ['They are learning the language', 'So far {v} can say "bread" and "I did not see anything".'],
  ['Everyone is wearing a scarf', '{V} think it is how you breathe here.'],
];
const ALONE = [
  ['They bowed to a fish', 'For a long time. Then they wrote something down.'],
  ['They asked the hill for directions', 'They seem to have got an answer.'],
  ['They planted a stone', 'They water it every morning. It may be working.'],
  ['They are waiting for someone', '{V} have put out chairs. There are more chairs than there are of them.'],
];
const HUMANS = [
  ['They keep holding up a small light', 'Then they look at the light, instead of the sunset.'],
  ['They say there are eight billion of them', 'Nobody believed it. It would be far too loud.'],
  ['They measured the island', 'Twice. They seemed disappointed, and said it has potential.'],
  ['They asked who owns all this', 'Everyone looked at each other, then at the sea.'],
  ['One of them sat down', 'Just sat there, all evening, without the light. The others had to come back for them.'],
];
const ENDS = [
  ['They left before breakfast', 'The ship folded itself four times and went into a pocket.'],
  ['They are gone', 'They said goodbye to everyone, including two who are not born yet.'],
  ['They walked into the sea', 'In a line, holding hands. The ship followed, a bit later, looking embarrassed.'],
];

export class Visits {
  constructor(world, seed) {
    this.w = world;
    this.r = rnd((Math.imul(seed, 3571) + 99991) | 0);
    this.visitors = [];
    this.tales = [];
    this.next = []; // what is going to happen: {n, f, ...}
    this.lastVisit = -999;
    this.told = [];
  }
  pick(a) {
    return a[(this.r() * a.length) | 0];
  }
  tell(i, t, x, who, extra) {
    this.tales.push({ n: this.w.n, k: 'visit', t, x, i, ...(who ? { who } : {}), ...extra });
  }
  here(k, n) {
    return this.visitors.filter((v) => v.i === k && v.from <= n && v.to + 8 > n);
  }
  someone(i) {
    const a = i.lives.cast().filter((p) => p.kind === 'folk' && (this.w.n - p.born) / DAY > 13);
    return a.length ? this.pick(a) : null;
  }
  after(days, f, o) {
    this.next.push({ n: this.w.n + Math.max(1, Math.round(days * DAY)), f, ...o });
  }
  step() {
    const w = this.w;
    for (const e of this.next.filter((e) => e.n <= w.n)) this[e.f](e);
    this.next = this.next.filter((e) => e.n > w.n);
    if (w.n % 6 || w.n < 8 * DAY) return;
    const r = () => this.r(),
      known = w.I.filter((i) => (i.seen >= 0 && w.n - i.seen > 3 * DAY) || i.k === 0);
    if (w.n - this.lastVisit > 24 * DAY && !this.next.some((e) => e.f === 'arrive' || e.f === 'again')) {
      const up = known.find((i) => i.m.people?.knows.rocket && w.n - i.m.people.knows.rocket > 10 * DAY),
        eyes = up || known.find((i) => i.m.people?.knows.stars && w.n - i.m.people.knows.stars > 9 * DAY);
      if (eyes && r() < 0.25 * (up ? 0.14 : 0.05)) this.signal(eyes, up);
    }
  }
  signal(i, up) {
    const P = i.m.people.name;
    this.lastVisit = this.w.n;
    const p = this.someone(i);
    if (p) i.lives.note(p, 'Heard something from the sky. Answered, to be polite.', 1);
    this.tell(
      i.k,
      up ? 'Something answered' : 'A light that blinks back',
      up
        ? `The ${P} sent something up. Weeks later, something knocked on the roof of the sky.`
        : `The ${P} waved a lantern from the dome, as a joke. Very far away, a light waved back.`,
      p?.id,
    );
    this.after(4 + this.r() * 5, 'arrive', { i: i.k });
  }
  arrive({ i, old }) {
    const w = this.w,
      I = w.I[i],
      P = I.m.people,
      human = !old && this.r() < 0.2 && !this.visitors.some((v) => v.human),
      syl = ['oo', 'zi', 'mu', 'ka', 'lo', 'bri', 'nae', 'pli', 'uu', 'xo', 'ti', 'gla', 'wem', 'ro'],
      v = old
        ? { ...old, log: [...old.log] }
        : {
            name: '',
            human,
            shape: human ? 'human' : this.pick(SHAPES),
            hue: this.r(),
            eyes: 1 + ((this.r() * 4) | 0),
            horns: (this.r() * 3) | 0,
            ship: human ? 'stone' : this.pick(SHIPS),
            count: 3 + ((this.r() * 3) | 0),
            log: [],
            ...Object.fromEntries(Object.keys(pick3).map((k) => [k, human ? HUMAN[k] : this.pick(pick3[k])])),
          };
    if (!old) {
      if (human) v.name = 'Humans';
      else {
        const s = this.pick(syl) + this.pick(syl) + (this.r() < 0.5 ? this.pick(syl) : '');
        v.name = s[0].toUpperCase() + s.slice(1);
      }
    }
    Object.assign(v, { id: this.visitors.length + 1, i, from: w.n, to: 1e9, gone: 0, stay: 0 });
    this.visitors.push(v);
    this.lastVisit = w.n;
    const look = human
      ? 'Tall, with fur only on top. They look lost.'
      : {
          blob: 'They are round, and not always in the same direction.',
          tall: 'They are so tall that they introduce themselves in two parts.',
          cube: 'They are square. They seem proud of it.',
          jelly: 'You can see what they had for lunch.',
          egg: 'They wobble when they are happy. They are very happy.',
        }[v.shape];
    this.say(
      v,
      old ? 'They are back' : `Visitors`,
      old
        ? `The ${v.name} say it has been a thousand years. They brought back the soup.`
        : `The ${v.name} have landed${P ? ', and the ' + P.name + ' have put the water on' : ''}. ${look}`,
    );
    const p = this.someone(I);
    if (p) I.lives.note(p, `Was the first to shake something that might have been a hand. ${v.human ? 'It was.' : ''}`.trim(), 1);
    const n = 2 + ((this.r() * 3) | 0);
    let d = 0;
    for (let k = 0; k < n; k++) this.after((d += 2.5 + this.r() * 4), 'meet', { v: v.id });
    if (p && this.r() < 0.45) this.after((d += 2), 'taken', { v: v.id });
    this.after(d + 3 + this.r() * 4, 'leave', { v: v.id });
  }
  say(v, t, x, who) {
    v.log.push({ n: this.w.n, t, x });
    this.tell(v.i, t, x, who, { v: v.id });
  }
  fill(s, v, P) {
    return s
      .replaceAll('{V}', 'The ' + v.name)
      .replaceAll('{v}', 'the ' + v.name)
      .replaceAll('{P}', P ? 'The ' + P.name : 'Everyone')
      .replaceAll('{p}', P ? 'the ' + P.name : 'everyone');
  }
  meet({ v: id }) {
    const v = this.visitors[id - 1],
      I = this.w.I[v.i],
      P = I.m.people,
      all = (v.human && this.r() < 0.75 ? HUMANS : P ? MEET.filter((m) => !m[2] || P.knows[m[2]]) : ALONE).filter(
        (m) => !v.log.some((l) => l.t === m[0]) && !this.told.includes(m[0]),
      );
    if (!all.length) return;
    const [t, x] = this.pick(all),
      p = this.someone(I);
    this.told = [...this.told, t].slice(-7);
    if (p && this.r() < 0.6)
      I.lives.note(
        p,
        this.pick([
          `Is trying to explain soup to the ${v.name}.`,
          `Has become friends with one of the ${v.name}. Not sure which one.`,
          `Traded a button with the ${v.name}. Got a Tuesday.`,
          `Showed the ${v.name} the waterfall. They asked when it ends.`,
        ]),
      );
    this.say(v, t, this.fill(x, v, P), p?.id);
  }
  taken({ v: id }) {
    const v = this.visitors[id - 1],
      p = this.someone(this.w.I[v.i]);
    if (!p || p.away) return;
    const back = this.w.n + Math.round((10 + this.r() * 12) * DAY);
    p.away = [this.w.n, back];
    this.w.I[v.i].lives.note(p, `Went to see where the ${v.name} live. "Back for dinner."`, 1);
    this.say(v, `${p.name} went with them`, `Just to have a look. Took a sandwich.`, p.id);
    this.next.push({ n: back, f: 'home', v: id, p: p.id });
  }
  home({ v: id, p: pid }) {
    const v = this.visitors[id - 1],
      L = this.w.I[v.i].lives,
      p = L.get(pid);
    if (!p || p.end) return;
    const x = this.pick([
      'Says it lasted one afternoon. Has a second shadow now, and is very attached to it.',
      'Says their sea is kept in a drawer. Will not say more.',
      'Met someone there who looked exactly the same. They did not get along.',
      'Came back with the same sandwich, untouched, and a long white feather.',
    ]);
    L.note(p, x, 1);
    this.tell(v.i, `${p.name} is back`, x, pid, { v: id });
  }
  leave({ v: id }) {
    const v = this.visitors[id - 1],
      P = this.w.I[v.i].m.people;
    this.lastVisit = this.w.n;
    if (P && this.r() < 0.35) {
      v.stay = this.w.n;
      v.to = this.w.n + Math.round((60 + this.r() * 80) * DAY);
      this.say(v, 'Two of them decided to stay', `The ${v.name} who stayed have asked for a small house and a large umbrella.`);
      return;
    }
    v.to = this.w.n;
    const [t, x] = this.pick(ENDS);
    this.say(v, t, x);
    if (this.r() < 0.55) this.after(35 + this.r() * 50, 'again', { v: id });
  }
  again({ v: id }) {
    const v = this.visitors[id - 1];
    if (this.w.I[v.i].seen >= 0) this.arrive({ i: v.i, old: v });
  }
}
