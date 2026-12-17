// How fast their time goes. The first day tried a few speeds: three hours of sprint through two weeks of bare rock,
// then slower, then faster again. Since that evening it is always the same: 240 of their days in one of ours,
// six minutes each. What has already been lived keeps the speed it had, or the past would change.
import { EPOCH } from './config.js';

// [real days since the beginning, how many of their days fit in one of ours]; straight lines in between
const PACE = [
  [0, 112],
  [0.125, 112],
  [0.13, 24],
  [0.2153, 24],
  [0.2154, 48],
  [0.28125, 48],
  [0.2813, 240],
];

// hours of the world after `t` real hours
export const worldHours = (t) => {
  const d = t / 24;
  let days = 0;
  for (let i = 0; i < PACE.length; i++) {
    const [a, va] = PACE[i],
      [b, vb] = PACE[i + 1] || [Infinity, va],
      u = Math.min(d, b) - a;
    if (u <= 0 && i) break;
    days += va * u + (b === Infinity ? 0 : ((vb - va) * u * u) / (2 * (b - a)));
  }
  return days * 24;
};
// What time it is. Not for the clock of this device to say: it can be wrong, or turned forward to peek.
// The server that sends the page also sends its own time, and from then on we only count the seconds.
let clock = () => Date.now();
export const wall = () => clock();
export async function setClock() {
  try {
    const t0 = performance.now(),
      a = await fetch(`clock.txt?${Math.random()}`, { method: 'HEAD', cache: 'no-store', signal: AbortSignal.timeout(2500) }),
      t1 = performance.now(),
      sent = Date.parse(a.headers.get('date'));
    if (!a.ok || !(sent > EPOCH)) return;
    const then = sent + 500 + (t1 - t0) / 2; // the header has no milliseconds, and the answer had to travel
    clock = () => then + performance.now() - t1;
  } catch {} // no network, or a page opened from a folder: the device will do
}
const real = () => (wall() - EPOCH) / 36e5;
// how many of our minutes ago it was that hour there
export const minutesAgo = (n) => {
  let a = 0,
    b = Math.max(real(), 0);
  const c = b;
  if (worldHours(b) <= n) return 0;
  for (let i = 0; i < 40; i++) {
    const m = (a + b) / 2;
    worldHours(m) < n ? (a = m) : (b = m);
  }
  return (c - a) * 60;
};
export const hoursNow = () => worldHours(real());
// days of theirs in one of our days, right now
export const paceNow = () => worldHours(real() + 1) - worldHours(real());
