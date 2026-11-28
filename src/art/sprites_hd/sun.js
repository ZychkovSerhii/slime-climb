// HD-сонце над пагорбами (етап 5, день): кругле, жарке до середини.
// Генератор — docs/art-upscale/mobs/grass.py (перегенерація затре ручні правки). key, w, h, анімації — зі старого файлу.
import base from '../sprites/sun.js';

export default {
  ...base,
  cell: 2,
  palette: { o: 0xf2b030, S: 0xffd84a, s: 0xffec8a, w: 0xfffad8 },
  frames: {
    sun: [
      '........................',
      '........oooooooo........',
      '......ooSSSSSSSSoo......',
      '....ooSSSSSSSSSSSSoo....',
      '...ooSSSSSSsSSSSSSSoo...',
      '...oSSSSsssssssSSSSSo...',
      '..oSSSSssssssssssSSSSo..',
      '..oSSSssssssssssssSSSo..',
      '.oSSSsssssswwwssssSSSSo.',
      '.oSSSsssswwwwwwssssSSSo.',
      '.oSSSsssswwwwwwwsssSSSo.',
      '.oSSsssswwwwwwwwsssSSSo.',
      '.oSSSssswwwwwwwwssssSSo.',
      '.oSSSssswwwwwwwssssSSSo.',
      '.oSSSsssswwwwwwssssSSSo.',
      '.oSSSSsssswwwssssssSSSo.',
      '..oSSSssssssssssssSSSo..',
      '..oSSSSssssssssssSSSSo..',
      '...oSSSSSsssssssSSSSo...',
      '...ooSSSSSSSsSSSSSSoo...',
      '....ooSSSSSSSSSSSSoo....',
      '......ooSSSSSSSSoo......',
      '........oooooooo........',
      '........................',
    ],
  },
};
