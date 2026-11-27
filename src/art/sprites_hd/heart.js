// HD-heart (апскейл ×2, docs/art-upscale/PLAN.md, етап 1): сітка вдвічі детальніша, cell 2, те саме полотно.
// Стартову сітку дав docs/art-upscale/gen_hd.py (Scale2x + світло/тінь); правити можна прямо тут.
// key, w, h і анімації беруться зі старого файлу — хітбокси й кадри ті самі.
import { C } from '../palette.js';
import base from '../sprites/heart.js';

export default {
  ...base,
  cell: 2,
  palette: { k: C.outline, x: C.heartDark, X: C.heart, Y: 0xff8095, w: C.white },
  frames: {
    heart: [
      '.kYYYxkkkkYYYxk.',
      'kYXXXXxkkYXXXXxk',
      'YXwYXXXYYXXXXXXx',
      'YXYXXXXXXXXXXXXx',
      'YXXXXXXXXXXXXXXx',
      'xXXXXXXXXXXXXxxx',
      'kxxXXXXXXXXXXxxk',
      '.kkYXXXXXXXxxkk.',
      '.kkxxXXXXXXxxkk.',
      '...kkYXXXxxkk...',
      '...kkxxXXxxkk...',
      '.....kkxxkk.....',
      '.....kkkkkk.....',
      '.......kk.......',
    ],
  },
};
