// HD-hat (етап 1c, перемальований з нуля): cell 2, те саме полотно. Генератор — docs/art-upscale/mobs/items.py;
// правити можна й тут. key, w, h, анімації — зі старого файлу.
import { C } from '../palette.js';
import base from '../sprites/hat.js';

export default {
  ...base,
  cell: 2,
  palette: { ...base.palette, T: 0xfbe6a0 },
  frames: {
    hat: [
      '.......kkkkkk.......',
      '......kTTSSsSk......',
      '.....kTTTSsSSsk.....',
      '...kkkSSSsSSSskkk...',
      '.kkTTRRRRRRRrrrSSkk.',
      'kSSTSSSSSSSSSSSssssk',
      '.kkksssssssssssskkk.',
      '....kkkkkkkkkkkk....',
      '....................',
      '....................',
      '....................',
      '....................',
    ],
  },
};
