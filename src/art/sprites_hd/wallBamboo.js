// HD-бамбукова стіна (етап 3, перемальована): 30×32 по 2 px — три стебла з колінцями, листя на внутрішньому краї.
// Як wall.js: внутрішній край праворуч, права стіна віддзеркалюється; тайлиться по вертикалі.
// Генератор — docs/art-upscale/mobs/bamboo.py (перегенерація затре ручні правки). key, w, h, анімації — зі старого файлу.
import base from '../sprites/wallBamboo.js';

export default {
  ...base,
  cell: 2,
  palette: { s: 0x13280e, d: 0x24481a, b: 0x3f7a28, L: 0x5c9a3a, H: 0x8cc45e, n: 0x1a3412, N: 0x6fae4a, l: 0x8fd065, m: 0x4f9636 },
  frames: {
    tile: [
      'sLHbLbddsLHbbbddsLHbbbddsdddss',
      'sLHbbbddsLHbbbddsLHbLbddsdddss',
      'sLHbbbddsLHbbbddsLHbbbddsdddss',
      'sLHbbbddsLHbbbddsLHbbbddnlddds',
      'sLHbbbddsLHbbbddsLHbbbddllllss',
      'sLHbbbddsLHbbbddsLHbbbddsddlll',
      'snnnnnnnsLHbLbddsLHbbbddsdddsl',
      'sNNNNNbbsLHbbbddsLHbbbddsdddds',
      'sLHbbbddsLHbbbddsLHbbbddsdddss',
      'sLHbbbddsLHbbbddsLHbbbddsdddss',
      'sLHbbbddsLHbbbddsLHbbbddsdddss',
      'sLHbLbddsLHbbbddsLHbbbddsdddds',
      'sLHbbbddsLHbbbddsLHbLbddndddss',
      'sLHbbbddsLHbbbddsLHbbbddllldss',
      'sLHbbbddsLHbbbddsnnnnnnnsdmlss',
      'sLHbbbddsLHbbbddsNNNNNbbsdddml',
      'sLHbbbddsLHbbbddsLHbbbddsdddsm',
      'sLHbbbddsLHbLbddsLHbbbddsdddss',
      'sLHbbbddsLHbbbddsLHbbbddsdddss',
      'sLHbbbddsLHbbbddsLHbbbddnlddds',
      'sLHbbbddsLHbbbddsLHbbbddllllss',
      'sLHbbbddsLHbbbddsLHbbbddsddlll',
      'sLHbLbddsnnnnnnnsLHbbbddsdddsl',
      'sLHbbbddsNNNNNbbsLHbLbddsdddds',
      'sLHbbbddsLHbbbddsLHbbbddsdddss',
      'sLHbbbddsLHbbbddsLHbbbddsdddss',
      'sLHbbbddsLHbbbddsLHbbbddsdddss',
      'sLHbbbddsLHbbbddsLHbbbddndddds',
      'sLHbbbddsLHbLbddsLHbbbddllldss',
      'sLHbbbddsLHbbbddsLHbbbddsdmlss',
      'sLHbbbddsLHbbbddsLHbbbddsdddml',
      'sLHbbbddsLHbbbddsLHbbbddsddddm',
    ],
  },
};
