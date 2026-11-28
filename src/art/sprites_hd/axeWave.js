// HD-axeWave (етап 7, перемальований з нуля): cell 2, те саме полотно. Генератор — docs/art-upscale/mobs/weapons.py;
// правити можна й тут (перегенерація затре). key, w, h, анімації — зі старого файлу.
import { C } from '../palette.js';
import base from '../sprites/axeWave.js';

export default {
  ...base,
  cell: 2,
  palette: { w: C.white, I: C.iceLight, i: C.ice, b: 0x3d6a8f },
  frames: {
    wave: [
      '..ww........',
      '...bIw......',
      '.....iIw....',
      '......iIww..',
      '......biIw..',
      '.......iIww.',
      '.......iIww.',
      '......biIw..',
      '......iIww..',
      '.....iIw....',
      '...bIw......',
      '..ww........',
    ],
  },
};
