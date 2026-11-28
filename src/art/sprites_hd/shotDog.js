// HD-постріл скіна «Пес-патріот» (етап 6): кісточка.
// Генератор — docs/art-upscale/mobs/skins.py (перегенерація затре ручні правки). key, w, h, анімації — зі старого файлу.
import base from '../sprites/shotDog.js';

export default {
  ...base,
  cell: 2,
  palette: { w: 0xffffff, g: 0xc8c8d0 },
  frames: {
    shot: [
      '........',
      '.w....w.',
      'www..wwg',
      '.wwwwwg.',
      '.wwwwgg.',
      'wwg..ggg',
      '.g....g.',
      '........',
    ],
  },
};
