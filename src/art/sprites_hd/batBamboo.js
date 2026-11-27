// HD-бамбукова миша (етап 3): форма HD-кажана (mobs/bat.py), зелена, вуха-листочки й листя на крилах. 20×14 по 2 px.
// Генератор — docs/art-upscale/mobs/bamboo.py (перегенерація затре ручні правки). key, w, h, анімації — зі старого файлу.
import base from '../sprites/batBamboo.js';

export default {
  ...base,
  cell: 2,
  palette: { k: 0x0b1610, o: 0x13280e, p: 0x24481a, q: 0x335f24, Q: 0x4f8a34, b: 0x1a3412, P: 0x3f7a28, W: 0x6fae4a, l: 0x9ad86a, L: 0x7cc25a, e: 0x4f8a34, r: 0xe23b3b, R: 0x8a1a2a, w: 0xffffff },
  frames: {
    up: [
      'klk...k......k...klk',
      'kllk..kk....kk..kllk',
      'kWbWkkklkkkklkkkWWbk',
      'kPPbPPkeQQQqekPPPbPk',
      'kPPbLPkQQQqqpkPLPbPk',
      'kPPPbLkwrqqwrkLPbPPk',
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
      '......klkkkklk......',
      '......keQQQqek......',
      '....kkkQQQqqpkkk....',
      '..kkWWkwrqqwrkWWkk..',
      '.kWWWWkrRqprRkWWWWk.',
      'kPPPPPkppkkookPPPPPk',
      'kPPPPPbQowwoobbPPPPk',
      'kPPPLbbqqqpooPbLPPPk',
      'kPPbbLPpppoooPLbbbPk',
      'kPkbkbkkooookkkbPbPk',
      'klbkbk..kook...kbklk',
      'kllkk....kk.....kllk',
    ],
  },
};
