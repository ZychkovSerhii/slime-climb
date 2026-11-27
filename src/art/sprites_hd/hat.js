// HD-hat (апскейл ×2, docs/art-upscale/PLAN.md, етап 1): сітка вдвічі детальніша, cell 2, те саме полотно.
// Стартову сітку дав docs/art-upscale/gen_hd.py (Scale2x + світло/тінь); правити можна прямо тут.
// key, w, h і анімації беруться зі старого файлу — хітбокси й кадри ті самі.
import { C } from '../palette.js';
import base from '../sprites/hat.js';

export default {
  ...base,
  cell: 2,
  palette: { ...base.palette, T: 0xfbe6a0 },
  frames: {
    hat: [
      '.......kkkkkk.......',
      '.....kkkkkkkkkk.....',
      '.....kkTssTTskk.....',
      '....kkTSsssSSskk....',
      '....kkTSSsssSskk....',
      '...kkkTSSSssSskkk...',
      '...kkRRRrrRRRRrkk...',
      '.kkkRRRRrrRRRRRrkkk.',
      'kkTTSSssSSSSssSSTskk',
      'kksssssssssssssssskk',
      '.kkkkkkkkkkkkkkkkkk.',
      '...kkkkkkkkkkkkkk...',
    ],
  },
};
