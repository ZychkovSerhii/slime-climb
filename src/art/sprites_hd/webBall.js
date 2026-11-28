// HD-webBall (етап 7, перемальований з нуля): cell 2, те саме полотно. Генератор — docs/art-upscale/mobs/weapons.py;
// правити можна й тут (перегенерація затре). key, w, h, анімації — зі старого файлу.
import { C } from '../palette.js';
import base from '../sprites/webBall.js';

export default {
  ...base,
  cell: 2,
  palette: { k: C.outline, W: C.white, w: 0xe4ebe7, g: 0xa9b4ae },
  frames: {
    ball: [
      '....kkkkk....',
      '..kkWWWWWkk..',
      '.kgWWWWWWWgk.',
      '.kWgWgggggWk.',
      'kWWWWWWWggWwk',
      'kWWgWgWgWgWwk',
      'kWWgWWgWWgwwk',
      'kWWgWgWgWgwwk',
      'kWWggWWWggwwk',
      '.kWgggggggwk.',
      '.kgWWWwwwwgk.',
      '..kkwwwwwkk..',
      '....kkkkk....',
    ],
  },
};
