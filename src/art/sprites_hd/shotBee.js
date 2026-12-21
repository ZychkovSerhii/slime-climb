// HD-постріл скіна «Бджілка» (контент-18): смугаста кулька з тінню, крихітні крильця й жальце.
// Намальовано вручну (задача 8 контент-18). key, w, h, анімації — зі звичайного спрайта.
import base from '../sprites/shotBee.js';

export default {
  ...base,
  cell: 2,
  palette: { W: 0xffffff, w: 0xbfe4ff, Q: 0xfff0a0, Y: 0xffd23a, y: 0xe0a81c, o: 0xa86a10, b: 0x4a3418, d: 0x24180a, s: 0xd86a1a },
  frames: {
    shot: [
      '.Ww..wW.',
      '.wwQYww.',
      '.yQYYYy.',
      '.bbbbbd.',
      '.YYYYyo.',
      '.bbbbdd.',
      '..yyoo..',
      '...ss...',
    ],
  },
};
