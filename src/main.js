// First the time and the last save, both from the server. Then the world.
import CR from './chronicle.js';
import { SEED } from './config.js';
import { open } from './save.js';
import { setClock } from './time.js';

Promise.all([setClock(), open(SAVE_FILE, SEED, CR)]).then(() => import('./app.js'));
