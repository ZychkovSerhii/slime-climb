// Патч 2026-12-26: катсцена після пекла — порядок кроків, репліки й гортання.
import { expect, test } from 'vitest';
import { FINALE_CEILINGS, FINALE_TAP_MS, ceilingAt, finaleStepOver, finaleSteps } from '../src/systems/Finale.js';

test('порядок за сценарієм: перемога, видих, крапки, Бог, сміх, політ, «Випробування»', () => {
  expect(finaleSteps().map((s) => s.id)).toEqual(['zoom', 'won', 'exhale', 'dots', 'god', 'hello', 'laugh', 'lift', 'trials']);
  const text = Object.fromEntries(finaleSteps().map((s) => [s.id, s.text]));
  expect(text.won).toBe('Нарешті я переміг!');
  expect(text.dots).toBe('...');
  expect(text.hello).toContain('Привіт, сину мій');
  expect(text.laugh).toContain('АХАХААХА');
});

test('дотик гортає репліки, але не політ і не одразу', () => {
  const by = Object.fromEntries(finaleSteps().map((s) => [s.id, s]));
  expect(finaleStepOver(by.hello, FINALE_TAP_MS - 1, true)).toBe(false);
  expect(finaleStepOver(by.hello, FINALE_TAP_MS, true)).toBe(true);
  expect(finaleStepOver(by.lift, 1000, true)).toBe(false);
  expect(finaleStepOver(by.lift, by.lift.ms)).toBe(true);
});

test('уся катсцена не довша за 25 с, стелі пробиваються по черзі до кінця польоту', () => {
  expect(finaleSteps().reduce((n, s) => n + s.ms, 0)).toBeLessThan(25_000);
  const at = Array.from({ length: FINALE_CEILINGS }, (_, i) => ceilingAt(i));
  expect(at).toEqual([...at].sort((a, b) => a - b));
  expect(at[0]).toBeGreaterThan(0);
  expect(at.at(-1)).toBeLessThan(1);
});
