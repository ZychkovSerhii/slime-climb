// Обсидіанова скринька (біом 4): чорно-фіолетова, із золотим поясом і лавовими тріщинами.
// Фідбек-14 етап 3: подарунок біому (BALANCE.biomeGift). Зменшено з HD-версії (sprites_hd/giftLava.js).
import { C } from '../palette.js';
import { outline } from '../grid.js';

export default {
  key: 'giftLava',
  w: 40,
  h: 40,
  cell: 4,
  palette: { k: C.outline, o: 0x241a2e, O: 0x3e2f52, p: 0x6a5a8a, l: 0xff7a1a, y: 0xffd23f },
  frames: {
    giftLava: outline([
      '..........',
      '..........',
      '.OOOOOOOO.',
      '.OOOOOOOO.',
      '.oooyyooo.',
      '.oOOOOOOO.',
      '.oOlOOOOO.',
      '.oOOlOOOO.',
      '.oOOOOOOo.',
      '..........',
    ]),
  },
};
