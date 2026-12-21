// Патч 2026-12-21, етап Г: окуляри-аксесуари з магазину. Малюються поверх скіна (systems/Accessories.js — де очі).
// Сітка 18×8 клітинок по 2 px = 36×16 px (дрібна клітинка, як у HD-скінів). Лінзи «Ботана» прозорі — очі слизака видно.
// Власні малюнки без логотипів і брендів: круглі товсті «ботанські», спортивний щиток з градієнтом
// червоний → фіолетовий («Потужні»), рожеві «котячі» («Модні»), полум'яна оправа («Вогняні»).
import { C } from '../palette.js';

const k = C.outline;
const base = { w: 36, h: 16, cell: 2 };

// круглі товсті чорні оправи, прозорі лінзи з бліком
const accNerd = {
  ...base,
  key: 'accNerd',
  palette: { k, K: 0x3a3f44, W: 0xffffff },
  frames: {
    acc: [
      '..kkkk......kkkk..',
      '.kkKKkk....kkKKkk.',
      'kkW...kkkkkkW...kk',
      'kk.....k..k.....kk',
      'kk.....k..k.....kk',
      '.kk..kk....kk..kk.',
      '..kkkk......kkkk..',
      '..................',
    ],
  },
};

// спортивний суцільний щиток: чорна планка зверху, лінза червона → фіолетова зверху вниз
const accPower = {
  ...base,
  key: 'accPower',
  palette: { k, W: 0xffd0d0, r: 0xff3a3a, o: 0xf0305a, m: 0xc8308c, p: 0x8a34c8, P: 0x5a2aa0 },
  frames: {
    acc: [
      '.kkkkkkkkkkkkkkkk.',
      'kkkkkkkkkkkkkkkkkk',
      'krWWrrrrrrrrrrrrrk',
      '.kooooooooooooook.',
      '.kmmmmmmkkmmmmmmk.',
      '.kppppppkkppppppk.',
      '..kPPPPk..kPPPPk..',
      '...kkkk....kkkk...',
    ],
  },
};

// рожеві «котячі» оправи з піднятими кутиками, темні лінзи з бліком
const accFashion = {
  ...base,
  key: 'accFashion',
  palette: { k, F: 0xff6ab0, f: 0xd0408a, d: 0x2a1a3a, D: 0x4a3a6a, W: 0xffffff },
  frames: {
    acc: [
      'Ff..............fF',
      'FFFFFFFk..kFFFFFFF',
      '.FkWdddk..kWdddkF.',
      '.fkddDdkkkkddDdkf.',
      '..kdDDdk..kdDDdk..',
      '...kkkk....kkkk...',
      '..................',
      '..................',
    ],
  },
};

// полум'яна оправа: язики вогню вгору, червоні лінзи
const accFire = {
  ...base,
  key: 'accFire',
  palette: { k, Y: 0xffe14a, O: 0xff8a1a, R: 0xe8321a, r: 0xa01a10, W: 0xffd8a0 },
  frames: {
    acc: [
      '.Y..Y.Y....Y.Y..Y.',
      '.YO.YOYO..OYOY.OY.',
      'kOOOOOOOkkOOOOOOOk',
      'kRWrrrrRkkRWrrrrRk',
      '.kRrrrRk..kRrrrRk.',
      '..kkkkk....kkkkk..',
      '..................',
      '..................',
    ],
  },
};

export const GLASSES = [accNerd, accPower, accFashion, accFire];
