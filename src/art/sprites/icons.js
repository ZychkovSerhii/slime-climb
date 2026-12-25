// Патч 2026-12-21, етап Б: іконки лаконічного меню (12×12 клітинок по 4 px = 48 px; у меню ×2).
// Власні малюнки: шестерня (налаштування, патч 2026-12-25; дрібніша клітинка — 2 px), жовтий кубок (лідери), коричнева книжка (довідник),
// торбинка (магазин), медаль (досягнення), монета (Кроки).
import { COIN } from './coins.js'; // монета — три варіанти на вибір
import { C } from '../palette.js';

const k = C.outline;

const iconGear = {
  key: 'iconGear', // патч 2026-12-25: шестерня замість гайкового ключа
  w: 48,
  h: 48,
  cell: 2,
  palette: { k, W: 0xeef3f6, w: 0xa9b6bd, d: 0x6b7a83 },
  frames: {
    icon: [
      '.........kkkkkk.........',
      '.........kWWWWk.........',
      '.....k...kWWWWk...k.....',
      '....kWk..kWWWWk..kwk....',
      '...kWWWkkWWWWWwkkwwwk...',
      '..kWWWWWWWWWWwwwwwwwwk..',
      '...kWWWWWWddddwwwwwwk...',
      '....kWWWddddddddwwwk....',
      '....kWWdddkkkkdWWwwk....',
      'kkkkWWWddk....kWWwwwkkkk',
      'kWWWWWddk......kWWwwdddk',
      'kWWWWWddk......kWWwddddk',
      'kWWWWWddk......kWWdddddk',
      'kWWWWwddk......kWWdddddk',
      'kkkkwwwddk....kWWdddkkkk',
      '....kwwdWWkkkkWWWddk....',
      '....kwwwWWWWWWWWdddk....',
      '...kwwwwwwWWWWddddddk...',
      '..kwwwwwwwwwdddddddddk..',
      '...kwwwkkwwddddkkdddk...',
      '....kwk..kddddk..kdk....',
      '.....k...kddddk...k.....',
      '.........kddddk.........',
      '.........kkkkkk.........',
    ],
  },
};

const iconCup = {
  key: 'iconCup',
  w: 48,
  h: 48,
  cell: 4,
  palette: { k, Y: 0xffd23a, y: 0xd99a14, W: 0xfff3b0 },
  frames: {
    icon: [
      '..kkkkkkkk..',
      'kkkYWYYYYkkk',
      'kYkYWYYYykYk',
      'kYkYWYYYykYk',
      '.kkYYYYYykk.',
      '...kYYYyk...',
      '....kYyk....',
      '....kYyk....',
      '....kYyk....',
      '...kkkkkk...',
      '...kYYYyk...',
      '...kkkkkk...',
    ],
  },
};

const iconBook = {
  key: 'iconBook',
  w: 48,
  h: 48,
  cell: 4,
  palette: { k, B: 0x8a5a2b, b: 0x5e3a18, Y: 0xe8b84a, W: 0xf3e6c4 },
  frames: {
    icon: [
      '.kkkkkkkkk..',
      'kBBBBBBBBBk.',
      'kbBBBBBBBBkk',
      'kbBBBYYBBBkW',
      'kbBBYBBYBBkW',
      'kbBBBYYBBBkW',
      'kbBBBBBBBBkW',
      'kbBBBBBBBBkW',
      'kbBBBBBBBBkW',
      'kbBBBBBBBBkk',
      'kWWWWWWWWWWk',
      '.kkkkkkkkkk.',
    ],
  },
};

const iconShop = {
  key: 'iconShop',
  w: 48,
  h: 48,
  cell: 4,
  palette: { k, R: 0xe0567a, r: 0xa8325a, Y: 0xffd23a, y: 0xd99a14 },
  frames: {
    icon: [
      '...kkkkkk...',
      '..krrkkrrk..',
      '..krk..krk..',
      '.kkkkkkkkkk.',
      'kRRRRRRRRRrk',
      'kRRRkkkRRRrk',
      'kRRkYYYkRRrk',
      'kRRkYyYkRRrk',
      'kRRkYYYkRRrk',
      'kRRRkkkRRRrk',
      'kRRRRRRRRRrk',
      '.kkkkkkkkkk.',
    ],
  },
};

const iconMedal = {
  key: 'iconMedal',
  w: 48,
  h: 48,
  cell: 4,
  palette: { k, R: 0xe04848, B: 0x3a7ae0, O: 0xf0a030, o: 0xc07018, Y: 0xfff0a0 },
  frames: {
    icon: [
      '..kkk..kkk..',
      '..kRRkkBBk..',
      '...kRRBBk...',
      '....kRBk....',
      '...kkkkkk...',
      '..kOOOOOok..',
      '.kOOOYYOOok.',
      '.kOOYYYYOok.',
      '.kOOOYYOOok.',
      '.kOOYOOYOok.',
      '..kooooook..',
      '...kkkkkk...',
    ],
  },
};

export const ICONS = [iconGear, iconCup, iconBook, iconShop, iconMedal, COIN];
