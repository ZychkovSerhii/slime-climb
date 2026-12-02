// Кошик з ягодами (біом 5): плетений кошик з ручкою, червоні й сині ягоди, листок.
// Фідбек-14 етап 3: подарунок біому (BALANCE.biomeGift). Зменшено з HD-версії (sprites_hd/giftGrass.js).
import { C } from '../palette.js';
import { outline } from '../grid.js';

export default {
  key: 'giftGrass',
  w: 40,
  h: 40,
  cell: 4,
  palette: { k: C.outline, w: 0x9a6232, W: 0x5a3517, r: 0xd2343a, R: 0x8e1c24, b: 0x4a5fd0, G: 0x3fa64a },
  frames: {
    giftGrass: outline([
      '..........',
      '....WW....',
      '..........',
      '..WrrbbW..',
      '.wrRwbGrw.',
      '.wwwwwwww.',
      '.Wwwwwwww.',
      '..wwwwwww.',
      '...WWWWW..',
      '..........',
    ]),
  },
};
