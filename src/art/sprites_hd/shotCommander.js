// HD-постріл скіна «Жінка Главнокомандувач» (етап 6): золотий патрон.
// Генератор — docs/art-upscale/mobs/skins.py (перегенерація затре ручні правки). key, w, h, анімації — зі старого файлу.
import base from '../sprites/shotCommander.js';

export default {
  ...base,
  cell: 2,
  palette: { w: 0xfff3b0, y: 0xffd84a, Y: 0xc9a020, c: 0xa07818, C: 0x7a5a10 },
  frames: {
    shot: [
      '...wy...',
      '..wyyY..',
      '..yyyY..',
      '..cccC..',
      '..yyyY..',
      '..yyYY..',
      '.YYYYYC.',
      '........',
    ],
  },
};
