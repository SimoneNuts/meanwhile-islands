// Other languages. The world itself only speaks English: its words are part of what everyone shares. The page translates them
// the moment before they are shown, one text at a time, with the sentences in lang/*.txt. What is missing stays in English.
import EN from './lang/legends.en.js';

export const LANGS = { en: 'English', it: 'Italiano' };
const stored = () => {
  try {
    return localStorage.getItem('meanwhile-lang');
  } catch {
    return null;
  }
};
export const lang =
  [stored(), ...(navigator.languages || []).map((l) => l.slice(0, 2).toLowerCase())].find((l) => LANGS[l]) || 'en';
export const choose = (l) => {
  try {
    localStorage.setItem('meanwhile-lang', l);
  } catch {}
  location.reload();
};
export let legends = EN; // the bricks of the legends, in this language

// ---------- the small words each language needs ----------
const GRAMMAR = {
  it: {
    // "i" or "gli", "il", "lo" or "l’": it depends on how the next word starts
    many: (w) => (/^(s[^aeiou]|z|gn|ps|x|y|[aeiou])/i.test(w) ? 'gli ' : 'i ') + w,
    one: (w) => (/^[aeiou]/i.test(w) ? 'l’' : /^(s[^aeiou]|z|gn|ps|x|y)/i.test(w) ? 'lo ' : 'il ') + w,
    a: (w) => (/^(s[^aeiou]|z|gn|ps|x|y)/i.test(w) ? 'uno ' : 'un ') + w,
    bare: (t) => t.replace(/^(un |una |uno |un’|il |lo |la |l’|i |gli |le )/, ''),
    end(t) {
      const G = GRAMMAR.it,
        JOIN = {
          di: { i: 'dei', gli: 'degli', il: 'del', lo: 'dello', la: 'della', le: 'delle', 'l’': 'dell’' },
          da: { i: 'dai', gli: 'dagli', il: 'dal', lo: 'dallo', la: 'dalla', le: 'dalle', 'l’': 'dall’' },
          a: { i: 'ai', gli: 'agli', il: 'al', lo: 'allo', la: 'alla', le: 'alle', 'l’': 'all’' },
        };
      t = t.replace(/@i (\S+)/gi, (m, w) => (m[1] === 'I' ? cap(G.many(w)) : G.many(w)));
      t = t.replace(/@un (\S+)/g, (m, w) => G.a(w)).replace(/@il (\S+)/g, (m, w) => G.one(w));
      t = t.replace(/@(di|da|a|per) (?:(i|gli|il|lo|la|le) |(l’))?/g, (m, p, x, y) => {
        const j = JOIN[p]?.[x || y];
        return j ? j + (y ? '' : ' ') : `${p} ${x ? x + ' ' : y || ''}`;
      });
      return t.replace(/\b(su|in|con) (un’|una |un )/g, '$1 $2');
    },
  },
};
const cap = (s) => s[0].toUpperCase() + s.slice(1),
  low = (s) => s[0].toLowerCase() + s.slice(1);

let exact = new Map(),
  shapes = [],
  things = new Map(),
  parts = [],
  G = null;
const cache = new Map();
const shape = ([en, to]) => {
  const names = [];
  const re = en
    .split(/(\{\w+\})/)
    .map((p) => {
      const m = p.match(/^\{(\w+)\}$/);
      if (!m) return p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      names.push(m[1]);
      return m[1] === 'w' ? '(\\S+)' : m[1] === 'W' ? '([A-Z]\\S*)' : m[1][0] === 'n' && m[1] !== 'name' ? '(\\d+)' : '(.+?)';
    })
    .join('');
  return {
    re: new RegExp(`^${re}$`),
    names,
    to,
    size: en.replace(/\{\w+\}/g, '').length,
    // only a piece that is a sentence of its own can contain more than one
    first: /^\{\w+\} [A-Z]/.test(en),
    last: /[.:] ?\{\w+\}$/.test(en),
  };
};
export function learn(code, o) {
  if (o.legends) legends = o.legends;
  G = GRAMMAR[code] || { end: (t) => t, bare: (t) => t };
  for (const [en, to] of o.text) /\{\w+\}/.test(en) ? shapes.push(shape([en, to])) : exact.set(en, to);
  for (const [en, to] of o.things) /\{\w+\}/.test(en) ? parts.push(shape([en, to])) : things.set(en, to);
  for (const k in EN.title) exact.set(EN.title[k], legends.title[k]);
  shapes.sort((a, b) => b.size - a.size);
}
const put = (s, m, f) =>
  G.end(
    s.to.replace(/\{(\w+)(-?)\}/g, (_, k, bare) => {
      const v = f(m[s.names.indexOf(k) + 1]);
      return bare ? G.bare(v) : v;
    }),
  );
// what things are made of: "a sharp piece of stone tied to a branch"
function thing(t, d = 0) {
  if (d > 9) return null;
  const a = /^(an?|the) /i.exec(t),
    s = a ? t.slice(a[0].length) : t;
  const named = written().find((c) => c.type === 'material' && c.name === s)?.lang?.[lang]?.name;
  if (named) return named;
  if (things.has(s)) return things.get(s);
  for (const p of parts) {
    const m = p.re.exec(s);
    if (m && !m.slice(1).some((v) => /[.!?:]/.test(v))) return put(p, m, (v) => thing(v, d + 1) ?? v);
  }
  if (a && d) return /^[a-z-]+$/.test(s) && G.a ? (a[1].toLowerCase() === 'the' ? G.one(s) : G.a(s)) : null;
  return null;
}
// the names of the islands stay as they are, even when they are also the name of a thing
const NAMES = new Set();
export const keep = (names) => names.forEach((n) => NAMES.add(n));
// The pages written by the AI bring their own words, one set for each language. A page without them stays as it was written:
// better whole in English than half in two languages
let written = () => [];
export const pagesFrom = (f) => (written = f);
const own = (t) => {
  for (const c of written()) {
    const o = c.lang?.[lang];
    if (t === c.title) return o?.title || t;
    if (t === c.text) return o?.text || t;
    if (c.name && o?.name && t === c.name) return o.name;
  }
  return null;
};
function whole(t, d = 0) {
  if (NAMES.has(t)) return t;
  const mine = own(t);
  if (mine !== null) return mine;
  if (exact.has(t)) return exact.get(t);
  if (t.endsWith('.') && exact.has(t.slice(0, -1))) return exact.get(t.slice(0, -1)) + '.';
  // a plain list: "thick fur, big ears"
  if (t.includes(', ') && t.split(', ').every((v) => exact.has(v)))
    return t
      .split(', ')
      .map((v) => exact.get(v))
      .join(', ');
  const up = /^[A-Z]/.test(t),
    o = up ? low(t) : cap(t);
  if (exact.has(o)) return up ? cap(exact.get(o)) : low(exact.get(o));
  if (d > 4) return null;
  let m = /^(The|the) ([A-Z][\w’'-]*)$/.exec(t);
  if (m && G.many) return m[1] === 'The' ? cap(G.many(m[2])) : G.many(m[2]);
  for (const s of shapes) {
    m = s.re.exec(t);
    if (m && !m.slice(1).some((v, i, a) => /[.!?] /.test(v) && !(s.first && !i) && !(s.last && i === a.length - 1)))
      return put(s, m, (v) => whole(v, d + 1) ?? thing(v, 1) ?? pieces(v) ?? v);
  }
  m = /^the ([a-z-]+)$/.exec(t);
  return m && G.one && d ? G.one(m[1]) : null;
}
function pieces(t) {
  const p = t.split(/(?<=[.!?”"]) +(?=\S)/);
  if (p.length < 2) return null;
  const out = [];
  let any = 0;
  for (let i = 0; i < p.length;) {
    let j = p.length - (i ? 0 : 1),
      r = null;
    for (; j > i; j--) if ((r = whole(p.slice(i, j).join(' ')) ?? (j === i + 1 ? made(p[i]) : null)) !== null) break;
    if (r === null) j = i + 1;
    else any++;
    out.push(r ?? p[i]);
    i = j;
  }
  return any ? out.join(' ') : null;
}
// a sentence that is only a thing: "A bowl of clay."
const made = (s) => {
  const t = s.replace(/\.$/, ''),
    r = /^[A-Z]/.test(t) ? thing(low(t)) : null;
  return r === null ? null : cap(r) + (s === t ? '' : '.');
};
export function translate(t) {
  if (!G || !/[a-z]{2}/i.test(t)) return t;
  if (cache.has(t)) return cache.get(t);
  const s = t.replace(/\s+/g, ' ').trim(),
    r = whole(s) ?? pieces(s) ?? (/^An? /.test(s) ? made(s) : null),
    o = r === null ? t : t.match(/^\s*/)[0] + r + t.match(/\s*$/)[0];
  if (cache.size > 4000) cache.clear();
  cache.set(t, o);
  return o;
}
// ---------- the page ----------
const ATTR = ['aria-label', 'alt', 'title'];
function visit(n) {
  if (n.nodeType === 3) {
    if (n.parentNode?.nodeName === 'SCRIPT' || n.parentNode?.nodeName === 'STYLE') return;
    const t = translate(n.nodeValue);
    if (t !== n.nodeValue) n.nodeValue = t;
  } else if (n.nodeType === 1) {
    for (const a of ATTR) if (n.hasAttribute(a)) label(n, a);
    for (const c of n.childNodes) visit(c);
  }
}
const label = (n, a) => {
  const t = translate(n.getAttribute(a));
  if (t !== n.getAttribute(a)) n.setAttribute(a, t);
};
export async function speak() {
  document.documentElement.lang = lang;
  if (lang === 'en') return;
  try {
    const o = WORDS[lang] || (await (await fetch(`${lang}.json?${BUILD}`, { signal: AbortSignal.timeout(8000) })).json());
    learn(lang, o);
  } catch {
    document.documentElement.lang = 'en';
    return; // English, then
  }
  visit(document.body);
  new MutationObserver((l) => {
    for (const m of l)
      if (m.type === 'childList') m.addedNodes.forEach(visit);
      else if (m.type === 'attributes') label(m.target, m.attributeName);
      else visit(m.target);
  }).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTR });
}
