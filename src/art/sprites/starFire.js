// Вогняний сюрикен (зброя «Сюрикен» з 8-ї прокачки): форма starShuriken у кольорах вогню.
import { STAR_ROWS } from './starShuriken.js';

export default {
  key: 'starFire',
  w: 24,
  h: 24,
  cell: 2,
  palette: { k: 0x7a1408, L: 0xffd25a, V: 0xff7a1e, D: 0xd0341a, w: 0xffffff },
  frames: { starFire: STAR_ROWS },
};
