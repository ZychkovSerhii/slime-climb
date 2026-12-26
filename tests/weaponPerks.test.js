import { describe, expect, test } from 'vitest';
import { BALANCE } from '../src/config/balance.js';
import { PERKS_EXCEPT, PERKS_PER_WEAPON, weaponPerks } from '../src/systems/CardText.js';
import { applyBurn } from '../src/systems/Skills.js';
import { acidBig, acidPoison, acidStats, withAcidPoison, chakraCanParry, slowMul, splashDamage, axeHeavy, boomerangStats, burnStats, chakraParry, chakraPierceLast, chakraReloadMul, chakraSplit, fireBall, lightningRodHits, stepFire, upgradeIntervalMul, miniAxeCount, shotgunCloseMul, shotgunDouble, shotgunIgnites } from '../src/systems/Weapons.js';

// контент-18: у кожної зброї рівно 5 здібностей.

describe('контент-18: сторож «5 здібностей»', () => {
  test('PERKS_PER_WEAPON = 5', () => expect(PERKS_PER_WEAPON).toBe(5));
  for (const id of Object.keys(BALANCE.weapons)) {
    test(`${id}: рівно PERKS_PER_WEAPON здібностей, at різні й цілі > 0`, () => {
      const perks = weaponPerks(id);
      expect(perks.length).toBe(PERKS_EXCEPT[id] ?? PERKS_PER_WEAPON);
      const ats = perks.map((p) => p.at);
      expect(new Set(ats).size).toBe(ats.length);
      for (const at of ats) {
        expect(Number.isInteger(at)).toBe(true);
        expect(at).toBeGreaterThan(0);
      }
    });
  }
  test('старі здібності сокири й дробовика на місці', () => {
    expect(weaponPerks('axe').map((p) => p.at)).toEqual(expect.arrayContaining([5, 8, 10]));
    expect(weaponPerks('shotgun').map((p) => p.at)).toEqual(expect.arrayContaining([5, 8]));
    expect(weaponPerks('axe').map((p) => p.at)).toEqual([3, 5, 8, 10, 12, 14]);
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
  test('друга міні-сокира з 12-ї (патч 2026-12-26b)', () => {
    expect(miniAxeCount('axe', 11)).toBe(1);
    expect(miniAxeCount('axe', 12)).toBe(2);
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

describe('контент-18: вогонь', () => {
  test('перки 4/6/8/11/14', () => expect(weaponPerks('fire').map((p) => p.at)).toEqual([4, 6, 8, 11, 14]));
  test('стаки горіння з 6-ї', () => {
    expect(burnStats(1, 5).stacks).toBe(1);
    expect(burnStats(1, 6).stacks).toBe(2);
  });
  test('горіння на босі ×1,5 з 14-ї', () => {
    expect(burnStats(1, 14, true).dps).toBe(burnStats(1, 14).dps * 1.5);
    expect(burnStats(1, 13, true).dps).toBe(burnStats(1, 13).dps);
  });
  test('повторне влучання додає другий стак (до 2×dps), третє не росте', () => {
    const b = burnStats(1, 6);
    const one = applyBurn(null, b, 0);
    const two = applyBurn(one, b, 500);
    const three = applyBurn(two, b, 900);
    expect(one.dps).toBeCloseTo(b.dps, 9);
    expect(two.dps).toBeCloseTo(2 * b.dps, 9);
    expect(three.dps).toBeCloseTo(2 * b.dps, 9);
    expect(two.nextTickAt).toBe(one.nextTickAt);
  });
  test('без стаків повторне влучання лише оновлює', () => {
    const b = burnStats(1, 5);
    expect(applyBurn(applyBurn(null, b, 0), b, 500).dps).toBeCloseTo(b.dps, 9);
  });
  test('бос: applyBurn множить на bossMul', () => {
    const b = burnStats(1, 14);
    expect(applyBurn(null, b, 0, true).dps).toBeCloseTo(b.dps * 1.5, 9);
    expect(applyBurn(null, b, 0, false).dps).toBeCloseTo(b.dps, 9);
  });
  test('куля-вибух кожен 4-й з 11-ї', () => {
    expect(fireBall(10, 4)).toBe(false);
    expect(fireBall(11, 4)).toBe(true);
    expect(fireBall(11, 3)).toBe(false);
  });
});

describe('контент-18: бумеранг', () => {
  test('перки 4/6/8/11/14', () => expect(weaponPerks('boomerang').map((p) => p.at)).toEqual([4, 6, 8, 11, 14]));
  test('кількість 1/2/3', () => {
    expect(boomerangStats(3).count).toBe(1);
    expect(boomerangStats(10).count).toBe(2);
    expect(boomerangStats(11).count).toBe(3);
  });
  test('щит довшає з 14-ї', () => {
    expect(boomerangStats(13).shieldMs).toBe(1500);
    expect(boomerangStats(14).shieldMs).toBe(3000);
  });
  test('зворотний шлях ×1,3 з 6-ї', () => {
    expect(boomerangStats(5).backMul).toBe(1);
    expect(boomerangStats(6).backMul).toBe(1.3);
  });
});

describe('контент-18: чакра', () => {
  test('перки 3/5/8/11/14', () => expect(weaponPerks('chakra').map((p) => p.at)).toEqual([3, 5, 8, 11, 14]));
  test('розкол кожна 5-а куля з 3-ї', () => {
    expect(chakraSplit(2, 5)).toBe(false);
    expect(chakraSplit(3, 5)).toBe(true);
    expect(chakraSplit(3, 4)).toBe(false);
    expect(chakraSplit(3, 10)).toBe(true);
  });
  test('парирування з 8-ї', () => {
    expect(chakraParry(7)).toBe(false);
    expect(chakraParry(8)).toBe(true);
  });
  test('пробій останньої кулі з 11-ї', () => {
    expect(chakraPierceLast(10)).toBe(false);
    expect(chakraPierceLast(11)).toBe(true);
  });
  test('перезарядка ×0,9 з 14-ї', () => {
    expect(chakraReloadMul(13)).toBe(1);
    expect(chakraReloadMul(14)).toBe(0.9);
  });
  test('stepFire: перезарядка після черги ×0,9 з 14-ї', () => {
    const end = (up) => stepFire({ cooldownMs: 0, burstLeft: 1 }, 16, { main: 'chakra', fireIntervalMs: 1000, hasTarget: true, upgrades: up }).state.cooldownMs;
    expect(end(14)).toBeCloseTo(1000 * 2 * 0.9 * upgradeIntervalMul('chakra', 14), 6);
    expect(end(13)).toBeCloseTo(1000 * 2 * upgradeIntervalMul('chakra', 13), 6);
  });
});

describe('контент-18: блискавка', () => {
  test('перки 3/5/6/9/12/14', () => expect(weaponPerks('lightning').map((p) => p.at)).toEqual([3, 5, 6, 9, 12, 14]));
  test('громовідвід: другий удар лише по одній цілі з 12-ї', () => {
    expect(lightningRodHits(11, 1)).toBe(0);
    expect(lightningRodHits(12, 1)).toBe(1);
    expect(lightningRodHits(12, 2)).toBe(0);
    expect(lightningRodHits(12, 0)).toBe(0);
  });
});

describe('контент-18: кислотний плювач', () => {
  const W = BALANCE.weapons.acid;
  const A = BALANCE.weaponUpgrades.acid;
  // патч 2026-12-21: «бризки ширші» (3) замінив яд (2)
  test('перки 2/5/8/11/14', () => expect(weaponPerks('acid').map((p) => p.at)).toEqual([2, 5, 8, 11, 14]));
  test('радіус бризок: база, ×1,04^n, стеля 120 (без ×1,3 — патч 2026-12-21)', () => {
    expect(acidStats(0).splashPx).toBe(70);
    expect(acidStats(3).splashPx).toBeCloseTo(70 * 1.04 ** 3, 6);
    expect(acidStats(2).splashPx).toBeCloseTo(70 * 1.04 ** 2, 6);
    expect(acidStats(20).splashPx).toBe(120);
  });
  test('дві краплі з 8-ї, калюжа з 5-ї, липкість з 11-ї', () => {
    expect(acidStats(7).count).toBe(1);
    expect(acidStats(8).count).toBe(2);
    expect(acidStats(4).puddle).toBe(false);
    expect(acidStats(5).puddle).toBe(true);
    expect(acidStats(10).sticky).toBe(false);
    expect(acidStats(11).sticky).toBe(true);
  });
  test('велика крапля кожна 4-а з 14-ї', () => {
    expect(acidBig(13, 4)).toBe(false);
    expect(acidBig(14, 4)).toBe(true);
    expect(acidBig(14, 3)).toBe(false);
    expect(acidBig(14, 8)).toBe(true);
  });
  test('бризки — половина шкоди', () => expect(splashDamage(10)).toBe(10 * W.splashMul));
  test('числа з брифу; патч 2026-12-21: атака як у стандартної', () => {
    expect(W.intervalMul).toBe(1);
    expect(W.speed).toBe(BALANCE.projectileSpeed);
    expect(A.puddleBossMul).toBe(0.5);
  });
  test('патч 2026-12-21: яд з +2 — −15% і 1 шкоди/с на 2 с, далі −1% і +0,25 за прокачку', () => {
    expect(acidPoison(0)).toBe(null);
    expect(acidPoison(1)).toBe(null);
    expect(acidPoison(2)).toEqual({ slow: 0.15, dps: 1, durationMs: 2000 });
    const p6 = acidPoison(6);
    expect(p6.slow).toBeCloseTo(0.19, 9);
    expect(p6.dps).toBeCloseTo(2, 9);
    expect(acidPoison(100).slow).toBe(A.poison.slowMax);
  });
  test('патч 2026-12-21: яд складається з ефектами влучання', () => {
    const p = acidPoison(2);
    expect(withAcidPoison(null, null)).toBe(null);
    const alone = withAcidPoison(null, p);
    expect(alone.slow.factor).toBeCloseTo(0.85, 9);
    expect(alone.dot).toEqual({ dps: 1, durationMs: 2000 });
    expect(alone.poison).toEqual({ durationMs: 2000 });
    const ice = { slow: { factor: 0.8, bossFactor: 0.95, durationMs: 1500, ice: true }, dot: { dps: 2, durationMs: 1500 }, poison: null };
    const both = withAcidPoison(ice, p);
    expect(both.slow.factor).toBeCloseTo(0.68, 9);
    expect(both.slow.bossFactor).toBeCloseTo(0.8075, 9);
    expect(both.slow.ice).toBe(true);
    expect(both.slow.durationMs).toBe(2000);
    expect(both.dot.dps).toBe(3);
  });
});

describe('контент-18: спільна стеля сповільнення', () => {
  test('добуток, але не нижче 0,5', () => {
    expect(slowMul(0.8, 0.65, 0.8)).toBe(0.5);
    expect(slowMul(0.8, 0.9)).toBeCloseTo(0.72, 6);
    expect(slowMul(0.8)).toBe(0.8);
    expect(slowMul()).toBe(1);
  });
});

describe('контент-18: парирування чакри не чіпає атак босів', () => {
  test('снаряд з bossAttack не збивається', () => {
    expect(chakraCanParry({ bossAttack: true })).toBe(false);
    expect(chakraCanParry({})).toBe(true);
  });
});
