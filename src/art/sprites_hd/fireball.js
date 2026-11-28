// HD-fireball (етап 7, перемальований з нуля): cell 2, те саме полотно. Генератор — docs/art-upscale/mobs/weapons.py;
// правити можна й тут (перегенерація затре). key, w, h, анімації — зі старого файлу.
import { C } from '../palette.js';
import base from '../sprites/fireball.js';

export default {
  ...base,
  cell: 2,
  palette: { r: C.lavaDark, o: C.lava, y: C.lavaHot, w: C.white },
  frames: {
    shot: [
      '....o...',
      '..oryo..',
      '.ryyyor.',
      '.yywooo.',
      '.ywwwor.',
      '.owyyrr.',
      '.ooorrr.',
      '..rrrr..',
    ],
  },
};
