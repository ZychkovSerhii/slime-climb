// HD-bat (апскейл ×2, docs/art-upscale/PLAN.md, етап 1): сітка вдвічі детальніша, cell 2, те саме полотно.
// Стартову сітку дав docs/art-upscale/gen_hd.py (Scale2x + світло/тінь); правити можна прямо тут.
// key, w, h і анімації беруться зі старого файлу — хітбокси й кадри ті самі.
import { C } from '../palette.js';
import base from '../sprites/bat.js';

export default {
  ...base,
  cell: 2,
  palette: { k: C.outline, o: 0x24183a, p: C.batBody, q: 0x5a447d, P: C.batWing, Q: 0x9b80d6, r: C.eyeRed, w: C.white },
  frames: {
    up: [
      '.ok....kkkkkk....ko.',
      'QPok..kkkkkkkk..kQPo',
      'QPokkkkqqqqqokkkkQPo',
      'QPPQokqppppppokQQPPo',
      'QPPPPQwrppppwrQPPPPo',
      'oPPPPPrrpppprrPPPPPo',
      'kooPPPppppppppPPPook',
      '.kkQPPppppppppPPokk.',
      '.kkooPppwwwwppPookk.',
      '...kkoppwppwppokk...',
      '...kkkoppppppokkk...',
      '.....kkqppppokk.....',
      '.....kkoppppokk.....',
      '.......kooook.......',
    ],
    down: [
      '.......kkkkkk.......',
      '.....kkkkkkkkkk.....',
      '.....kkqqqqqokk.....',
      '...kkkqppppppokkk...',
      '...kkQwrppppwrokk...',
      '.kkQQPrrpppprrPQokk.',
      '.kkQPPppppppppPPokk.',
      'kQQPPPppppppppPPPQok',
      'QPPPPPppwwwwppPPPPPo',
      'QPPPPoppwppwppoPPPPo',
      'QPPookoppppppokooPPo',
      'QPokkkkqppppokkkkQPo',
      'oPok..koppppok..koPo',
      '.ok....kooook....ko.',
    ],
  },
};
