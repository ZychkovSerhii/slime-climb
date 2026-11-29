// HD-Вулканічний ведмідь (фідбек-13): HD-білий ведмідь (bear.js), перефарбований у лаву з камінням (кадри ті самі).
import hd from './bear.js';
import base, { LAVA_BEAR_PALETTE, stoneFrames } from '../sprites/lavaBear.js';

export default {
  ...hd,
  key: base.key,
  palette: { ...hd.palette, ...LAVA_BEAR_PALETTE, k: hd.palette.k },
  frames: stoneFrames(hd.frames, ['w', 'W'], 9),
};
