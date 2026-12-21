// HD-постріл скіна «Козак» (контент-18): булава — сталева голівка з ребрами, бліком і тінню, золоте кільце, дерев'яне руків'я.
// Намальовано вручну (задача 8 контент-18). key, w, h, анімації — зі звичайного спрайта.
import base from '../sprites/shotKozak.js';

export default {
  ...base,
  cell: 2,
  palette: { W: 0xffffff, w: 0xd8dee6, s: 0xa8b0bc, S: 0x6e7888, n: 0x3e4654, g: 0xffd25a, G: 0xb8862a, h: 0xa06a32, H: 0x5a3818 },
  frames: {
    shot: [
      '..wwsS..',
      '.wWwsSS.',
      'swWwsSSn',
      '.wwsSSn.',
      '..sSSn..',
      '...gG...',
      '...hH...',
      '...gG...',
    ],
  },
};
