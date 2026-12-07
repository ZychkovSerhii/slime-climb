import { describe, expect, it } from 'vitest';
import { BAT_DODGE_SEC, batFar } from '../scripts/bot/bats.js';

describe('batFar — кажана бот враховує лише в останню мить', () => {
  it('на 250 px при 413 px/с (≈0,6 с) кажан ще далеко — бот стоїть і стріляє', () => {
    expect(batFar(250, 413)).toBe(true);
  });
  it('ближче за BAT_DODGE_SEC до контакту — загроза, бот ухиляється', () => {
    expect(batFar(413 * BAT_DODGE_SEC - 1, 413)).toBe(false);
  });
  it('швидший кажан (бамбук 480 px/с) стає загрозою раніше', () => {
    expect(batFar(130, 413)).toBe(true);
    expect(batFar(130, 480)).toBe(false);
  });
  it('кажан, що завис (пікірування 2-го кола), — не ділення на нуль: далеко, якщо не впритул', () => {
    expect(batFar(50, 0)).toBe(true);
    expect(batFar(0, 0)).toBe(false);
  });
});
