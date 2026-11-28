// HD-калюжа лави (етап 4): після виливання Казана стіна ще зайнята (коло 2+). Притулена до лівої стіни.
// Генератор — docs/art-upscale/mobs/lava.py (перегенерація затре ручні правки). key, w, h, анімації — зі старого файлу.
import base from '../sprites/puddle.js';

export default {
  ...base,
  cell: 2,
  palette: { k: 0x0b1610, r: 0x6e1606, R: 0xa8321a, O: 0xf06a1e, y: 0xffa82e, Y: 0xffd25a, w: 0xfff6d8 },
  frames: {
    puddle: [
      'OyyORkk.....',
      'OyyyYORk....',
      'OOyyOYORk...',
      'OOyyyYORk...',
      'OryyyYORk...',
      'OOyyOOORk...',
      'OOyywORRk...',
      'OyyYOORk....',
      'OyYyOORk....',
      'OyYyORRk....',
      'OyyyORRk....',
      'OyYyORRk....',
      'OryYORRk....',
      'OyyyYORk....',
      'OyywYORk....',
      'OOyyOORRk...',
      'OOyyOYORk...',
      'OOyyyYORk...',
      'OryyYOORk...',
      'OOyYOOORk...',
      'OOyywORRk...',
      'OyYyOORk....',
      'OyYOORk.....',
      'OyORkk......',
    ],
  },
};
