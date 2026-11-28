// HD-гнила плоть (етап 5): зеленкуватий шматок з кісткою; падає з малого мерця, лежить на стіні.
// Генератор — docs/art-upscale/mobs/grass.py (перегенерація затре ручні правки). key, w, h, анімації — зі старого файлу.
import base from '../sprites/flesh.js';

export default {
  ...base,
  cell: 2,
  palette: { k: 0x0b1610, f: 0x4e5e1e, F: 0x7a8a34, G: 0xa8b84a, p: 0x8a3a4a, b: 0xf2eada, B: 0xb8ac90 },
  frames: {
    flesh: [
      '............kk',
      '...........kbb',
      '....kkkkk..kbB',
      '..kkGGGGFkkbkB',
      '.kGGGGGGFFFBBk',
      'kGGGGpGFfbBfk.',
      'kGGGfGFFFBffk.',
      'kFGFFFFFFpffk.',
      'kFFfFFFfffffk.',
      '.kFFFffffffk..',
      '..kkfffffkk...',
      '..kfkkkkFk....',
    ],
  },
};
