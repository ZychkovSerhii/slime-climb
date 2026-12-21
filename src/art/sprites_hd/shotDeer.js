// HD-постріл скіна «Олень» (патч 2026-12-21, етап Г): золотий дзвіночок.
import base from '../sprites/shotDeer.js';

export default {
  ...base,
  cell: 2,
  palette: { k: 0x0b1610, Y: 0xffd23a, y: 0xc89a10, W: 0xfff4c0, r: 0xd02020 },
  frames: {
    shot: [
      '...kk...',
      '..kyyk..',
      '..kYWk..',
      '.kYWYyk.',
      '.kYYYyk.',
      'kYYYYyyk',
      'kkkkkkkk',
      '...rr...',
    ],
  },
};
