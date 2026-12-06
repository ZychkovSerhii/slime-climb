import { expect, test } from 'vitest';
import { hitbox } from '../scripts/bot/hitbox.js';

// Мрець: спрайт 288×384, а хітбокс гри — лише тулуб угорі (balanceGrass bodyW/bodyH), на hoverAbovePx над гравцем
const zombie = { type: 'zombie', x: 300, y: 600, displayWidth: 288, displayHeight: 384, body: { center: { x: 300, y: 470 }, width: 160, height: 190 } };

test('Мрець — бот міряє фізичне тіло (тулуб), а не спрайт', () => {
  expect(hitbox(zombie)).toEqual({ x: 300, y: 470, w: 160, h: 190 });
});

test('звичайний ворог — розмір спрайта, як і раніше', () => {
  const bat = { type: 'bat', x: 10, y: 20, displayWidth: 48, displayHeight: 32, body: { center: { x: 10, y: 20 }, width: 30, height: 20 } };
  expect(hitbox(bat)).toEqual({ x: 10, y: 20, w: 48, h: 32 });
});

test('без розміру — 40×40; Мрець без тіла — спрайт', () => {
  expect(hitbox({ x: 1, y: 2 })).toEqual({ x: 1, y: 2, w: 40, h: 40 });
  expect(hitbox({ ...zombie, body: null })).toEqual({ x: 300, y: 600, w: 288, h: 384 });
});
