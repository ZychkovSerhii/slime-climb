// Постріл скіна «Космонавт» (контент-18) — ракета з полум’ям.
import { C } from '../palette.js';

export default {
  key: 'shotAstronaut',
  w: 16,
  h: 16,
  cell: 4,
  palette: { r: 0xe04040, w: C.white, W: 0xcfd6e2, O: 0xf08a2a, y: 0xffd23a },
  frames: { shot: ['.rr.', 'wWWw', 'wWWw', '.Oy.'] },
};
