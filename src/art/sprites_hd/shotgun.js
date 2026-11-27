// HD-shotgun (апскейл ×2, docs/art-upscale/PLAN.md, етап 1): сітка вдвічі детальніша, cell 2, те саме полотно.
// Стартову сітку дав docs/art-upscale/gen_hd.py (Scale2x + світло/тінь); правити можна прямо тут.
// key, w, h і анімації беруться зі старого файлу — хітбокси й кадри ті самі.
import { C } from '../palette.js';
import base from '../sprites/shotgun.js';

export default {
  ...base,
  cell: 2,
  palette: { ...base.palette, m: C.metalDark, V: 0xb87a44 },
  frames: {
    hold: [
      '.kkkkkkkkkkkkkk.....',
      'kkkkkkkkkkkkkkkk....',
      'kkkDVVVVLLLLLLLLLLk.',
      'kkDDDWWWmmmmmmmmLkkk',
      'kkDDDWWDkkkkkkkkkkkk',
      'kkDDDDDkkkkkkkkkkkk.',
      'kkDDDDkkk...........',
      '.kDDDDk.............',
    ],
  },
};
