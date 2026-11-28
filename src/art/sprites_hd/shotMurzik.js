// HD-постріл скіна «Мурзик» (етап 6): рудий клубочок з ниткою.
// Генератор — docs/art-upscale/mobs/skins.py (перегенерація затре ручні правки). key, w, h, анімації — зі старого файлу.
import base from '../sprites/shotMurzik.js';

export default {
  ...base,
  cell: 2,
  palette: { O: 0xc9762a, o: 0xf2a03a, Q: 0xffd090 },
  frames: {
    shot: [
      '........',
      '.QQQOo..',
      '.QOQoO..',
      '.QQOooO.',
      '.OooOOO.',
      '.oOOOO..',
      '...OO.o.',
      '.......o',
    ],
  },
};
