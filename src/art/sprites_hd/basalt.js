// HD-базальтовий кілок (етап 4): шип лавових стін, той самий розмір і хітбокс, що spike. Вістрям праворуч, гребінь жевріє.
// Генератор — docs/art-upscale/mobs/lava.py (перегенерація затре ручні правки). key, w, h, анімації — зі старого файлу.
import base from '../sprites/basalt.js';

export default {
  ...base,
  cell: 2,
  palette: { k: 0x0b1610, n: 0x2a1e1a, j: 0x5a4a42, i: 0x8a7a70, I: 0xb0a296, E: 0xf06a1e, Y: 0xffd25a },
  frames: {
    basalt: [
      'Ikkk................',
      'EEEIk...............',
      'IIIEEkkk............',
      'iIIIIYEIkk..........',
      'iiijIIIEEIkk........',
      'iiiiiiiIIEEIkk......',
      'iiiijiiiiiIYEIkk....',
      'iiiiiiijiiiiiEEIk...',
      'iiiiiiiiiijiijiEEkk.',
      'iiiiiiiiiiiiiiiiYEEk',
      'jjjjjjjjjjjjjjjjjjjY',
      'jjjjjjjjjjjjjjjkkkkk',
      'jjjjjjjjjnjjkkk.....',
      'jjjjjjjjjjjjjk......',
      'jjjjjnjjjjkkk.......',
      'jjjjjjjjkk..........',
      'jjjjjjjk............',
      'jjjjjkk.............',
      'jjjkk...............',
      'jkk.................',
    ],
  },
};
