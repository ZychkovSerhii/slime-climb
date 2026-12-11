// HD-постріл скіна «Космонавт» (контент-18): ракета з полум’ям.
import base from '../sprites/shotAstronaut.js';
import { C } from '../palette.js';

export default {
  ...base,
  cell: 2,
  palette: { r: 0xe04040, w: C.white, W: 0xcfd6e2, G: 0x2b4a7a, O: 0xf08a2a, y: 0xffd23a },
  frames: {
    shot: [
      '...rr...',
      '..rrrr..',
      '..wWWw..',
      '..wGGw..',
      '..wWWw..',
      '.rwWWwr.',
      '..OyyO..',
      '...yy...',
    ],
  },
};
