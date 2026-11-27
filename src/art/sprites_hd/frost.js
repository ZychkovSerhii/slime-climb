// HD-frost (апскейл ×2, docs/art-upscale/PLAN.md, етап 1): сітка вдвічі детальніша, cell 2, те саме полотно.
// Стартову сітку дав docs/art-upscale/gen_hd.py (Scale2x + світло/тінь); правити можна прямо тут.
// key, w, h і анімації беруться зі старого файлу — хітбокси й кадри ті самі.
import { C } from '../palette.js';
import base from '../sprites/frost.js';

export default {
  ...base,
  cell: 2,
  palette: base.palette,
  frames: {
    frost: [
      'ww....cc....bb..',
      'ww....ccc...bb..',
      '..cc..bccc......',
      '..cc.b.bccc.....',
      '....bbb..ccc..ww',
      '....bb....cc..ww',
      'cc............cc',
      'cc............cc',
      'bb..............',
      'bb..............',
      '..cc........bbcc',
      '..ccc.......bbcc',
      'ww.c.cbb..cc....',
      'ww..ccbb..cc....',
      '....cc....ww..bb',
      '....cc....ww..bb',
    ],
  },
};
