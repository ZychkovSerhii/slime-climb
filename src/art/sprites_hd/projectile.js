// HD-projectile (апскейл ×2, docs/art-upscale/PLAN.md, етап 1): сітка вдвічі детальніша, cell 2, те саме полотно.
// Стартову сітку дав docs/art-upscale/gen_hd.py (Scale2x + світло/тінь); правити можна прямо тут.
// key, w, h і анімації беруться зі старого файлу — хітбокси й кадри ті самі.
import { C } from '../palette.js';
import base from '../sprites/projectile.js';

export default {
  ...base,
  cell: 2,
  palette: { g: C.slimeDark, G: C.slime, L: C.slimeLight, w: C.white },
  frames: {
    shot: [
      '...LG...',
      '.LLLLG..',
      '.LwwLLg.',
      'LLwwLGGg',
      'GLLLLGGg',
      '.GLGGGg.',
      '..gGGgg.',
      '...gg...',
    ],
  },
};
