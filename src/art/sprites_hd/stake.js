// HD-бамбуковий кілок (етап 3): шип бамбукових стін, той самий розмір і хітбокс, що spike. Вістрям праворуч.
// Генератор — docs/art-upscale/mobs/bamboo.py (перегенерація затре ручні правки). key, w, h, анімації — зі старого файлу.
import base from '../sprites/stake.js';

export default {
  ...base,
  cell: 2,
  palette: { k: 0x0b1610, j: 0x5e4520, i: 0xb08f52, I: 0xe6d29a, c: 0xf4e8c2, C: 0xc9b070 },
  frames: {
    stake: [
      'kkkkkkkkkkk.........',
      'IIIIjIIIIIIkkk......',
      'IIIIjIIIICccIIkk....',
      'iiiijIiiiCcccccikk..',
      'iiiijiiiCccccccccck.',
      'iiiijiiiCccccccccck.',
      'jjjjjjjjCccccccjkk..',
      'jjjjjjjjCccccjkk....',
      'jjjjjjjjCcjkkk......',
      'jjjjjjjcCkk.........',
      'jkkkjkkkk...........',
      'jIjIIIkkk...........',
      'IIjICcccIkkk........',
      'iijICccccccck.......',
      'iijCccccccik........',
      'jjjCcccjkkk.........',
      'jjjCcjkk............',
      'jjjCkk..............',
      'kkjk................',
      '..k.................',
    ],
  },
};
