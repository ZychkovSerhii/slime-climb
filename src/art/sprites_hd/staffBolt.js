// HD-staffBolt (етап 7, перемальований з нуля): cell 2, те саме полотно. Генератор — docs/art-upscale/mobs/weapons.py;
// правити можна й тут (перегенерація затре). key, w, h, анімації — зі старого файлу.
import { C } from '../palette.js';
import base from '../sprites/staffBolt.js';

export default {
  ...base,
  cell: 2,
  palette: { k: C.outline, L: C.metalLight, M: C.metal, m: C.metalDark, i: C.ice, I: C.iceLight, b: 0x3d6a8f, w: C.white },
  frames: {
    hold: [
      '...............kwkwkkw',
      '................kIwikk',
      '..............kkIwwwik',
      'kkkkkkkkkkkkkkLIIIwwii',
      'iLLLLILLLLILLLMMiibbbk',
      'IMMMMiMMMMiMMMMMkibbk.',
      'immmmbmmmmbmmmmMkibbkk',
      'kkkkkkkkkkkkkkmMkkbkkw',
    ],
  },
};
