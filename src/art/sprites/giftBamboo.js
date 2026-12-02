// Бамбуковий вузлик (біом 3): пакунок у бамбуковому листі, перев'язаний шпагатом, з паростком.
// Фідбек-14 етап 3: подарунок біому (BALANCE.biomeGift). Зменшено з HD-версії (sprites_hd/giftBamboo.js).
import { C } from '../palette.js';
import { outline } from '../grid.js';

export default {
  key: 'giftBamboo',
  w: 40,
  h: 40,
  cell: 4,
  palette: { k: C.outline, g: 0x1f6b2a, G: 0x3fa64a, L: 0x8fd16a, t: 0xd9b26a, T: 0x9a7434 },
  frames: {
    giftBamboo: outline([
      '..........',
      '....GG....',
      '...tGT....',
      '..GGtGGg..',
      '.GGGGGGGg.',
      'GLGGGGGGg.',
      'GGGGGGGGg.',
      '.GGGGGGgg.',
      '..gGtGgg..',
      '...ggg....',
    ]),
  },
};
