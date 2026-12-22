import { expect, test } from 'vitest';
import { formatTime, livesUk } from '../src/systems/Format.js';

test('formats seconds as mm:ss', () => {
  expect(formatTime(0)).toBe('00:00');
  expect(formatTime(59.9)).toBe('00:59');
  expect(formatTime(125)).toBe('02:05');
  expect(formatTime(6000)).toBe('100:00');
});

test('життя за числом: 1 життя, 3 життя, 5 життів, 11 життів', () => {
  expect([1, 3, 5, 11].map(livesUk)).toEqual(['1 життя', '3 життя', '5 життів', '11 життів']);
});
