// HD-постріл скіна «Єнот» (етап 6): жолудь.
// Генератор — docs/art-upscale/mobs/skins.py (перегенерація затре ручні правки). key, w, h, анімації — зі старого файлу.
import base from '../sprites/shotRaccoon.js';

export default {
  ...base,
  cell: 2,
  palette: { s: 0x3a2410, b: 0x7a5430, B: 0x5a3a1a, a: 0xc08a4a, A: 0x8a5a30, w: 0xffe2b0 },
  frames: {
    shot: [
      '....s...',
      '..bBBB..',
      '.bBbBBB.',
      '.BBBBBB.',
      '..aAAa..',
      '..wAAA..',
      '...AA...',
      '........',
    ],
  },
};
