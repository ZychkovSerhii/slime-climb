// HD-зимова летюча миша (патч 2026-12-25): форма HD-кажана, крижано-блакитна, зі снігом на голові й крилах.
// key, w, h і анімація fly — зі старого файлу; правити можна тут.
import { C } from '../palette.js';
import base from '../sprites/batWinter.js';

export default {
  ...base,
  cell: 2,
  palette: { k: C.outline, o: 0x4a6a92, p: 0x86aed4, q: 0x9cc2e4, Q: 0xc4e0f6, b: 0x3a5c8a, P: 0x5a86bc, W: 0x8ab4e0, r: C.eyeRed, R: 0x8a1a2a, e: 0xe8a8c4, w: C.white, S: 0xffffff, s: 0xd2ebfb },
  frames: {
    up: [
      '.S....S......S....S.',
      'SSSS..kS....Sk..SSSS',
      'SWSSSSkSSSSSSkSSSSsS',
      'kPssSSkeSSSSekSSPsPk',
      'kPPbPskQssqspkssPbPk',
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
      '......S......S......',
      '......kS....Sk......',
      '......kpSSSSpk......',
      '......keSSSSek......',
      '....SSkQssqspkSS....',
      '..SSSSkwrqqwrkSSSS..',
      '.SSSWskrRqprRkssSSS.',
      'SSssPPkppkkookPPPsSS',
      'SPPPPPbQowwoobbPPPsS',
      'kPPPPbbqqqpooPbbPPPk',
      'kPPbbbPpppoooPkbbbPk',
      'kPkbkbkkooookkkbPbPk',
      '.kbkbk..kook...kbkbk',
      '..k.k....kk.....k.k.',
    ],
  },
};
