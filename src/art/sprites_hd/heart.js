// HD-heart (етап 1c, перемальований з нуля): cell 2, те саме полотно. Генератор — docs/art-upscale/mobs/items.py;
// правити можна й тут. key, w, h, анімації — зі старого файлу.
import { C } from '../palette.js';
import base from '../sprites/heart.js';

export default {
  ...base,
  cell: 2,
  palette: { k: C.outline, x: C.heartDark, X: C.heart, Y: 0xff8095, w: C.white },
  frames: {
    heart: [
      '...kkk....kkk...',
      '..kXXXkkkkXxxk..',
      '.kXXYYXXXXXXxxk.',
      'kXXwwYXXXXXXxxxk',
      'kXXwYYYXXXXXxxxk',
      'kXXYYYXXXXXXxxxk',
      '.kXXXXXXXXXXxxk.',
      '.kXXXXXXXXXxxxk.',
      '..kkXXXXXXXxkk..',
      '....kXXXXXxk....',
      '.....kXXxxk.....',
      '......kxxk......',
      '.......kk.......',
      '................',
    ],
  },
};
