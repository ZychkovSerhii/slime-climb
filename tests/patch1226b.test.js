// Патч 2026-12-26b: числа зі списку Сергія. Рішення — docs/patch-2026-12-26b-decisions.md.
import { describe, expect, test } from 'vitest';
import { BALANCE } from '../src/config/balance.js';
import { weaponPerks } from '../src/systems/CardText.js';
import { critStats, isCrit, weaponCrit } from '../src/systems/Crit.js';
import { volleyCount } from '../src/systems/ShkodkoPlanner.js';
import { leavesBall } from '../src/systems/Weapons.js';
import { loopAttackOpen } from '../src/systems/WallZone.js';
import { strikeEveryMs } from '../src/systems/ZombiePlanner.js';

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

test('Мрець у люті б’є на 10% частіше, ніж було (×1,5 → ×1,65)', () => {
  expect(BALANCE.zombie.after.strikeMul).toBe(1.65);
  expect(strikeEveryMs({ henDead: true })).toBeCloseTo(2800 / 1.65, 6);
  expect(strikeEveryMs({ henDead: false })).toBe(2800);
});

test('каміння Плаксія падає на 30% швидше', () => {
  expect(BALANCE.plaksiy.scream.fallSpeed).toBe(Math.round(950 * 1.3));
});

test('атаки 2-го кола на 1-му відкриваються на половині HP', () => {
  expect(loopAttackOpen(false, 1)).toBe(false);
  expect(loopAttackOpen(false, 0.51)).toBe(false);
  expect(loopAttackOpen(false, 0.5)).toBe(true);
  expect(loopAttackOpen(true, 1)).toBe(true);
});

test('Шкодько на 2-му колі кидає на 2 подарунки менше', () => {
  expect(volleyCount(false)).toBe(6);
  expect(volleyCount(true)).toBe(4);
});

test('скіл криту: стеля 49% шансу рівно на 7-му взятті', () => {
  const { maxPicks } = BALANCE.skills.crit;
  expect(maxPicks).toBe(7);
  expect(critStats(maxPicks).chance).toBeCloseTo(0.49, 9);
  expect(critStats(99).chance).toBeCloseTo(0.49, 9);
});

test('крит зброї: рубежі, шанси додаються, множник — більший', () => {
  expect(weaponCrit('star', 11)).toBeNull();
  expect(weaponCrit('star', 12)).toEqual({ chance: 0.07, bonus: 1.4 });
  expect(weaponCrit('boomerang', 99)).toBeNull();
  const own = weaponCrit('star', 12);
  expect(critStats(0, own)).toEqual({ chance: 0.07, mul: 2.4 });
  expect(critStats(1, own).chance).toBeCloseTo(0.14, 9);
  expect(critStats(1, own).mul).toBeCloseTo(2.4, 9);
  expect(critStats(7, own).mul).toBeCloseTo(3.14, 9);
  expect(isCrit(0, false, () => 0.069, own)).toBe(true);
  expect(isCrit(0, false, () => 0.07, own)).toBe(false);
});

test('вогняний жезл з +14: 7% / +150%, разом із горінням на босах', () => {
  expect(weaponCrit('fire', 13)).toBeNull();
  expect(weaponCrit('fire', 14)).toEqual({ chance: 0.07, bonus: 1.5 });
  expect(weaponPerks('fire').at(-1).text).toMatch(/горіння на босах.*; 7% шанс на \+150% шкоди/);
});

test('дробовик з +14: 7% / +140%, разом із дуплетом', () => {
  expect(weaponCrit('shotgun', 14)).toEqual({ chance: 0.07, bonus: 1.4 });
  expect(weaponPerks('shotgun').at(-1).text).toMatch(/дуплет.*; 7% шанс на \+140% шкоди/);
});

test('сокира: хвиля, кровожерність, друга міні-сокира, крит', () => {
  const A = BALANCE.weaponUpgrades.axe;
  expect(A).toMatchObject({ waveAt: 8, waveEvery: 4, bloodAt: 10, bloodCdMs: 35000, twinMiniAt: 12 });
  expect(weaponCrit('axe', 13)).toBeNull();
  expect(weaponCrit('axe', 14)).toEqual({ chance: 0.07, bonus: 1.5 });
});

test('жезл блискавки з +14: кульова блискавка кожен 6-й розряд, помірна', () => {
  const A = BALANCE.weaponUpgrades.lightning;
  expect(leavesBall(13, 6)).toBe(false);
  expect([1, 5, 6, 7, 12].map((n) => leavesBall(14, n))).toEqual([false, false, true, false, true]);
  // внесок не більший за ~15% навіть проти однієї цілі (розряд + громовідвід)
  const perCycle = Math.floor(A.ballMs / A.ballTickMs) * A.ballMul;
  expect(perCycle / (A.ballEvery * (1 + A.rodMul))).toBeLessThan(0.15);
});
