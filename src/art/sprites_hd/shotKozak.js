// HD-постріл скіна «Козак» (контент-18): булава з шипами.
import base from '../sprites/shotKozak.js';
import { C } from '../palette.js';

export default {
  ...base,
  cell: 2,
  palette: { s: 0xb0b8c4, S: 0x7a8494, w: C.white, h: 0x8a5a2a },
  frames: {
    shot: [
      '..s..s..',
      '.sSSSSs.',
      'sSSwSSSs',
      'sSSSSSSs',
      '.sSSSSs.',
      '..shhs..',
      '...hh...',
      '...hh...',
    ],
  },
};
