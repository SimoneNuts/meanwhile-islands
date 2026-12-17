// Deep time runs fast, history runs slow.
// At the beginning one of our hours is a whole day of theirs: bare rock is not much to look at.
// Then their time slows down, first quickly, then gently, until day 60. From there on, their days are our days.
import { EPOCH } from './config.js';

// [real days since the beginning, how many of their days fit in one of ours]; straight lines in between
const PACE = [
  [0, 24],
  [2, 24],
  [7, 4],
  [60, 1],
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
const real = () => (Date.now() - EPOCH) / 36e5;
export const hoursNow = () => worldHours(real());
// days of theirs in one of our days, right now
export const paceNow = () => worldHours(real() + 1) - worldHours(real());
