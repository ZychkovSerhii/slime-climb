// HD-projectile (етап 1c, перемальований з нуля): cell 2, те саме полотно. Генератор — docs/art-upscale/mobs/items.py;
// правити можна й тут. key, w, h, анімації — зі старого файлу.
import { C } from '../palette.js';
import base from '../sprites/projectile.js';

export default {
  ...base,
  cell: 2,
  palette: { g: C.slimeDark, G: C.slime, L: C.slimeLight, w: C.white },
  frames: {
    shot: [
      '........',
      '..LLLG..',
      '.LwLLGG.',
      '.LLLGGG.',
      '.LGGGGg.',
      '.GGGGgg.',
      '..Gggg..',
      '........',
    ],
  },
};
