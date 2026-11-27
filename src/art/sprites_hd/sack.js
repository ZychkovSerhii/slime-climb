// HD-«Мішок Шкодька» (етап 2): латаний мішок за спиною слизака, 12×12 по 2 px (було cell 3); shake — смикнувся.
// Генератор — docs/art-upscale/mobs/winter.py (перегенерація затре ручні правки). key, w, h, анімації — зі старого файлу.
import base from '../sprites/sack.js';

export default {
  ...base,
  cell: 2,
  palette: { k: 0x0b1610, n: 0x9a6a3a, N: 0x63401f, l: 0xc49058, p: 0xd2333a, y: 0xf2c440, Y: 0xfff1a8 },
  frames: {
    sack: [
      '....k...k...',
      '...kykkkyk..',
      '....knnkk...',
      '...kknnkk...',
      '..klyyyyyk..',
      '.klllllnnnk.',
      'kllllllnnnNk',
      'kllppnnnnNNk',
      'knnppnnnNNNk',
      '.knnnnnNNNk.',
      '..kNNNNNNk..',
      '...kkkkkk...',
    ],
    shake: [
      '.....k...k.k',
      '....kyk.kykY',
      '.....knk.kyk',
      '....knnnkkk.',
      '...klyyyynk.',
      '..klllllnnNk',
      '.klllllnnnNk',
      '.klpplnnnnNk',
      '.knppnnnnNNk',
      '.knnnnnNNNNk',
      '..kNNNNNNNk.',
      '...kkkkkkk..',
    ],
  },
};
