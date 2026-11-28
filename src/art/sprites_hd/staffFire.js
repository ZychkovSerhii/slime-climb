// HD-staffFire (етап 7, перемальований з нуля): cell 2, те саме полотно. Генератор — docs/art-upscale/mobs/weapons.py;
// правити можна й тут (перегенерація затре). key, w, h, анімації — зі старого файлу.
import { C } from '../palette.js';
import base from '../sprites/staffFire.js';

export default {
  ...base,
  cell: 2,
  palette: { k: C.outline, V: 0xb87a44, W: C.wood, D: C.woodDark, M: C.metal, m: C.metalDark, L: C.metalLight, r: C.lavaDark, o: C.lava, y: C.lavaHot, w: C.white },
  frames: {
    hold: [
      '..............k.kykok.',
      '.............kLkroyyok',
      '.............kMkyyyyoM',
      'kkkkkkkkkkkkkkMyywyook',
      'mVVVVVVVDLDVVVMyyyoork',
      'MWWWWDWWDDDWWWmoooorrk',
      'mDDDDDDDDDDDDDmkorrrkm',
      'kkkkkkkkkkkkkkmmmkkkmk',
    ],
  },
};
