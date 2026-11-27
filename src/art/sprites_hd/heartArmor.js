// HD-серце «Кожуха»: та сама HD-форма, що й heart, помаранчево-коричневі тони (як у старому heartArmor).
import base from '../sprites/heartArmor.js';
import heart from './heart.js';

export default {
  ...base,
  cell: heart.cell,
  palette: { k: 0x0b1610, x: 0x7a4318, X: 0xd98a3a, Y: 0xf0b070, w: 0xffe0b0 },
  frames: { heartArmor: heart.frames.heart },
};
