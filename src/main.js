// First the time, the news and the last save, all from the server. Then the world.
import { SEED } from './config.js';
import { dice, listen, pages } from './news.js';
import { open } from './save.js';
import { setClock } from './time.js';

Promise.all([setClock(), listen()])
  .then(() => open(SAVE_FILE, SEED, pages, dice))
  .then(() => import('./app.js'));
