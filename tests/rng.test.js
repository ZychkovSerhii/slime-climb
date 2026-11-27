import { expect, test } from 'vitest';
import { fxInt, fxRand, mulberry32, overrideRand, parseSeed, rand, randFloat, runSeed, seedRun } from '../src/systems/Rng.js';

const take = (f, n) => Array.from({ length: n }, () => f());

test('mulberry32: той самий seed — та сама послідовність, інший seed — інша', () => {
  expect(take(mulberry32(42), 5)).toEqual(take(mulberry32(42), 5));
  expect(take(mulberry32(42), 5)).not.toEqual(take(mulberry32(43), 5));
});

test('mulberry32: значення в [0, 1)', () => {
  for (const v of take(mulberry32(1), 1000)) {
    expect(v).toBeGreaterThanOrEqual(0);
    expect(v).toBeLessThan(1);
  }
});

test('seedRun скидає геймплейний потік і пам\'ятає seed', () => {
  seedRun(7);
  const a = take(rand, 3);
  seedRun(7);
  expect(take(rand, 3)).toEqual(a);
  expect(runSeed()).toBe(7);
});

test('fxRand не зсуває rand', () => {
  seedRun(7);
  const first = rand();
  fxRand();
  fxRand();
  const second = rand();
  seedRun(7);
  expect([first, second]).toEqual([rand(), rand()]);
});

test('parseSeed: ?seed=N, інакше запасний', () => {
  expect(parseSeed('?seed=42', 1)).toBe(42);
  expect(parseSeed('', 123)).toBe(123);
  expect(parseSeed('?seed=abc', 7)).toBe(7);
  expect(parseSeed('?seed=-5', 9)).toBe(9);
});

test('randFloat у [lo, hi) з геймплейного потоку; fxInt — ціле в [lo, hi] з косметичного', () => {
  seedRun(3);
  const v = randFloat(10, 20);
  seedRun(3);
  expect(v).toBe(10 + rand() * 10);
  for (let i = 0; i < 200; i++) {
    const k = fxInt(0, 1);
    expect([0, 1]).toContain(k);
  }
});

test('overrideRand: тестові скрипти підкручують шанс, null повертає потік з того ж місця', () => {
  seedRun(11);
  const a = rand();
  overrideRand(() => 0);
  expect(rand()).toBe(0);
  overrideRand(null);
  const b = rand();
  seedRun(11);
  expect([a, b]).toEqual([rand(), rand()]);
});
