// HD-павучок (етап 1, перемальований): 14×11 по 2 px. Генератор — docs/art-upscale/mobs/smallSpider.py.
// key, w, h, анімація crawl — зі старого файлу.
import { C } from '../palette.js';
import base from '../sprites/smallSpider.js';

export default {
  ...base,
  cell: 2,
  palette: { k: C.outline, a: C.spiderDark, A: C.spiderGrey, c: C.spiderLight, l: 0xc8c8dc, r: C.eyeRed, R: C.spiderMark },
  frames: {
    a: [
      '..............',
      '....k.kk..k...',
      '...kckcAkkck..',
      '....kcrArck...',
      '...kkcaaAckk..',
      'kkkccccAAacckk',
      'ccckAAARaakkcc',
      'cccccAaRaccccc',
      'kkkkccaakcckkk',
      '.kkcckkk.kcckk',
      'kcckk.....kkcc',
    ],
    b: [
      '..............',
      '......kk......',
      '....kkcAk.k...',
      'k..kccrArkck..',
      'ckkkkcaaAckkkk',
      'kccccccAAacccc',
      '.kkkAAARaakkkk',
      'kkkccAaRaccckk',
      'ccckccaakcckcc',
      'kccckkkk.kkccc',
      '.kkk.......kkk',
    ],
  },
};
