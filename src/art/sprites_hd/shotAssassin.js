// HD-постріл скіна «Асасин» (етап 6): фіолетова чотирикутна зірочка.
// Генератор — docs/art-upscale/mobs/skins.py (перегенерація затре ручні правки). key, w, h, анімації — зі старого файлу.
import base from '../sprites/shotAssassin.js';

export default {
  ...base,
  cell: 2,
  palette: { p: 0x5a2a8a, P: 0x9a5ad0, q: 0x3a1a5a, w: 0xffffff },
  frames: {
    shot: [
      '...PP...',
      '...PP...',
      '..PPPp..',
      'PPPwpppp',
      'PPPpqppp',
      '..pppp..',
      '...pp...',
      '...pp...',
    ],
  },
};
