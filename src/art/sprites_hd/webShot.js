// HD-webShot (етап 1c, перемальований з нуля): cell 2, те саме полотно. Генератор — docs/art-upscale/mobs/items.py;
// правити можна й тут. key, w, h, анімації — зі старого файлу.
import { C } from '../palette.js';
import base from '../sprites/webShot.js';

export default {
  ...base,
  cell: 2,
  palette: base.palette,
  frames: {
    shot: [
      '........',
      '..wwww..',
      '.wwggww.',
      '.wwwwgg.',
      '.wgwggg.',
      '.wwgggg.',
      '..gggg..',
      '........',
    ],
  },
};
