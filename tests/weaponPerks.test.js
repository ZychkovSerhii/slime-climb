import { describe, expect, test } from 'vitest';
import { BALANCE } from '../src/config/balance.js';
import { PERKS_PER_WEAPON, weaponPerks } from '../src/systems/CardText.js';
import { axeHeavy, miniAxeCount, shotgunCloseMul, shotgunDouble, shotgunIgnites } from '../src/systems/Weapons.js';

// контент-18: у кожної зброї рівно 5 здібностей. Зброя, якій ще не додали нові, — у PENDING (задачі 2–4 скорочують, задача 4 видаляє).
const PENDING = ['fire', 'boomerang', 'chakra', 'lightning', 'acid'];

describe('контент-18: сторож «5 здібностей»', () => {
  test('PERKS_PER_WEAPON = 5', () => expect(PERKS_PER_WEAPON).toBe(5));
  for (const id of Object.keys(BALANCE.weapons)) {
    const run = PENDING.includes(id) ? test.skip : test;
    run(`${id}: рівно PERKS_PER_WEAPON здібностей, at різні й цілі > 0`, () => {
      const perks = weaponPerks(id);
      expect(perks.length).toBe(PERKS_PER_WEAPON);
      const ats = perks.map((p) => p.at);
      expect(new Set(ats).size).toBe(ats.length);
      for (const at of ats) {
        expect(Number.isInteger(at)).toBe(true);
        expect(at).toBeGreaterThan(0);
      }
    });
  }
  test('старі здібності сокири й дробовика на місці', () => {
    expect(weaponPerks('axe').map((p) => p.at)).toEqual(expect.arrayContaining([5, 9, 12]));
    expect(weaponPerks('shotgun').map((p) => p.at)).toEqual(expect.arrayContaining([5, 8]));
    expect(weaponPerks('axe').map((p) => p.at)).toEqual([3, 5, 9, 12, 15]);
    expect(weaponPerks('shotgun').map((p) => p.at)).toEqual([3, 5, 8, 11, 14]);
  });
});

describe('контент-18: сокира', () => {
  test('важкий розмах кожен 4-й з 3-ї прокачки', () => {
    expect(axeHeavy(2, 4)).toBe(false);
    expect(axeHeavy(3, 4)).toBe(true);
    expect(axeHeavy(3, 3)).toBe(false);
    expect(axeHeavy(3, 8)).toBe(true);
  });
  test('друга міні-сокира з 15-ї', () => {
    expect(miniAxeCount('axe', 14)).toBe(1);
    expect(miniAxeCount('axe', 15)).toBe(2);
    expect(miniAxeCount('axe', 4)).toBe(0);
    expect(miniAxeCount('shotgun', 20)).toBe(0);
  });
});

describe('контент-18: дробовик', () => {
  test('упритул', () => {
    expect(shotgunCloseMul(2, 100)).toBe(1);
    expect(shotgunCloseMul(3, 100)).toBe(1.3);
    expect(shotgunCloseMul(3, 200)).toBe(1);
  });
  test('підпал кожної 3-ї кулі з 11-ї', () => {
    expect(shotgunIgnites(10, 3)).toBe(false);
    expect(shotgunIgnites(11, 3)).toBe(true);
    expect(shotgunIgnites(11, 2)).toBe(false);
  });
  test('дуплет кожен 5-й постріл з 14-ї', () => {
    expect(shotgunDouble(13, 5)).toBe(false);
    expect(shotgunDouble(14, 5)).toBe(true);
    expect(shotgunDouble(14, 4)).toBe(false);
  });
});
