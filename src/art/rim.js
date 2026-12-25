// Світлий контур темних ворогів (огляд 2026-12-22): кажан, ліхтарик і ніндзя мали контраст із фоном 1,1–2,8:1.
// Контур — окрема текстура 'rim:<ключ спрайта>': силует кадру, розширений на RIM_PX, залитий білим; колір дає tint.
// Стоїть позаду ворога (Enemy.syncMarks), тож сам спрайт, його розмір і хітбокс не міняються.
// На відміну від сяйва (halo.js, збільшена копія) товщина однакова з усіх боків, навіть у тонких крил.
// Поріг 3:1 з кожним фоном тримає tests/rim.test.js. Без Phaser.
import { EMPTY } from './grid.js';

export const RIM_PX = 4; // px гри: ≈ 2 px на екрані телефона 393 px

/** тип ворога → { color, alpha }. Кажан — усі варіанти (зимовий, бамбуковий, лавовий). */
export const RIM = {
  bat: { color: 0xd9ccff, alpha: 0.9 },
  lantern: { color: 0xffe6a8, alpha: 0.9 },
  ninja: { color: 0xd6deff, alpha: 0.9 },
};

/** Спрайти, яким потрібна текстура контуру. */
export const RIM_SPRITES = ['bat', 'batWinter', 'batBamboo', 'batLava', 'lantern', 'ninja'];

export const rimKey = (spriteKey) => `rim:${spriteKey}`;

export function rimFor(type) {
  return RIM[type] ?? null;
}

/** Силует сітки, розширений на n клітинок (кути зрізані), з полем n з кожного боку: 'r' — контур і тіло, '.' — прозоро. */
export function dilate(rows, n) {
  const h = rows.length;
  const w = rows[0]?.length ?? 0;
  const solid = (x, y) => x >= 0 && y >= 0 && x < w && y < h && rows[y][x] !== EMPTY;
  const reach = [];
  for (let dy = -n; dy <= n; dy++) for (let dx = -n; dx <= n; dx++) if (Math.hypot(dx, dy) < n + 0.5) reach.push([dx, dy]);
  return Array.from({ length: h + 2 * n }, (_, y) =>
    Array.from({ length: w + 2 * n }, (_, x) => (reach.some(([dx, dy]) => solid(x - n + dx, y - n + dy)) ? 'r' : EMPTY)).join(''));
}

/**
 * Опис спрайта-контуру для art/textures.buildSprite: ті самі кадри в тому самому порядку. Полотно ширше на контур
 * і ще порожню клітинку з кожного боку: без неї збільшений контур (коло 2+) підхоплює край сусіднього кадру стрічки. */
export function rimSprite(sprite) {
  const n = Math.max(1, Math.round(RIM_PX / sprite.cell));
  const pad = (n + 1) * sprite.cell;
  return {
    key: rimKey(sprite.key), w: sprite.w + 2 * pad, h: sprite.h + 2 * pad, cell: sprite.cell, palette: { r: 0xffffff },
    frames: Object.fromEntries(Object.entries(sprite.frames).map(([name, rows]) => [name, dilate(rows, n)])),
  };
}
