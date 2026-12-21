// HD-постріл скіна «Санта» (патч 2026-12-21, етап Г): подаруночок у червоній обгортці з золотою стрічкою.
import base from '../sprites/shotSanta.js';

export default {
  ...base,
  cell: 2,
  palette: { k: 0x0b1610, R: 0xe0302a, r: 0xa8141c, Q: 0xff6a5a, Y: 0xffd23a, y: 0xc89a10 },
  frames: {
    shot: [
      '.YY..YY.',
      '..YYYY..',
      'kkkYYkkk',
      'kQRYYRRk',
      'kRRYYRRk',
      'kYYYYYYk',
      'kRrYyrrk',
      'kkkkkkkk',
    ],
  },
};
