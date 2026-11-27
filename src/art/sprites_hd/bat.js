// HD-кажан (етап 1, перемальований): 20×14 по 2 px. Генератор — docs/art-upscale/mobs/bat.py; правити можна й тут.
// key, w, h і анімація fly — зі старого файлу.
import { C } from '../palette.js';
import base from '../sprites/bat.js';

export default {
  ...base,
  cell: 2,
  palette: { k: C.outline, o: 0x24183a, p: C.batBody, q: 0x5a447d, Q: 0x7d65a8, b: 0x4a3478, P: C.batWing, W: 0x9b80d6, r: C.eyeRed, R: 0x8a1a2a, e: 0x7a3a6e, w: C.white },
  frames: {
    up: [
      '.k....k......k....k.',
      'kWkk..kk....kk..kkWk',
      'kWbWkkkpkkkkpkkkWWbk',
      'kPPbPPkeQQQqekPPPbPk',
      'kPPbPPkQQQqqpkPPPbPk',
      'kPPPbPkwrqqwrkPPbPPk',
      'kPPPPbkrRqprRkbbPPPk',
      '.kkPPkkppkkookbPPkk.',
      '...kbbkQowwookkbbk..',
      '....kkkqqqpook.kk...',
      '......kpppoook......',
      '.......kooook.......',
      '........kook........',
      '.........kk.........',
    ],
    down: [
      '......k......k......',
      '......kk....kk......',
      '......kpkkkkpk......',
      '......keQQQqek......',
      '....kkkQQQqqpkkk....',
      '..kkWWkwrqqwrkWWkk..',
      '.kWWWWkrRqprRkWWWWk.',
      'kPPPPPkppkkookPPPPPk',
      'kPPPPPbQowwoobbPPPPk',
      'kPPPPbbqqqpooPbbPPPk',
      'kPPbbbPpppoooPkbbbPk',
      'kPkbkbkkooookkkbPbPk',
      '.kbkbk..kook...kbkbk',
      '..k.k....kk.....k.k.',
    ],
  },
};
