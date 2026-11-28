// HD-іскра (етап 4): летить зигзагом; убита — розпадається на дрібні sparkling.
// Генератор — docs/art-upscale/mobs/lava.py (перегенерація затре ручні правки). key, w, h, анімації — зі старого файлу.
import base from '../sprites/spark.js';

export default {
  ...base,
  cell: 2,
  palette: { k: 0x0b1610, R: 0xa8321a, O: 0xf06a1e, y: 0xffa82e, Y: 0xffd25a, w: 0xfff6d8 },
  frames: {
    fly1: [
      '.....kRk....',
      '.....kRk....',
      '....kkOk....',
      '...kRRRRk...',
      '..kROyyORk..',
      'kkkRywwyRkkk',
      'RRORywwyRORR',
      'kkkROyyORkkk',
      '...kRRRRk...',
      '....kkOk....',
      '.....kRk....',
      '.....kRk....',
    ],
    fly2: [
      '.k........k.',
      'kRk......kRk',
      '.kRkkkkkkRk.',
      '..kORRRROk..',
      '..kROyyORk..',
      '..kRywwyRk..',
      '..kRywwyRk..',
      '..kROyyORk..',
      '..kORRRROk..',
      '.kRkkkkkkRk.',
      'kRk......kRk',
      '.k........k.',
    ],
  },
};
