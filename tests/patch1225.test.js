// Патч 2026-12-25: мітка кислоти, критичний удар, зброя «Сюрикен».
import { describe, expect, test, vi } from 'vitest';
import { BALANCE } from '../src/config/balance.js';
import { critStats, isCrit } from '../src/systems/Crit.js';
import { santaDrop, santaDropCount } from '../src/systems/SantaGifts.js';
import { starBig, starBounces, starBurn, starNext } from '../src/systems/StarWeapon.js';
import { acidMarks, upgradeIntervalMul, weaponDamageAdd } from '../src/systems/Weapons.js';
import { applyCard, availableCards, createProgression } from '../src/systems/Progression.js';
import { cardText } from '../src/systems/CardText.js';

describe('критичний удар', () => {
  test('1-й рівень 7% і +130%, далі +7% шансу і +14% шкоди (патч 2026-12-26)', () => {
    expect(critStats(1)).toEqual({ chance: 0.07, mul: 2.3 });
    expect(critStats(2).chance).toBeCloseTo(0.14);
    expect(critStats(2).mul).toBeCloseTo(2.44);
    expect(critStats(99)).toEqual(critStats(BALANCE.skills.crit.maxPicks));
  });
  test('без скіла: рандом не чіпаємо, мітка — крит ×2', () => {
    const roll = vi.fn(() => 0);
    expect(isCrit(0, false, roll)).toBe(false);
    expect(roll).not.toHaveBeenCalled();
    expect(isCrit(0, true, roll)).toBe(true);
    expect(critStats(0).mul).toBe(2);
  });
  test('шанс — строго менше за кидок', () => {
    expect(isCrit(1, false, () => 0.069)).toBe(true);
    expect(isCrit(1, false, () => 0.07)).toBe(false);
  });
  test('картка доступна до maxPicks', () => {
    let p = createProgression();
    expect(cardText('crit', {}, null).desc).toContain('7% шанс на +130% шкоди');
    for (let i = 0; i < BALANCE.skills.crit.maxPicks; i++) {
      expect(availableCards(p)).toContain('crit');
      p = applyCard(p, 'crit');
    }
    expect(p.picks.crit).toBe(BALANCE.skills.crit.maxPicks);
    expect(availableCards(p)).not.toContain('crit');
  });
});

test('кислота: мітить кожна 3-тя атака', () => {
  expect([0, 1, 2, 3, 4, 5, 6].filter(acidMarks)).toEqual([3, 6]);
});

describe('зброя «Сюрикен»', () => {
  test('темп при купівлі як у стартового; +0,3 шкоди й +6% швидкості', () => {
    expect(BALANCE.weapons.star.intervalMul).toBe(1);
    expect(weaponDamageAdd('star')).toBe(0.35); // патч 2026-12-26
    expect(upgradeIntervalMul('star', 0)).toBe(1);
    expect(upgradeIntervalMul('star', 2)).toBeCloseTo(1 / 1.06 ** 2);
  });
  test('відскоки 1 → 3 (з +3) → 4 (з +10)', () => {
    expect([0, 2, 3, 9, 10].map(starBounces)).toEqual([1, 1, 3, 3, 4]);
  });
  test('великий: кожна 6-та з +5, кожна 5-та з +10', () => {
    expect(starBig(4, 6)).toBe(false);
    expect([5, 6, 12].map((n) => starBig(5, n))).toEqual([false, true, true]);
    expect([5, 6, 10].map((n) => starBig(10, n))).toEqual([true, false, true]);
  });
  test('вогонь з +8: 4 шкоди/с 3 с', () => {
    expect(starBurn(7)).toBeNull();
    expect(starBurn(8)).toMatchObject({ dps: 4, durationMs: 3000 });
  });
  test('відскок — у найближчого живого, ще не влученого, не далі bouncePx', () => {
    const a = { x: 10, y: 0, hp: 1 };
    const b = { x: 50, y: 0, hp: 1 };
    const dead = { x: 20, y: 0, hp: 0 };
    const far = { x: BALANCE.weapons.star.bouncePx + 1, y: 0, hp: 1 };
    const from = { x: 0, y: 0 };
    expect(starNext(from, [far, dead, b, a], new Set([a]))).toBe(b);
    expect(starNext(from, [far, a], new Set([a]))).toBeNull();
  });
});

describe('Санта: подарунки', () => {
  const D = BALANCE.enemies.santa.drops;
  const edge = [0, 0.2, 0.5, 0.8, 0.999999];
  test('шанс появи 25% щохвилини', () => expect(BALANCE.enemies.santa.chancePerMin).toBe(0.25));
  test('2–5 за появу', () => {
    expect(santaDropCount(() => 0)).toBe(2);
    expect(santaDropCount(() => 0.999999)).toBe(5);
    expect(new Set(edge.map((r) => santaDropCount(() => r))).size).toBeGreaterThan(2);
  });
  test('вміст: Шаги 5–15, досвід 2–5 або щит', () => {
    const seen = {};
    for (let i = 0; i < 100; i++) {
      for (const r of edge) {
        const rolls = [i / 100, r];
        const g = santaDrop(() => rolls.shift());
        (seen[g.kind] ??= new Set()).add(g.amount);
      }
    }
    expect(Object.keys(seen).sort()).toEqual(['shield', 'steps', 'xp']);
    expect([Math.min(...seen.steps), Math.max(...seen.steps)]).toEqual([D.stepsMin, D.stepsMax]);
    expect([Math.min(...seen.xp), Math.max(...seen.xp)]).toEqual([D.xpMin, D.xpMax]);
    expect([D.stepsMin, D.stepsMax, D.xpMin, D.xpMax]).toEqual([5, 15, 2, 5]);
  });
});

test('Сюрикен: кожен відскок −50% шкоди (число з патча)', () => {
  expect(BALANCE.weapons.star.bounceMul).toBe(0.5);
});
