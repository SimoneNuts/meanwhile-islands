// What the islands are called. The same names on the page and in history/.
import { rnd } from './shape.js';

export const islandNames = (seed) => {
  const a = [
      'Saltmere',
      'Thistledown',
      'Halfmoon',
      'Lantern Rock',
      'Fennick',
      'Cockleshore',
      'Old Myrtle',
      'Windrest',
      'Cricket Bay',
      'Undertow',
      'Cloudberry',
      'Sandpiper',
      'Pearlwater',
      'Coral End',
      'Evensong',
      'Wild Thyme',
      'Dewfall',
      'Amberley',
      'Southwind',
      'Quince',
      'Nightjar',
      'Brinehollow',
      'Daybreak',
      'Pumice',
      'Marjoram',
      'Eel Point',
      'Gull Rest',
      'Hollybank',
      'Tidewell',
      'Mossley',
      'Driftwood',
      'Barley Rock',
      'Kettle Bay',
      'Larkhaven',
      'Fiddlehead',
      'Opal Reach',
      'Bramblewick',
      'Nettlecombe',
      'Periwinkle',
      'Slow Harbour',
      'Juniper Cay',
      'Oyster Moon',
      'Farthing',
      'Rosemary',
      'Tern Hollow',
      'Applecross Bay',
      'Saffron',
      'Little Ember',
      'Mistral',
      'Plover',
      'Quiet Cove',
      'Hazel Deep',
    ],
    r = rnd(seed * 7);
  for (let i = a.length - 1; i > 0; i--) {
    const j = (r() * (i + 1)) | 0;
    [a[i], a[j]] = [a[j], a[i]];
  }
  return ({ k: i, gen }) => {
    // an island that came out of the fog in the place of another one has its own name
    const k = i + 14 * (gen || 0);
    return i === 0 ? 'First Island' : a[(k - 1) % a.length] + (k > a.length ? ' ' + (1 + Math.floor((k - 1) / a.length)) : '');
  };
};
