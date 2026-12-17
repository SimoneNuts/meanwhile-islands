// Shared helpers: read the chronicle, know what time it is in the world.
import fs from 'node:fs';
import { EPOCH } from '../src/config.js';

export const DIR = new URL('../chronicle/', import.meta.url);
export const files = fs.readdirSync(DIR).filter((f) => f.endsWith('.json')).sort();
export const raw = (f) => fs.readFileSync(new URL(f, DIR), 'utf8');
export const readAll = () => files.map((f) => JSON.parse(raw(f)));
export const nowHour = () => Math.floor((Date.now() - EPOCH) / 36e5);
export const fileName = (n) => String(n).padStart(4, '0') + '.json';
