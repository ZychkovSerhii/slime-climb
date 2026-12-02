// HD: Обсидіанова скринька (біом 4): чорно-фіолетова, із золотим поясом і лавовими тріщинами.
// Фідбек-14 етап 3 (Claude, вручну). key, w, h — зі старого файлу.
import base from '../sprites/giftLava.js';
import { outline } from '../grid.js';

export default {
  ...base,
  cell: 2,
  frames: {
    giftLava: outline([
      '....................',
      '....................',
      '....................',
      '....................',
      '...OOOOOOOOOOOOOO...',
      '..OppppppppppppppO..',
      '..OpOOOOOOOOOOOOpO..',
      '..OOOOOOOyyOOOOOOO..',
      '..oooooooyyooooooo..',
      '..yyyyyyyllyyyyyyy..',
      '..oOOOOOOyyOOOOOOo..',
      '..oOOlOOOOOOOOlOOo..',
      '..oOOOlOOOOOOlOOOo..',
      '..oOOOOllOOOlOOOOo..',
      '..oOOOOOlOOlOOOOOo..',
      '..oOOOOOOllOOOOOOo..',
      '..oOOOOOOOOOOOOOOo..',
      '..oooooooooooooooo..',
      '....................',
      '....................',
    ]),
  },
};
