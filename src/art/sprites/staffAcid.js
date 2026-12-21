// Кислотний плювач (контент-18): кривий дерев'яний жезл з колбою зеленої кислоти, що капає; дивиться вправо.
import { C } from '../palette.js';

export default {
  key: 'staffAcid',
  w: 44,
  h: 16,
  cell: 4,
  palette: { k: C.outline, W: C.wood, D: C.woodDark, g: 0x3f8a12, G: 0x8ee020, y: 0xd8ff5a },
  frames: {
    hold: [
      '......kkGk.',
      'kkkkkkkGGyk',
      'kDWWDWWGyGk',
      'kkkkkkkkgk.',
    ],
  },
};
