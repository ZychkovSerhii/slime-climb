// HD-місяць (етап 5, ніч): серп з кратерами.
// Генератор — docs/art-upscale/mobs/grass.py (перегенерація затре ручні правки). key, w, h, анімації — зі старого файлу.
import base from '../sprites/moon.js';

export default {
  ...base,
  cell: 2,
  palette: { m: 0xa0acc2, M: 0xe2e8f2, c: 0x8a96ae, w: 0xffffff },
  frames: {
    moon: [
      '........................',
      '........mmmmm...........',
      '......mmmmmm............',
      '....mmmmMMm.............',
      '...mmmMMMmm.............',
      '...mmMMMMm..............',
      '..mmMwMMmm..............',
      '..mmwMMMmm..............',
      '.mmMMmmMmm..............',
      '.mmwMccMmm..............',
      '.mmMMMMMmm..............',
      '.mmMMMMMMm..............',
      '.mmMMMMMMm..............',
      '.mmMmMMMMmm.............',
      '.mmMMMMmmMmm............',
      '.mmMMMMmmcMmm...........',
      '..mmMMMmccMMmm..........',
      '..mmMMMccMMMMmmmm...mm..',
      '...mmMMMMMMMMMMmmmmmm...',
      '...mmmMMMMMmcMMMMMmmm...',
      '....mmmmMMMccMMMmmmm....',
      '......mmmmmmmmmmmm......',
      '........mmmmmmmm........',
      '........................',
    ],
  },
};
