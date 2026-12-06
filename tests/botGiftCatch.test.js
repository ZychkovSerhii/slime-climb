import { expect, test } from 'vitest';
import { giftsOnJump } from '../scripts/bot/giftCatch.js';

// коридор: стіни на x 84 і 396, слизак на висоті 600, стрибок 0,38 с з дугою 80 px; подарунок 32×32 падає 468 px/с
const base = { fromX: 84, toX: 396, baseY: 600, jumpT: 0.38, arcPx: 80, halfP: 24 };
const gift = (x, yAtMid, vx = 0) => ({ x: x - vx * 0.19, y: yAtMid - 468 * 0.19, vx, vy: 468, w: 32, h: 32 });

test('подарунок посеред коридору в момент, коли слизак у верхній точці стрибка, — ловиться', () => {
  expect(giftsOnJump({ ...base, gifts: [gift(240, 520)] })).toBe(1);
});

test('той самий подарунок, але на 0,3 с пізніше, — стрибок зараз його не ловить', () => {
  expect(giftsOnJump({ ...base, gifts: [gift(240, 520 - 468 * 0.3)] })).toBe(0);
});

test('подарунок уже пролетів нижче слизака — не ловиться', () => {
  expect(giftsOnJump({ ...base, gifts: [gift(240, 520 + 200)] })).toBe(0);
});

test('рахує всі подарунки на шляху й летить зі зносом vx', () => {
  expect(giftsOnJump({ ...base, gifts: [gift(240, 520, 60), gift(240, 520 - 468 * 0.3)] })).toBe(1);
  expect(giftsOnJump({ ...base, gifts: [gift(240, 520), gift(200, 530)] })).toBe(2);
});
