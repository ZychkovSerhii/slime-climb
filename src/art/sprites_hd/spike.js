// HD-spike (апскейл ×2, docs/art-upscale/PLAN.md, етап 1): сітка вдвічі детальніша, cell 2, те саме полотно.
// Стартову сітку дав docs/art-upscale/gen_hd.py (Scale2x + світло/тінь); правити можна прямо тут.
// key, w, h і анімації беруться зі старого файлу — хітбокси й кадри ті самі.
import { C } from '../palette.js';
import base from '../sprites/spike.js';

export default {
  ...base,
  cell: 2,
  palette: { k: C.outline, J: 0x2e3a3f, j: C.metalDark, i: C.metal, I: C.metalLight },
  frames: {
    spike: [
      '.Jkkk...............',
      'jJkkkkk.............',
      'jjIIIkkkk...........',
      'jjIIIIIkkkk.........',
      'jjiIIIIIIkkkk.......',
      'jjiiiIIIIIIkkkk.....',
      'jjiiiiiIIIIIIkkkk...',
      'jjiiiiiiiIIIIIIkkkk.',
      'jjiiiiiiiiiIIIIIIkk.',
      'jjjiiiiiiiiiIIIIIIkk',
      'jjjjjjjjjjjjjjjjjJkk',
      'jjjjjjjjjjjjjJJJJkk.',
      'jjjjjjjjjjjJJkkkkkk.',
      'jjjjjjjjjJJkkkkkk...',
      'jjjjjjjJJkkkk.......',
      'jjjjjJJkkkk.........',
      'jjjJJkkkk...........',
      'jjJkkkk.............',
      'JjJkk...............',
      '.Jk.................',
    ],
  },
};
