// HD-потяг Шкодька (етап 2, перемальований): вагон 28×20 і паровоз 36×24 по 2 px. Паровоз дивиться ліворуч
// (труба й фара спереду); коли їде праворуч, код віддзеркалює спрайт. Генератор — docs/art-upscale/mobs/winter.py.
import { wagon as wagonBase, loco as locoBase } from '../sprites/train.js';

const PAL = { k: 0x0b1610, r: 0xc2302f, R: 0x7d1a1c, P: 0xe0604a, b: 0x2f5e7a, B: 0x1c3b4f, c: 0x5a8cae, y: 0xf2c440, Y: 0xfff1a8, m: 0x8a9aa0, M: 0x4c5a60, w: 0xb4dcf0, W: 0xeaf6ff };

export const wagon = {
  ...wagonBase,
  cell: 2,
  palette: PAL,
  frames: {
    wagon: [
      '............................',
      '............................',
      '............................',
      '.kkkkkkkkkkkkkkkkkkkkkkkkkk.',
      'kyyyyyyyyyyyyyyyyyyyyyyyyyyk',
      'kyyyyyyyyyyyyyyyyyyyyyyyyyyk',
      'krrrrrrrrrrrrrrrrrrrrrrrrrk.',
      'krrWWWWWrrrWWWWWrrrWWWWWrrk.',
      'krrWWWWWrrrWWWWWrrrWWWWWrrk.',
      'krrwwwwwrrrwwwwwrrrwwwwwrrk.',
      'krrwwwwwrrrwwwwwrrrwwwwwrrk.',
      'krrrrrrrrrrrrrrrrrrrrrrrrrk.',
      'krrrrrrrrrrrrrrrrrrrrrrrrrkk',
      'MRRRRRRRRRRRRRRRRRRRRRRRRRkM',
      'kRRRRRmmRRRRRRRRRRRRmmRRRRkk',
      '.kkkkmmmmkkkkkkkkkkmmmmkkkk.',
      'kMMMMmmmMMMMMMMMMMMmmmMMMMMk',
      '.kkkkmmkMkkkkkkkkkkmmkMkkkk.',
      '....kMMMMk........kMMMMk....',
      '.....kkkk..........kkkk.....',
    ],
  },
};

export const loco = {
  ...locoBase,
  cell: 2,
  palette: PAL,
  frames: {
    loco: [
      '....................................',
      '...kkkkkkkk.........................',
      '..kMMMMMMMMk........................',
      '..kMMMMMMMMk.........kkkkkkkkkkkkkkk',
      '...kmmmMMkk.........kRRRRRRRRRRRRRRR',
      '...kmmmMk...........kRRRRRRRRRRRRRRR',
      '....kmmMk............krrrrrrrrrRRkkk',
      '....kmmMk.kkkk.......krrWWWWWWWRRk..',
      '..kkkmmMkkcccbkkkkkkkkrrWWWWWWWRRk..',
      '.kccccyccccyccccycccccrrwwwwwwwRRk..',
      'kYccccyccccyccccycccccrrwwwwwwwRRk..',
      'YwybbbybbbbybbbbybbbbbrrrrrrrrrRRk..',
      'YyybbbybbbbybbbbybbbbbrrrrrrrrrRRk..',
      'kybbbbybbbbybbbbybbbbbrrrrrrrrrRRk..',
      '.kbbbbybbbbybbbbybbbbbrrrrrrrrrRRk..',
      '.kbbbbybbbbybbbbybbbbbRRRRRRRRRRRk..',
      '.kBBBByBBBByBBBByBBBBBRRRRRRRRRRRk..',
      '.kMkkkykkkByBBkkykkkkkkkkkkkkkkkkk..',
      'kMMMMmmmmMMMMmmmmMMMMMMMMMmmmmMMMMk.',
      'kMMkkmmmMkkkkmmmMkkkkkkkkkmmmMkkkk..',
      '.kk.kmmyyyyyyyyyMk.......kmmkMk.....',
      '....kMMMMkkkkMMMMk.......kMMMMk.....',
      '.....kkkk....kkkk.........kkkk......',
      '....................................',
    ],
  },
};
