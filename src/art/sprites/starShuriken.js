// Сюрикен-зброя (патч 2026-12-25): фіолетовий, щоб не плутати з ворожим сірим (shuriken) і блакитним кільцем (orbitShuriken).
// Обертання — у коді. Вогняний варіант — starFire.js (та сама форма).
import { C } from '../palette.js';
import { outline } from '../grid.js';

export const STAR_ROWS = outline([
  '............',
  '.....L......',
  '.....LV.....',
  '..D..LV.....',
  '..VD.LVD....',
  '...VLwwLLLL.',
  '.LLLLwwLVVD.',
  '....DVL.DV..',
  '.....VL..D..',
  '.....VL.....',
  '......L.....',
  '............',
]);

export default {
  key: 'starShuriken',
  w: 24,
  h: 24,
  cell: 2,
  palette: { k: C.outline, L: 0xd9c2ff, V: 0x9a6cf0, D: 0x5a35a8, w: 0xffe27a },
  frames: { starShuriken: STAR_ROWS },
};
