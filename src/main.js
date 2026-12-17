// First the time, the news and the last save, all from the server. Then the world, up to now.
import { Archipelago, byHour } from './archipelago.js';
import { SEED } from './config.js';
import { asks, dice, first, listen, pages, past, save } from './news.js';
import { open } from './save.js';
import { hoursNow, setClock } from './time.js';
import { speak } from './i18n.js';

const DAY = 24,
  wait = (ms) => new Promise((f) => setTimeout(f, ms)),
  say = (t) => (document.getElementById('catching').textContent = t);
async function latest() {
  for (const s of [save, ...[...past].reverse()])
    if (s && s.n <= hoursNow())
      try {
        return await open(s.file, SEED, pages, dice, asks);
      } catch {} // the one before will do: it only takes a little longer
  return first === 0 ? new Archipelago(SEED, pages, dice, asks) : null;
}
async function start() {
  await Promise.all([speak(), listen(setClock())]);
  let world = await latest();
  for (let k = 1; !world; k++) {
    say('There is fog on the sea. Trying again in a moment.');
    await wait(Math.min(30, 3 * k) * 1000);
    await listen();
    world = await latest();
  }
  // what happened since the save. The last days are left to the page, which keeps a picture of each of them
  const from = world.n,
    t0 = performance.now();
  if (from)
    while (world.n < hoursNow() - 6 * DAY) {
      const t = performance.now();
      while (world.n < hoursNow() - 6 * DAY && performance.now() - t < 40) world.step();
      if (t - t0 > 500) say(`Catching up: day ${Math.floor(world.n / DAY) + 1}`);
      await wait(0);
    }
  say('');
  globalThis.WORLD = world;
  await import('./app.js');
}
start();
