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
    ].filter((n, i, l) => l.indexOf(n) === i),
    r = rnd(seed * 7);
  for (let i = a.length - 1; i > 0; i--) {
    const j = (r() * (i + 1)) | 0;
    [a[i], a[j]] = [a[j], a[i]];
  }
  return ({ k: i, gen }) => {
    if (i === 0) return 'Meanwhile'; // the first one, and the heart of it all
    // an island that came out of the fog in the place of another one has its own name
    const k = i + 100 * (gen || 0);
    if (k <= a.length) return a[k - 1];
    const q = rnd((seed * 31 + k * 7919) | 0),
      of = (l) => l[(q() * l.length) | 0];
    return of(FIRST) + of(LAST);
  };
};
// when the list is over, names are put together the way people do: what you see first, and where you put the boat
const FIRST =
    'Alder Amber Ash Bell Birch Bright Candle Clover Copper Crow Dusk Elder Ember Fern Finch Frost Gorse Hare Hazel Heron Honey Ivy Kestrel Linden Maple Marl Mist Moon Moth Oat Otter Owl Pebble Pine Plum Quill Reed Robin Rush Salt Sedge Silver Sorrel Star Swan Thistle Thrush Velvet Willow Wren'.split(
      ' ',
    ),
  LAST =
    'bay by combe cove croft dell fall field ford garth haven holm hollow isle land mere moor ness nook point reach rest ridge rock sand shore side stead strand stone tide wash water well wick wold'.split(
      ' ',
    );
