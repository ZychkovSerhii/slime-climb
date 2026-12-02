// Скляночка душі (біом 6): скляна колба з корком, усередині світиться блакитно-фіолетова душа.
// Фідбек-14 етап 3: подарунок біому (BALANCE.biomeGift). Зменшено з HD-версії (sprites_hd/giftHell.js).
import { C } from '../palette.js';
import { outline } from '../grid.js';

export default {
  key: 'giftHell',
  w: 40,
  h: 40,
  cell: 4,
  palette: { k: C.outline, c: 0x9a6232, C: 0x5a3517, g: 0xb4dcf0, s: 0x7af0ff, S: 0x3fb0e0, v: 0xd08aff, w: 0xffffff },
  frames: {
    giftHell: outline([
      '..........',
      '....cc....',
      '....Cc....',
      '....gg....',
      '...gSSg...',
      '..gSwwSg..',
      '..gSvvSs..',
      '..gsSSsg..',
      '...gggg...',
      '..........',
    ]),
  },
};
