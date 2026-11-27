// HD-бурулька (етап 2): шип зимових стін, той самий розмір і хітбокс, що spike. Вістрям праворуч.
// Генератор — docs/art-upscale/mobs/winter.py (перегенерація затре ручні правки). key, w, h, анімації — зі старого файлу.
import base from '../sprites/icicle.js';

export default {
  ...base,
  cell: 2,
  palette: { k: 0x0b1a2a, j: 0x3d6a8f, i: 0x6fa4c8, I: 0xb4dcf0, w: 0xeaf6ff },
  frames: {
    icicle: [
      'kkkk................',
      'wwwwkkkk............',
      'IIIIIIIIkk..........',
      'IIIIwIIIIIk.........',
      'iiiiiiiikk..........',
      'iiiiiiIIIkk.........',
      'iiiIIIIIIIIkk.......',
      'jIIIIIIIIIIIIkk.....',
      'IIwwwIIIIIIIIIIkk...',
      'IIIIIwwwwwwIIIIIIkkk',
      'iiiiiiiiiiiiiiiiiiii',
      'iiiiiiiiiiiiiiiiikkk',
      'iiiiiiiiiiiiiiikk...',
      'wiiiiiiiiiiikkk.....',
      'wwwiiiiiiikk........',
      'IIIIIIikkk..........',
      'iiiiiiiikk..........',
      'iiiiiiiiiik.........',
      'iiiiiikkkk..........',
      'kkkkkk..............',
    ],
  },
};
