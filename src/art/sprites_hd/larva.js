// HD-«Личинка-помічник» (етап 3): 13×10 по 2 px (26×20 по центру полотна 27×21 — 27 на 2 не ділиться).
// Генератор — docs/art-upscale/mobs/bamboo.py (перегенерація затре ручні правки). key, w, h, анімації — зі старого файлу.
import base from '../sprites/larva.js';

export default {
  ...base,
  cell: 2,
  palette: { k: 0x0b1610, l: 0xf2e6c4, L: 0xc2b07e, h: 0xfffaea, w: 0xffffff, m: 0xd65d9a },
  frames: {
    idle: [
      '.............',
      '.............',
      '..kkkkkkkkkk.',
      '.khhhhlhhhhhk',
      'khhhhhhhhhhkk',
      'khhhLhhLhhllL',
      'klllLllLllLLL',
      'klllLllLLLLkk',
      '.kLLLLLLLLk..',
      '..kkkkkkkk...',
    ],
    spit: [
      '.............',
      '.............',
      '..kkkkkkkkkk.',
      '.khhhhlhhhhhk',
      'khhhhhhhhhhkk',
      'khhhLhhLhhllL',
      'klllLllLllLLm',
      'klllLllLLLLkk',
      '.kLLLLLLLLk..',
      '..kkkkkkkk...',
    ],
  },
};
