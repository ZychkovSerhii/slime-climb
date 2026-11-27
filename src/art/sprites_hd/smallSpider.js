// HD-smallSpider (апскейл ×2, docs/art-upscale/PLAN.md, етап 1): сітка вдвічі детальніша, cell 2, те саме полотно.
// Стартову сітку дав docs/art-upscale/gen_hd.py (Scale2x + світло/тінь); правити можна прямо тут.
// key, w, h і анімації беруться зі старого файлу — хітбокси й кадри ті самі.
import { C } from '../palette.js';
import base from '../sprites/smallSpider.js';

export default {
  ...base,
  cell: 2,
  palette: base.palette,
  frames: {
    a: [
      'cc..........cc',
      'ccc........ccc',
      '...ccchhccc...',
      '..cAAAhhAAAc..',
      'ccAArrAArrAAcc',
      'ccAArrAArrAAcc',
      '..cAAAAAAAAc..',
      '...cAAAAAAc...',
      'ccc........ccc',
      'cc..........cc',
    ],
    b: [
      '..cc......cc..',
      '.ccc......ccc.',
      'cccccchhcccccc',
      'cccAAAhhAAAccc',
      '..cArrAArrAA..',
      '..cArrAArrAA..',
      'cccAAAAAAAAccc',
      'ccccAAAAAAcccc',
      '.ccc......ccc.',
      '..cc......cc..',
    ],
  },
};
