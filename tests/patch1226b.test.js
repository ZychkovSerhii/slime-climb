// Патч 2026-12-26b: числа зі списку Сергія. Рішення — docs/patch-2026-12-26b-decisions.md.
import { describe, expect, test } from 'vitest';
import { BALANCE } from '../src/config/balance.js';

const E = BALANCE.enemies;

describe('Розміри, швидкості, HP', () => {
  test('подарунки більші', () => expect(BALANCE.giftScale).toBe(1.3));
});
