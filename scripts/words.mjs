// The sentences of the other languages, from lang/*.txt. Run by itself it lives a few worlds and lists what has no translation yet.
import fs from 'node:fs';
const DIR = new URL('../lang/', import.meta.url);

export function readLang(file) {
  const out = { text: [], things: [] };
  let where = 'text',
    en = null;
  for (const l of fs.readFileSync(new URL(file, DIR), 'utf8').split('\n')) {
    const s = l.trim();
    if (!s || s[0] === '#') continue;
    if (s === '[things]') where = 'things';
    else if (en === null) en = s;
    else {
      out[where].push([en, s]);
      en = null;
    }
  }
  if (en !== null) throw new Error(`${file}: "${en}" has no second line`);
  return out;
}
export async function allLangs() {
  const all = {};
  for (const f of fs.readdirSync(DIR).filter((f) => f.endsWith('.txt'))) {
    const code = f.slice(0, -4);
    all[code] = { ...readLang(f), legends: (await import(`../src/lang/legends.${code}.js`)).default };
  }
  return all;
}

if (process.argv[1] === new URL(import.meta.url).pathname) {
  const code = process.argv[2] || 'it',
    worlds = +process.argv[3] || 3;
  globalThis.navigator ??= { languages: [] };
  globalThis.localStorage ??= { getItem: () => code };
  globalThis.WORDS = {};
  globalThis.BUILD = '';
  const { learn, translate } = await import('../src/i18n.js'),
    { Archipelago } = await import('../src/archipelago.js'),
    { guide } = await import('../src/guide.js').catch(() => ({})),
    { createHash } = await import('node:crypto');
  learn(code, (await allLangs())[code]);
  const said = new Map();
  for (let s = 1; s <= worlds; s++) {
    const dice = [];
    for (let h = 240; h < 12000; h += 240) dice.push({ hour: h, roll: createHash('sha256').update(`${s}w${h}`).digest('hex') });
    const w = new Archipelago(s * 53, [], dice);
    const add = (t, from) => t && said.set(t, from);
    while (w.n < 12000) {
      w.step();
      if (w.n % 240) continue;
      for (const i of w.I) {
        add(i.m.era(), 'era');
        for (const e of i.m.history) if (!e.lg) (add(e.t, e.k), add(e.x, e.k));
        for (const e of i.lives.tales) (add(e.t, 'life'), add(e.x, 'life'));
        for (const p of i.lives.all) {
          (add(p.trait, 'trait'), add(p.want?.line, 'want'), add(p.role, 'role'));
          for (const d of p.diary) add(d.t, 'diary');
        }
        if (guide)
          for (const l of i.m.L) {
            const g = guide(l, i.m.L, null);
            for (const k of ['note', 'size', 'mind', 'body'])
              for (const t of k === 'body' || k === 'mind' ? g[k].split(', ') : [g[k]]) add(t, 'guide');
            add(g.eats.text, 'guide');
          }
      }
      for (const e of w.visits.tales) (add(e.t, 'visit'), add(e.x, 'visit'));
    }
  }
  const left = [...said].filter(([t]) => translate(t) === t && !/^[A-Z][a-z]+$/.test(t));
  console.log(`${code}: ${said.size} different texts, ${((1 - left.length / said.size) * 100).toFixed(1)}% translated`);
  for (const [t, k] of left.slice(0, 60)) console.log(`  [${k}] ${t}`);
  if (process.argv[4]) {
    const all = [...said.keys()];
    for (let k = 0; k < all.length; k += Math.ceil(all.length / +process.argv[4])) console.log(`${all[k]}\n    ${translate(all[k])}`);
  }
}
