// HD-постріл скіна «Бджілка» (контент-18): жовто-чорний жалкий клубочок.
import base from '../sprites/shotBee.js';

export default {
  ...base,
  cell: 2,
  palette: { y: 0xe0a81c, Y: 0xffd23a, b: 0x3a2a14 },
  frames: {
    shot: [
      '..yYYy..',
      '.yYYYYy.',
      '.bbbbbb.',
      'yYYYYYYy',
      '.bbbbbb.',
      '.yYYYYy.',
      '..yYYy..',
      '...bb...',
    ],
  },
};
