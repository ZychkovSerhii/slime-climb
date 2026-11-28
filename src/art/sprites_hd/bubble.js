// HD-бульбашка кипіння Казана (етап 4): пливе до гравця і лопається.
// Генератор — docs/art-upscale/mobs/lava.py (перегенерація затре ручні правки). key, w, h, анімації — зі старого файлу.
import base from '../sprites/bubble.js';

export default {
  ...base,
  cell: 2,
  palette: { k: 0x0b1610, r: 0x6e1606, R: 0xa8321a, O: 0xf06a1e, y: 0xffa82e, Y: 0xffd25a, w: 0xfff6d8 },
  frames: {
    bubble: [
      '....kkkkkk....',
      '...kyyyyyyk...',
      '..kyyyOOyyyk..',
      '.kyyOwOOOOyyk.',
      'kyyOOwRRROOyyk',
      'kyyOwRrrRROyyk',
      'kyOwRrrrrROOyk',
      'kyOYRrrrrROOyk',
      'kyyORRrrRROyyk',
      'kyyOORRRROOyyk',
      '.kyyOOOOOYyyk.',
      '..kyyyOOyyyk..',
      '...kyyyyyyk...',
      '....kkkkkk....',
    ],
  },
};
