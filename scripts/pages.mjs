// Shared helpers: read the chronicle, know what time it is in the world.
import fs from 'node:fs';
import { hoursNow } from '../src/time.js';

export const DIR = new URL('../chronicle/', import.meta.url);
export const files = fs.readdirSync(DIR).filter((f) => f.endsWith('.json')).sort();
export const raw = (f) => fs.readFileSync(new URL(f, DIR), 'utf8');
export const readAll = () => files.map((f) => JSON.parse(raw(f)));
export const nowHour = () => Math.max(0, Math.floor(hoursNow()));
export const fileName = (n) => String(n).padStart(4, '0') + '.json';
