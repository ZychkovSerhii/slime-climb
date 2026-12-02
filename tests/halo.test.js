import { describe, expect, test } from 'vitest';
import { BALANCE } from '../src/config/balance.js';
import { HALO, haloFor } from '../src/art/halo.js';

describe('Сяйво-силует дрібних ворогів (фідбек-14, етап 5)', () => {
  test('Іскра має сяйво на всіх колах, не менше за контур кола 2+', () => {
    const h = haloFor('spark');
    expect(h).not.toBeNull();
    expect(h.scale).toBeGreaterThanOrEqual(BALANCE.traits.outline.scale);
  });
  test('у ворогів без запису сяйва немає', () => {
    expect(haloFor('bat')).toBeNull();
  });
  test('кожен запис — справжній ворог із видимим сяйвом', () => {
    for (const [type, h] of Object.entries(HALO)) {
      expect(BALANCE.enemies[type], type).toBeDefined();
      expect(h.color).toBeGreaterThanOrEqual(0);
      expect(h.color).toBeLessThanOrEqual(0xffffff);
      expect(h.alpha).toBeGreaterThan(0);
      expect(h.alpha).toBeLessThanOrEqual(1);
      expect(h.scale).toBeGreaterThan(1);
    }
  });
});
