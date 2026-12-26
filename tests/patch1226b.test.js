// Патч 2026-12-26b: числа зі списку Сергія. Рішення — docs/patch-2026-12-26b-decisions.md.
import { describe, expect, test } from 'vitest';
import { BALANCE } from '../src/config/balance.js';

const E = BALANCE.enemies;

describe('Розміри, швидкості, HP', () => {
  test('подарунки більші', () => expect(BALANCE.giftScale).toBe(1.3));
  test('туманна левиця біжить 130, печерна — як була', () => {
    expect(BALANCE.bamboo.lion.speed).toBe(130);
    expect(E.lion.speed).toBe(150);
  });
  test('лучник і нориця +20%', () => {
    expect(E.archer.scale).toBe(1.2);
    expect(E.norytsia.scale).toBe(1.2);
  });
});
