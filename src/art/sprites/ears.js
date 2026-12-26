// Патч 2026-12-26: аксесуари на вуха — навушники трьох кольорів (на чашках намальовано блискавку, зірку й серце)
// і вуха ельфа. Клітинка 2 px, як в інших аксесуарів (wear.js). Де сидять — systems/Accessories.js.
// Власні малюнки без брендів і логотипів. Дуга й чашки однакові, міняються палітра та емблема.
import { C } from '../palette.js';
import { EMPTY, outline } from '../grid.js';

const W = 36;
const H = 20;
const CUP = [ // 8×9: a — подушка, B/b — корпус зі світлом і тінню, '#' — поле під емблему 5×5
  '..BBBB..',
  '.B#####b',
  '.B#####b',
  '.B#####b',
  '.B#####b',
  '.B#####b',
  '..bbbb..',
];

/** Навушники: дуга над головою + дві великі чашки. emblem — 5 рядків по 5 ('.' — колір поля F). */
function phones(key, emblem, palette) {
  const grid = Array.from({ length: H }, () => Array(W).fill(EMPTY));
  const cx = (W - 1) / 2;
  const cy = 11;
  for (let y = 0; y < cy; y++) {
    for (let x = 0; x < W; x++) {
      const outer = ((x - cx) / 14.6) ** 2 + ((y - cy) / 10.2) ** 2;
      const inner = ((x - cx) / 12.4) ** 2 + ((y - cy) / 8.2) ** 2;
      if (outer <= 1 && inner > 1) grid[y][x] = y < 3 && x < cx ? 'L' : 'B'; // світло зліва згори, як на слизаку
    }
  }
  const stamp = (x0, flip) => CUP.forEach((row, y) => [...row].forEach((ch, x) => {
    if (ch === EMPTY) return;
    const X = x0 + (flip ? row.length - 1 - x : x);
    const e = y >= 1 && y <= 5 ? emblem[y - 1][x - 2] : null; // емблему не дзеркалимо
    const ex = x0 + x;
    if (ch === '#') grid[y + 10][ex + (flip ? -1 : 0)] = e === '.' ? 'F' : 'E';
    else grid[y + 10][X] = ch;
  }));
  stamp(1, false);
  stamp(W - 9, true);
  return { key, w: W * 2, h: H * 2, cell: 2, palette: { k: C.outline, ...palette }, frames: { acc: outline(grid.map((r) => r.join(''))) } };
}

const BOLT = ['...E.', '..E..', '.EEE.', '..E..', '.E...'];
const STAR = ['..E..', 'EEEEE', '.EEE.', '.E.E.', '.....'];
const HEART = ['.E.E.', 'EEEEE', 'EEEEE', '.EEE.', '..E..'];

const accPhonesBlack = phones('accPhonesBlack', BOLT, { L: 0x6a7080, B: 0x3a3f4a, b: 0x23262e, F: 0x15171c, E: 0x9cff57 });
const accPhonesWhite = phones('accPhonesWhite', STAR, { L: 0xffffff, B: 0xe8ecf2, b: 0xaab2c0, F: 0x3b6fd0, E: 0xffe14a });
const accPhonesPink = phones('accPhonesPink', HEART, { L: 0xffffff, B: 0xff9cc8, b: 0xd9669c, F: 0xffffff, E: 0xff4f8e });

// Вухо ельфа праворуч; ліве — дзеркало. Гострий кінчик назовні й угору.
const EAR = [
  '.......kk',
  '.....kkSk',
  '...kkSSsk',
  '.kkSSPsk.',
  'kSSPPPsk.',
  'SSPPPsk..',
  'SSPPsk...',
  'Sssskk...',
  'kkkk.....',
];
const GAP = 20;
const accElfEars = {
  key: 'accElfEars', w: (EAR[0].length * 2 + GAP) * 2, h: EAR.length * 2, cell: 2,
  palette: { k: C.outline, S: 0xffd9b0, s: 0xd99a6c, P: 0xf59a8a },
  frames: { acc: EAR.map((r) => [...r].reverse().join('') + EMPTY.repeat(GAP) + r) },
};

export const EARS = [accPhonesBlack, accPhonesWhite, accPhonesPink, accElfEars];
