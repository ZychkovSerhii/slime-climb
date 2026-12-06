import { expect, test } from 'vitest';
import { flightPath, reversePlanPath } from '../scripts/bot/reverse.js';

test('політ уперед з k0: прогрес росте на 1/J за крок і сідає на іншу стіну', () => {
  const p = flightPath(0.5, 1, 4);
  expect(p.land).toBe('to');
  expect(p.fs).toEqual([0.5, 0.75, 1]);
});

test('розворот з k0: прогрес спадає до 0, слизак сідає на свою стіну', () => {
  const p = flightPath(0.5, -1, 4);
  expect(p.land).toBe('from');
  expect(p.fs).toEqual([0.5, 0.25, 0]);
});

test('k0 не кратне кроку: останній крок обрізано до стіни', () => {
  expect(flightPath(0.6, 1, 4).fs).toEqual([0.6, 0.85, 1]);
  expect(flightPath(0.6, -1, 4).fs).toEqual([0.6, 0.35, 0.1, 0]);
});

test('стрибок зі стіни й розворот на кроці r: туди r кроків, назад r, сідає на свою стіну через 2r', () => {
  const p = reversePlanPath(2, 4);
  expect(p.land).toBe('from');
  expect(p.fs).toEqual([0, 0.25, 0.5, 0.25, 0]);
});
