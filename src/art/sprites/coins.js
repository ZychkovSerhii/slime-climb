// Монета (Кроки), патч 2026-12-25: три варіанти на вибір, усі 40×40 px (20×20 клітинок по 2 px). У грі — той, що в COIN.
// Інший варіант: зміни останній рядок. Скріни — docs/patch-2026-12-25/coins/.
import { C } from '../palette.js';

const base = { key: 'iconCoin', w: 40, h: 40, cell: 2 };
const gold = { k: C.outline, Y: 0xffc928, L: 0xffe06a, W: 0xfff6c4, o: 0xb86a0c, m: 0xe59a14 };

/** слизак, викарбуваний на золоті */
export const COIN_SLIME = {
  ...base,
  palette: { ...gold, G: 0x7ee06a, g: 0x3f9a44 },
  frames: {
    icon: [
      '.......kkkkkk.......',
      '.....kkkWWWWkkk.....',
      '....kkWWWWWWWWkk....',
      '...kWWWooooooYYYk...',
      '..kWWWooLLYYooYYYk..',
      '.kkWWoLLLYYYYYWYYkk.',
      '.kWWoLLLooooYYYWYYk.',
      'kkWooLLoGGGGoYYWWokk',
      'kWWoLLoGGGGGGoYYWook',
      'kWWoLYoGkGGkGoYYWook',
      'kWWoYYoGkGGkGoYYWook',
      'kWWoYYoGGGGGGoYYWook',
      'kkWooYoggggggoYWWokk',
      '.kWYoYYooooooYYWook.',
      '.kkYYWYYYYYYYYWookk.',
      '..kYYYWWYYYYWWoook..',
      '...kYYYWWWWWWoook...',
      '....kkYoooooookk....',
      '.....kkkooookkk.....',
      '.......kkkkkk.......',
    ],
  },
};

/** шеврони вгору: підйом */
export const COIN_UP = {
  ...base,
  palette: gold,
  frames: {
    icon: [
      '.......kkkkkk.......',
      '.....kkkWWWWkkk.....',
      '....kkWWWWWWWWkk....',
      '...kWWWooooooYYYk...',
      '..kWWWoommmmooYYYk..',
      '.kkWWommmWWmmmWYYkk.',
      '.kWWommmWWWWmmmWYYk.',
      'kkWoommWWWWWWmmWWokk',
      'kWWommWWWooWWWmmWook',
      'kWWomWWWommoWWWmWook',
      'kWWomWommWWmmoWmWook',
      'kWWommmmWWWWmmmmWook',
      'kkWoommWWWWWWmmWWokk',
      '.kWYomWWWooWWWmWook.',
      '.kkYYWWWommoWWWookk.',
      '..kYYYWWmmmmWWoook..',
      '...kYYYWWWWWWoook...',
      '....kkYoooooookk....',
      '.....kkkooookkk.....',
      '.......kkkkkk.......',
    ],
  },
};

/** зірка й рубчастий край */
export const COIN_STAR = {
  ...base,
  palette: gold,
  frames: {
    icon: [
      '.......kkkkkk.......',
      '.....kkkoLoLkkk.....',
      '....kkLoLoLoLokk....',
      '...koLoommmmoooLk...',
      '..koLommmmmmmmooLk..',
      '.kkLommmmWWmmmmookk.',
      '.kLommmmmWWmmmmmook.',
      'kkoommmmmWWmmmmmoLkk',
      'koLmWWWWWWWWWLLLmoLk',
      'kLommWWWWWWWLLLmmLok',
      'koLmmmWWWWWLLLmmmoLk',
      'kLommmmWWWLLLmmmmLok',
      'kkLommmWWLLLLmmmookk',
      '.koommmWLLLLLmmmoLk.',
      '.kkoomWLmmmmLLmoLkk.',
      '..kLooLmmmmmmLoLok..',
      '...kLooommmmooLok...',
      '....kkoLoLoLoLkk....',
      '.....kkkLoLokkk.....',
      '.......kkkkkk.......',
    ],
  },
};

export const COIN = COIN_SLIME;
