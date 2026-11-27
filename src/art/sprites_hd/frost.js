// HD-frost (етап 1c, перемальований з нуля): cell 2, те саме полотно. Генератор — docs/art-upscale/mobs/items.py;
// правити можна й тут. key, w, h, анімації — зі старого файлу.
import { C } from '../palette.js';
import base from '../sprites/frost.js';

export default {
  ...base,
  cell: 2,
  palette: base.palette,
  frames: {
    frost: [
      'wwcbb......bbcw.',
      'wcbb........bbc.',
      'cbb..........bb.',
      'bb......b...w.b.',
      'b.......c.......',
      '.......cwc......',
      '..w.....c.......',
      '....b...b....w..',
      '....c...........',
      '...cwc....b.....',
      '....c.....c.....',
      'b...b....cwc....',
      'bb........c...b.',
      'cbb....w..b..bb.',
      'wcbb........bbc.',
      '................',
    ],
  },
};
