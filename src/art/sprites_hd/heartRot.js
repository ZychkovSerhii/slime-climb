// HD-тимчасове серце з гнилої плоті (етап 5): хворобливо-зелене з плямами й темним контуром (у HUD тремтить і згасає).
// Генератор — docs/art-upscale/mobs/grass.py (перегенерація затре ручні правки). key, w, h, анімації — зі старого файлу.
import base from '../sprites/heartRot.js';

export default {
  ...base,
  cell: 2,
  palette: { k: 0x1e3210, x: 0x3e6a22, X: 0x6aa83a, L: 0x9ad05a, w: 0xe8f8a0 },
  frames: {
    heartRot: [
      '..kLLkk..kkXXk..',
      '.kLLLLLkkXXXXXk.',
      'kLwwLLXXXXXXXXXk',
      'LLwkLXXXXXXXXXXX',
      'LLLXXXXXXXXxXXXX',
      'LXXXXXXXXXXXxXXx',
      'kXXXXXXXXXXXXxxk',
      'kXXXXXXXXXXXxxxk',
      '.kkXXXxXXXxxxkk.',
      '...kXXXXXxxxk...',
      '....kXXxxxxk....',
      '.....kxxxxk.....',
      '......kxxk......',
      '.......kk.......',
    ],
  },
};
