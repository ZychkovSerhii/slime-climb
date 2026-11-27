// HD-webShot (апскейл ×2, docs/art-upscale/PLAN.md, етап 1): сітка вдвічі детальніша, cell 2, те саме полотно.
// Стартову сітку дав docs/art-upscale/gen_hd.py (Scale2x + світло/тінь); правити можна прямо тут.
// key, w, h і анімації беруться зі старого файлу — хітбокси й кадри ті самі.
import { C } from '../palette.js';
import base from '../sprites/webShot.js';

export default {
  ...base,
  cell: 2,
  palette: base.palette,
  frames: {
    shot: [
      '...ww...',
      '.wwwwww.',
      '.wggwww.',
      'wwgggwww',
      'wwwgggww',
      '.wwwggw.',
      '.wwwwww.',
      '...ww...',
    ],
  },
};
