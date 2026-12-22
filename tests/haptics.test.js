import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { BUZZ, buzz, canVibrate, setVibration, vibrationOn } from '../src/systems/Haptics.js';

const mem = () => {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) };
};
const setNav = (navigator) => vi.stubGlobal('navigator', navigator);
let vibrate;
beforeEach(() => {
  vibrate = vi.fn(() => true);
  setNav({ vibrate });
});
afterEach(() => vi.unstubAllGlobals());

test('типово ввімкнено; вимкнення зберігається й глушить вібрацію', () => {
  const st = mem();
  expect(vibrationOn(st)).toBe(true);
  expect(buzz('hurt', st)).toBe(true);
  expect(vibrate).toHaveBeenCalledWith(BUZZ.hurt);
  setVibration(st, false);
  expect(vibrationOn(st)).toBe(false);
  expect(buzz('death', st)).toBe(false);
  expect(vibrate).toHaveBeenCalledTimes(1);
  setVibration(st, true);
  expect(buzz('death', st)).toBe(true);
});

test('без вібромотора, до першого дотику і зі зламаним сховищем — не кидає', () => {
  const bad = { getItem: () => { throw new Error('x'); }, setItem: () => { throw new Error('x'); } };
  expect(buzz('hurt', bad)).toBe(true);
  expect(() => setVibration(bad, false)).not.toThrow();
  setNav({ vibrate, userActivation: { hasBeenActive: false } });
  expect(buzz('hurt', mem())).toBe(false);
  setNav({});
  expect(canVibrate()).toBe(false);
  expect(buzz('hurt', mem())).toBe(false);
});
