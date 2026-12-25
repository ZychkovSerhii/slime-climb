import { describe, expect, test } from 'vitest';
import { BALANCE } from '../src/config/balance.js';
import { scrollSpeed, spawnIntervalMs } from '../src/systems/Difficulty.js';

describe('scrollSpeed', () => {
  test('starts at scrollBase', () => expect(scrollSpeed(0, false)).toBe(120));
  test('grows linearly with time', () => expect(scrollSpeed(100, false)).toBeCloseTo(230, 9));
  test('is capped at maxScrollSpeed', () => expect(scrollSpeed(10000, false)).toBe(520));
  test('is slowed by bossScrollFactor while boss is active', () =>
    expect(scrollSpeed(100, true)).toBeCloseTo(69, 9));
});

describe('spawnIntervalMs', () => {
  test('starts at spawnBaseMs', () => expect(spawnIntervalMs('bat', 0)).toBe(4200));
  test('reaches spawnMinFactor at 180 s', () => expect(spawnIntervalMs('bat', 180)).toBe(BALANCE.spawnBaseMs.bat * BALANCE.spawnMinFactor));
  test('stays constant after 180 s', () => expect(spawnIntervalMs('bat', 999)).toBe(2100));
  test('is linear in between', () => expect(spawnIntervalMs('bat', 90)).toBe(3150));
});

test('бамбук: інтервали ×0,9 від зими, патчі 2026-12-21 і 12-25: ÷(0,95 × 0,93)', async () => {
  const { BALANCE } = await import('../src/config/balance.js');
  const { spawnIntervalMs } = await import('../src/systems/Difficulty.js');
  const W = BALANCE.winter.spawnBaseMs;
  const B = BALANCE.bamboo.spawnBaseMs;
  expect(B.lantern).toBe(Math.round((W.elf * 0.9) / (0.95 * 0.93)));
  expect(B.bat).toBe(Math.round((W.bat * 0.9) / (0.95 * 0.93)));
  expect(B.ninja).toBe(Math.round((W.penguin * 0.9) / (0.95 * 0.93)));
  expect(spawnIntervalMs('ninja', 0, 'bamboo')).toBe(B.ninja);
});

test('етап 11: лава ×0,9 від бамбука, фідбек-14: ще ×0,85 (саламандра ← ніндзя, іскра ← ліхтарик, кажан ← кажан)', () => {
  // патч 2026-12-21: бамбук рідший (÷0,95), а лава лишилась від старих інтервалів бамбука
  const B = { ninja: Math.round(13750 * 0.9), lantern: Math.round(9700 * 0.9), bat: Math.round(8750 * 0.9) };
  const L = BALANCE.lava.spawnBaseMs;
  expect(L.salamander).toBe(Math.round(Math.round(B.ninja * 0.9) * 0.85));
  expect(L.spark).toBe(Math.round(Math.round(B.lantern * 0.9) * 0.85));
  expect(L.bat).toBe(Math.round(Math.round(B.bat * 0.9) * 0.85));
  expect(spawnIntervalMs('salamander', 0, 'lava')).toBe(L.salamander);
});
