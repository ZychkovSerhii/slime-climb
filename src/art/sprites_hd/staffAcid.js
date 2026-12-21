// HD-staffAcid (контент-18): cell 2, те саме полотно, домальовано вручну. key, w, h — зі старого файлу.
import { C } from '../palette.js';
import base from '../sprites/staffAcid.js';

export default {
  ...base,
  cell: 2,
  palette: { k: C.outline, V: 0xb87a44, W: C.wood, D: C.woodDark, M: C.metal, m: C.metalDark, L: C.metalLight, g: 0x3f8a12, G: 0x8ee020, y: 0xd8ff5a, w: C.white },
  frames: {
    hold: [
      '.............kkkk...k.',
      '.............kGyGkkkGk',
      'kkkkkkkkkkkMMkGywGGyGk',
      'mVVVVVVVDLDVmkGGyGGGgk',
      'MWWWWDWWDDDWMkgGGGggkk',
      'mDDDDDDDDDDDmkkgGGgkk.',
      'kkkkkkkkkkkkkm.kkgk...',
      '..............m..kGk..',
    ],
  },
};
