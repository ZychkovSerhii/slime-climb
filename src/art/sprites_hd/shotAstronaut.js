// HD-постріл скіна «Космонавт» (контент-18): ракетка — червоний ніс і стабілізатори, білий корпус з ілюмінатором, полум'я з дюзи.
// Намальовано вручну (задача 8 контент-18). key, w, h, анімації — зі звичайного спрайта.
import base from '../sprites/shotAstronaut.js';

export default {
  ...base,
  cell: 2,
  palette: { R: 0xff7a6a, r: 0xe04040, q: 0x98202a, L: 0xffffff, W: 0xdfe4ec, w: 0x9aa4b4, c: 0x2b4a7a, h: 0x8ec8ff, O: 0xf08a2a, y: 0xffd23a },
  frames: {
    shot: [
      '...Rr...',
      '..Rrrq..',
      '..LWWw..',
      '..Lhcw..',
      '..LWWw..',
      '.rLWWwq.',
      '.rqyOqq.',
      '...Oy...',
    ],
  },
};
