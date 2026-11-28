// HD-«Черпачок» (етап 4): трофей Казана, хлюпає магмою.
// Генератор — docs/art-upscale/mobs/lava.py (перегенерація затре ручні правки). key, w, h, анімації — зі старого файлу.
import base from '../sprites/ladle.js';

export default {
  ...base,
  cell: 2,
  palette: { k: 0x0b1610, f: 0x16171b, i: 0x24262c, I: 0x3a3d46, h: 0x5a5f6c, H: 0x8a90a0, Z: 0xc4c9d4, O: 0xf06a1e, Y: 0xffd25a },
  frames: {
    ladle: [
      '.........khh',
      '.........khH',
      '........khHh',
      '.......khHhk',
      '.......khHk.',
      '..kkkkkhHhk.',
      '.khOOIihHk..',
      'kOOYYOOfhk..',
      'IhOOOOffk...',
      'kIIiifffk...',
      'kffffffk....',
      '.kkkkkk.....',
    ],
  },
};
