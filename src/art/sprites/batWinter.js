// Зимова летюча миша (патч 2026-12-25): форма й кадри 'bat', крижано-блакитна, зі снігом зверху. У грі — HD-версія.
import { C } from '../palette.js';
import bat from './bat.js';

export default {
  ...bat,
  key: 'batWinter',
  palette: { ...bat.palette, p: 0x86aed4, P: 0x5a86bc, r: C.eyeRed, S: 0xffffff },
  frames: {
    up: [
      'Sk.kkkk.kS',
      'PSkSSSSkSP',
      'PPSrpprSPP',
      'kPPppppPPk',
      '.kPpwwpPk.',
      '..kppppk..',
      '...kppk...',
    ],
    down: [
      '...kkkk...',
      '..kSSSSk..',
      '.kSrpprSk.',
      'kSPppppPSk',
      'SPPpwwpPPS',
      'PPkppppkPP',
      'Pk.kppk.kP',
    ],
  },
};
