// HD: Кошик з ягодами (біом 5): плетений кошик з ручкою, червоні й сині ягоди, листок.
// Фідбек-14 етап 3 (Claude, вручну). key, w, h — зі старого файлу.
import base from '../sprites/giftGrass.js';
import { outline } from '../grid.js';

export default {
  ...base,
  cell: 2,
  frames: {
    giftGrass: outline([
      '....................',
      '....................',
      '....................',
      '.......WWWWWW.......',
      '......W......W......',
      '.....W........W.....',
      '.....W..rr.bb.W.....',
      '....W.rrRrbbbG.W....',
      '...GrrRRrbbbGGrr....',
      '..wwwwwwwwwwwwwwww..',
      '..wWwWwWwWwWwWwWwW..',
      '...wwwwwwwwwwwwwww..',
      '...WwWwWwWwWwWwWw...',
      '...wwwwwwwwwwwwwww..',
      '....WwWwWwWwWwWwW...',
      '....wwwwwwwwwwwwww..',
      '.....WWWWWWWWWWWW...',
      '....................',
      '....................',
      '....................',
    ]),
  },
};
