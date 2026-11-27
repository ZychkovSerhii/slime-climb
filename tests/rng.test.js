import { expect, test } from 'vitest';
import { fxRand, mulberry32, parseSeed, rand, runSeed, seedRun } from '../src/systems/Rng.js';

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
