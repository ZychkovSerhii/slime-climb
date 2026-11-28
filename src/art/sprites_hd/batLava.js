// HD-надрова миша (етап 4): форма HD-кажана (mobs/bat.py), розпечена, очі й тріщини жевріють, кінчики крил горять. 20×14 по 2 px.
// Генератор — docs/art-upscale/mobs/lava.py (перегенерація затре ручні правки). key, w, h, анімації — зі старого файлу.
import base from '../sprites/batLava.js';

export default {
  ...base,
  cell: 2,
  palette: { k: 0x0b1610, o: 0x7a220e, p: 0xa8341a, q: 0xd2541f, Q: 0xf07a2a, b: 0x6e1a0a, P: 0xc8481e, W: 0xf07a2a, E: 0xf06a1e, y: 0xffa82e, Y: 0xffd25a, w: 0xffffff },
  frames: {
    up: [
      '.k....k......k....k.',
      'kYkk..kk....kk..kkYk',
      'kYbWkkkqkkkkqkkkWWYk',
      'kPPbPPkEQQQqEkPPPbPk',
      'kPPbPPkQQQQqpkPPPbPk',
      'kPPPbPkYyQqyYkPPbPPk',
      'kPPPPbkyEqqEykbbPPPk',
      '.kkPPkkqqwwppkbPPkk.',
      '..kYbbkQpppppkkbYk..',
      '...kkkkQQqqppk.kk...',
      '......kqqqEppk......',
      '.......kppppk.......',
      '........kppk........',
      '.........kk.........',
    ],
    down: [
      '......k......k......',
      '......kk....kk......',
      '......kqkkkkqk......',
      '......kEQQQqEk......',
      '....kkkQQQQqpkkk....',
      '..kkWWkYyQqyYkWWkk..',
      '.kWWWWkyEqqEykWWWWk.',
      'kPPPPPkqqwwppkPPPPPk',
      'kPPPPPbQpppppbbPPPPk',
      'kPPPPbbQQqqppPbbPPPk',
      'kPPbbbPqqqEppPkbbbPk',
      'kYkbkbkkppppkkkbPbYk',
      'kYbkYk..kppk..kYbkYk',
      '.kk.k....kk....kk.k.',
    ],
  },
};
