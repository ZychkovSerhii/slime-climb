// HD-shotgun (етап 1c, перемальований з нуля): cell 2, те саме полотно. Генератор — docs/art-upscale/mobs/items.py;
// правити можна й тут. key, w, h, анімації — зі старого файлу.
import { C } from '../palette.js';
import base from '../sprites/shotgun.js';

export default {
  ...base,
  cell: 2,
  palette: { k: C.outline, L: C.metalLight, M: C.metal, m: C.metalDark, V: 0xb87a44, W: C.wood, D: C.woodDark },
  frames: {
    hold: [
      '......kkkkkkkkkkkkkk',
      'kkkkkkLLLLLLLLLLLLLM',
      'VVVVVVMMkMMMMMMMMMMk',
      'DWWDWWMMMmmmmmmmmmmk',
      'DWDWDWmmmkWWWWWMMMMM',
      'DDWkkkkmkkDDDDDkkkkk',
      'DDDk...kmkkkkkk.....',
      'kDk...kmmk..........',
    ],
  },
};
