// HD-spike (етап 1c, перемальований з нуля): cell 2, те саме полотно. Генератор — docs/art-upscale/mobs/items.py;
// правити можна й тут. key, w, h, анімації — зі старого файлу.
import { C } from '../palette.js';
import base from '../sprites/spike.js';

export default {
  ...base,
  cell: 2,
  palette: { k: C.outline, J: 0x2e3a3f, j: C.metalDark, i: C.metal, I: C.metalLight, w: C.white },
  frames: {
    spike: [
      '....................',
      'kkk.................',
      'JJikk...............',
      'JJiIIkkk............',
      'JJiIIIIIkk..........',
      'JIiIIIIIIIkk........',
      'JjiwIIIIIIIIkk......',
      'JjiwwwwwwIIIIIkkk...',
      'JjiiwwwwwwwwwwIIIkk.',
      'Jjiiiiiiiiiiiiiiiwik',
      'JjjiiiiiiijjjjjjJkk.',
      'JjjjjjjjjjjjJJkkk...',
      'JjjjjjjjjJJJkk......',
      'JjjjjjJJJJkk........',
      'JIjJJJJJkk..........',
      'JJjJJkkk............',
      'JJjkk...............',
      'JJjk................',
      'kkk.................',
      '....................',
    ],
  },
};
