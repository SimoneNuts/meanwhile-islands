// Deep time runs fast, history runs slow.
// For the first 15 days, one of our days is six of theirs: bare rock would take months otherwise.
// Then their time slows down a little every day, until day 60. From there on, their days are our days.
import { EPOCH } from './config.js';

const FAST = 6;
const YOUNG = 15; // real days at full speed
const GROWN = 60; // real days until their time matches ours

// hours of the world after `t` real hours
export const worldHours = (t) => {
  const d = t / 24;
  if (d <= YOUNG) return t * FAST;
  const u = Math.min(d, GROWN) - YOUNG;
  const slowing = FAST * u - ((FAST - 1) / (2 * (GROWN - YOUNG))) * u * u;
  return (FAST * YOUNG + slowing + Math.max(0, d - GROWN)) * 24;
};
export const hoursNow = () => worldHours((Date.now() - EPOCH) / 36e5);
