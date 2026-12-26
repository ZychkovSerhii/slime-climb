import { describe, expect, test } from 'vitest';
import { BALANCE } from '../src/config/balance.js';
import * as W from '../src/systems/Weapons.js';
import {
  attackDamage,
  axeRadius,
  createFireState,
  inRadius,
  shotgunAngles,
  stepFire,
  weaponJumpMul,
} from '../src/systems/Weapons.js';

/** Скільки атак за ms при постійній цілі, кроком 10 мс. */
function attacksIn(ms, opts) {
  let s = createFireState();
  let n = 0;
  for (let t = 0; t < ms; t += 10) {
    const r = stepFire(s, 10, { hasTarget: true, ...opts });
    s = r.state;
    if (r.fire) n += 1;
  }
  return n;
}

describe('damage', () => {
  test('base shot ×1, axe ×4, shotgun ×1 per pellet; Урон bonus is included', () => {
    expect(attackDamage(null, 3)).toBe(3);
    expect(attackDamage('axe', 1)).toBe(4);
    expect(attackDamage('axe', 4)).toBe(16);
    expect(attackDamage('shotgun', 2)).toBe(2);
    expect(attackDamage('chakra', 2)).toBe(2);
  });
});

describe('fire timing', () => {
  test('base shot: once per fireIntervalMs', () => {
    expect(attacksIn(3000, { main: null, fireIntervalMs: 1000 })).toBe(3);
  });

  test('axe swings 1.5× less often', () => {
    expect(attacksIn(3000, { main: 'axe', fireIntervalMs: 1000 })).toBe(2);
  });

  test('фідбек-17: чакра відкривається за 3 прокачки', () => expect(BALANCE.weapons.chakra.steps).toBe(3));

  test('chakra: burst of 5, then reload ×2', () => {
    const c = BALANCE.weapons.chakra;
    const burstMs = (c.burst - 1) * c.burstGapMs;
    expect(attacksIn(burstMs + 10, { main: 'chakra', fireIntervalMs: 1000 })).toBe(5);
    // 5 у першій черзі, далі перезарядка 2000 мс — нічого
    expect(attacksIn(burstMs + 1990, { main: 'chakra', fireIntervalMs: 1000 })).toBe(5);
    expect(attacksIn(burstMs + 2010, { main: 'chakra', fireIntervalMs: 1000 })).toBe(6);
  });

  test('no target → no attack, but ready immediately when a target appears', () => {
    let r = stepFire(createFireState(), 500, { main: null, fireIntervalMs: 1000, hasTarget: false });
    expect(r.fire).toBe(false);
    r = stepFire(r.state, 10, { main: null, fireIntervalMs: 1000, hasTarget: true });
    expect(r.fire).toBe(true);
  });

  test('chakra burst survives a moment without a target', () => {
    let s = createFireState();
    s = stepFire(s, 10, { main: 'chakra', fireIntervalMs: 1000, hasTarget: true }).state;
    expect(s.burstLeft).toBe(4);
    s = stepFire(s, 500, { main: 'chakra', fireIntervalMs: 1000, hasTarget: false }).state;
    expect(s.burstLeft).toBe(4);
    const r = stepFire(s, 10, { main: 'chakra', fireIntervalMs: 1000, hasTarget: true });
    expect(r.fire).toBe(true);
    expect(r.state.burstLeft).toBe(3);
  });
});

describe('geometry', () => {
  test('axe radius is 1/3 of screen width', () => {
    expect(axeRadius(720)).toBe(240);
  });

  test('inRadius keeps targets inside the circle (border included)', () => {
    const c = { x: 0, y: 0 };
    const t = [{ x: 240, y: 0 }, { x: 169, y: 169 }, { x: 241, y: 0 }, { x: 0, y: -100 }];
    expect(inRadius(c, t, 240)).toEqual([t[0], t[1], t[3]]);
  });

  test('inRadius counts the target size (a big boss is hit by its edge)', () => {
    const boss = { x: 300, y: 0, size: 80 };
    expect(inRadius({ x: 0, y: 0 }, [boss], 240)).toEqual([]);
    expect(inRadius({ x: 0, y: 0 }, [boss], 240, (t) => t.size)).toEqual([boss]);
  });

  test('shotgun: aim and ±25°', () => {
    const [a, b, c] = shotgunAngles(1);
    expect(a).toBe(1);
    expect(b - 1).toBeCloseTo((25 * Math.PI) / 180);
    expect(1 - c).toBeCloseTo((25 * Math.PI) / 180);
  });

  test('chakra jumps 30% faster, others normal', () => {
    expect(weaponJumpMul('chakra')).toBe(1.3);
    expect(weaponJumpMul('axe')).toBe(1);
    expect(weaponJumpMul(null)).toBe(1);
  });
});

describe('weapon upgrades (feedback-2)', () => {
  test('per-weapon damage per upgrade on top of the weapon multiplier', () => {
    expect(W.attackDamage('axe', 1, 0)).toBe(4);
    expect(W.attackDamage('axe', 1, 2)).toBeCloseTo(5.2); // фідбек-10: сокира +0,6 за прокачку
    expect(W.attackDamage('shotgun', 2, 1)).toBeCloseTo(2.35); // патч 2026-12-26: дробовик +0,35 на кулю
    expect(W.attackDamage(null, 2, 3)).toBe(2); // стартовий постріл не прокачується
  });
  test('axe: bigger radius, faster swings, mini axe at 5', () => {
    expect(W.axeRadius(720, 1)).toBeCloseTo(720 / 3 * 1.05);
    expect(W.upgradeIntervalMul('axe', 2)).toBeCloseTo(0.92 ** 2);
    expect(W.hasMiniAxe('axe', 4)).toBe(false);
    expect(W.hasMiniAxe('axe', 5)).toBe(true);
    expect(W.hasMiniAxe('shotgun', 5)).toBe(false);
  });
  test('shotgun: +5% speed, 2 extra pellets from level 5 (фідбек-13)', () => {
    expect(W.upgradeIntervalMul('shotgun', 1)).toBeCloseTo(1 / 1.05);
    expect(W.shotgunAngles(0, 4)).toHaveLength(3);
    expect(W.shotgunAngles(0, 5)).toHaveLength(5);
  });
  test('chakra: +4% speed (фідбек-14), burst 5 +1 per 2 upgrades up to 10', () => {
    expect(W.chakraBurst(0)).toBe(5);
    expect(W.chakraBurst(1)).toBe(5); // фідбек-17: +1 куля кожні 2 прокачки, максимум 10
    expect(W.chakraBurst(2)).toBe(6);
    expect(W.chakraBurst(9)).toBe(9);
    expect(W.chakraBurst(10)).toBe(10);
    expect(W.chakraBurst(30)).toBe(10);
    let st = W.createFireState();
    let shots = 0;
    for (let i = 0; i < 12; i++) {
      const r = W.stepFire(st, 1000, { main: 'chakra', fireIntervalMs: 1000, hasTarget: true, upgrades: 3 });
      st = r.state;
      if (r.fire) shots++;
      if (st.burstLeft === 0) break;
    }
    expect(shots).toBe(6);
    expect(st.cooldownMs).toBeCloseTo(2000 / 1.04 ** 3);
  });
});

describe('етап 10: прокачка без межі, стелі', () => {
  test('радіус сокири ×1,05 за прокачку, не більше половини ширини', () => {
    expect(axeRadius(720, 1)).toBeCloseTo(720 / 3 * 1.05);
    expect(axeRadius(720, 100)).toBe(360);
  });
  test('інтервал атаки від прокачок не падає нижче minFireIntervalMs', () => {
    for (const main of ['axe', 'shotgun', 'chakra']) {
      const r = stepFire(createFireState(), 0, { main: main === 'chakra' ? 'shotgun' : main, fireIntervalMs: 1000, hasTarget: true, upgrades: 200 });
      expect(r.state.cooldownMs).toBeGreaterThanOrEqual(BALANCE.minFireIntervalMs);
    }
    // черга чакри: перезарядка теж зі стелею
    let st = createFireState();
    let last = 0;
    for (let i = 0; i < 20; i++) {
      const r = stepFire({ ...st, cooldownMs: 0 }, 0, { main: 'chakra', fireIntervalMs: 1000, hasTarget: true, upgrades: 200 });
      st = r.state;
      last = Math.max(last, st.cooldownMs);
    }
    expect(last).toBeGreaterThanOrEqual(BALANCE.minFireIntervalMs);
  });
  test('на малих прокачках інтервал — як був', () => {
    const r = stepFire(createFireState(), 0, { main: 'shotgun', fireIntervalMs: 1000, hasTarget: true, upgrades: 2 });
    expect(r.state.cooldownMs).toBeCloseTo(1000 / 1.05 ** 2);
  });
  test('вигляди сокири: 0/3/6/9/12+', () => {
    expect([0, 2, 3, 5, 6, 9, 11, 12, 40].map(W.axeTier)).toEqual([0, 0, 1, 1, 2, 3, 3, 4, 4]);
  });
});

describe('етап 14: нова зброя', async () => {
  const W = await import('../src/systems/Weapons.js');
  const { BALANCE: B } = await import('../src/config/balance.js');
  const U = B.weaponUpgrades;

  test('блискавка: перескоки ростуть на moreAt, оглушення й вибух — зі своїх рівнів', () => {
    expect(W.lightningStats(0)).toEqual({ targets: B.weapons.lightning.targets, overload: false, blast: false });
    expect(W.lightningStats(U.lightning.moreAt[1]).targets).toBe(B.weapons.lightning.targets + 2);
    expect(W.lightningStats(U.lightning.overloadAt).overload).toBe(true);
    expect(W.lightningStats(U.lightning.blastAt).blast).toBe(true);
  });

  test('ланцюг: щоразу найближчий з не вражених, не далі chainPx, без повторів', () => {
    const a = { x: 0, y: 0 };
    const b = { x: 100, y: 0 };
    const c = { x: 180, y: 0 };
    const far = { x: 900, y: 0 };
    expect(W.chainTargets(a, [a, c, b, far], 5, 240)).toEqual([a, b, c]);
    expect(W.chainTargets(a, [a, b, c], 2, 240)).toEqual([a, b]);
  });

  test('баг 2026-11-21: ланцюг не перескакує на вбитих (слизак убив усіх, клон «Я КОЛЯ» б\'є тим самим списком)', () => {
    const a = { x: 0, y: 0 };
    const dead = { x: 50, y: 0, active: false };
    const b = { x: 100, y: 0 };
    expect(W.chainTargets(a, [a, dead, b], 5, 240)).toEqual([a, b]);
  });

  test('баг 2026-11-21: без живої першої цілі ланцюг порожній, а не падає', () => {
    expect(W.chainTargets(null, [{ x: 1, y: 1, active: false }], 3, 240)).toEqual([]);
  });

  test('правка 2026-11-18: основна ціль нової зброї ×1, як дробовик; додаткові — слабше', () => {
    for (const id of ['lightning', 'fire', 'boomerang']) expect(W.attackDamage(id, 10, 0)).toBe(W.attackDamage('shotgun', 10, 0));
    expect(B.weapons.lightning.falloff).toBeLessThan(1);
    expect(W.pierceDamage(10, 0)).toBe(10);
    expect(W.pierceDamage(10, 1)).toBeLessThan(10);
    const burn = W.burnStats(10, U.fire.spreadAt);
    expect(W.spreadBurn(burn).dps).toBeLessThan(burn.dps);
    expect(W.spreadBurn(burn).spread).toBe(true);
    // горіння за секунду лишилось як до правки (×0,6 удару × 2,5)
    expect(W.burnStats(W.attackDamage('fire', 1, 0), 0).dps).toBeCloseTo(0.6 * 2.5, 6);
  });

  test('кожен перескок слабший', () => {
    expect(W.chainDamage(10, 0)).toBe(10);
    expect(W.chainDamage(10, 2)).toBeCloseTo(10 * B.weapons.lightning.falloff ** 2, 6);
  });

  test('вогонь: горіння сильніше й довше з прокачкою; перекидання й вибух — зі своїх рівнів', () => {
    const b0 = W.burnStats(1, 0);
    const b5 = W.burnStats(1, 5);
    expect(b0.dps).toBeCloseTo(B.weapons.fire.burnMul, 6);
    expect(b5.dps).toBeGreaterThan(b0.dps);
    expect(b5.durationMs).toBeGreaterThan(b0.durationMs);
    expect(W.burnStats(1, U.fire.spreadAt).spread).toBe(true);
    expect(W.burnStats(1, U.fire.explodeAt - 1).explode).toBe(false);
    expect(W.burnStats(1, U.fire.explodeAt).explode).toBe(true);
  });

  test('вогонь проти боса не слабший за базовий постріл (горіння + удар за секунду)', () => {
    const F = B.weapons.fire;
    const perSec = F.damageMul / (F.intervalMul * B.fireIntervalMs / 1000) + W.burnStats(F.damageMul).dps;
    expect(perSec).toBeGreaterThan(1.5);
  });

  test('бумеранг: летить rangePx туди і повертається до слизака, де б той не був', () => {
    const R = 300;
    let st = { x: 0, y: 0, angle: 0, travelled: 0, back: false };
    for (let i = 0; i < 100 && !st.back; i++) st = W.stepBoomerang(st, 50, 700, R, { x: 0, y: 0 });
    expect(st.back).toBe(true);
    expect(st.x).toBeCloseTo(R, 6);
    const home = { x: 50, y: 200 }; // слизак перестрибнув
    for (let i = 0; i < 100 && !st.done; i++) st = W.stepBoomerang(st, 50, 700, R, home);
    expect(st.done).toBe(true);
    expect(st).toMatchObject({ x: 50, y: 200 });
  });

  test('фідбек-11: бумеранг доворачує на ціль, що зміщується, і долітає до неї', () => {
    // кинули прямо праворуч, а ціль на 150 px нижче (ворог з'їхав зі світом) — без доворота пролетів би повз
    const target = { x: 300, y: 150 };
    let st = { x: 0, y: 0, angle: 0, travelled: 0, back: false };
    let closest = Infinity;
    for (let i = 0; i < 100 && !st.back; i++) {
      st = W.stepBoomerang(st, 16, 700, 600, { x: 0, y: 0 }, 24, target);
      closest = Math.min(closest, Math.hypot(st.x - target.x, st.y - target.y));
    }
    expect(closest).toBeLessThan(B.weapons.boomerang.hitPx);
    // без цілі — по прямій, як раніше
    let flat = { x: 0, y: 0, angle: 0, travelled: 0, back: false };
    for (let i = 0; i < 100 && !flat.back; i++) flat = W.stepBoomerang(flat, 16, 700, 600, { x: 0, y: 0 });
    expect(flat.y).toBeCloseTo(0, 6);
  });

  test('фідбек-11: ціль бумеранга — найближчий у межах дальності, мертвих і невразливих пропускає', () => {
    const o = { x: 0, y: 0 };
    expect(W.boomerangTarget(o, [{ x: 500, y: 0 }], 439)).toBeNull();
    const near = { x: 100, y: 0 };
    expect(W.boomerangTarget(o, [{ x: 400, y: 0 }, near, { x: 50, y: 0, active: false }, { x: 60, y: 0, invulnerable: true }], 439)).toBe(near);
    expect(W.boomerangTarget(o, [], 439)).toBeNull();
  });

  test('бумеранг: дальність до стелі, два з twinAt, щит з shieldAt', () => {
    expect(W.boomerangStats(0)).toEqual({ rangePx: B.weapons.boomerang.rangePx, count: 1, shield: false, shieldMs: 1500, backMul: 1 });
    expect(W.boomerangStats(999).rangePx).toBe(U.boomerang.rangeMaxPx);
    expect(W.boomerangStats(U.boomerang.twinAt).count).toBe(2);
    expect(W.boomerangStats(U.boomerang.shieldAt).shield).toBe(true);
  });

  test('рикошет дробовика: лише з ricochetAt і слабший за пряме влучання', () => {
    expect(W.shotgunRicochet(U.shotgun.ricochetAt - 1)).toBe(false);
    expect(W.shotgunRicochet(U.shotgun.ricochetAt)).toBe(true);
    expect(U.shotgun.ricochetMul).toBeLessThan(1);
  });

  test('нова зброя стріляє рідше за базу (intervalMul) і швидшає з прокачкою', () => {
    for (const id of ['lightning', 'fire', 'boomerang']) {
      const r = W.stepFire(W.createFireState(), 0, { main: id, fireIntervalMs: 1000, hasTarget: true });
      expect(r.state.cooldownMs).toBe(1000 * B.weapons[id].intervalMul);
      expect(W.upgradeIntervalMul(id, 5)).toBeLessThan(1);
    }
  });
});

describe('фідбек-10', () => {
  const B = BALANCE;
  const it = test;
  const U = B.weaponUpgrades;
  it('блискавка більше не застигає: stunAt прибрано, перевантаження кожен overloadEvery-й розряд', () => {
    expect(U.lightning.stunAt).toBeUndefined();
    expect(W.isOverload(U.lightning.overloadAt - 1, U.lightning.overloadEvery)).toBe(false);
    expect(W.isOverload(U.lightning.overloadAt, U.lightning.overloadEvery)).toBe(true);
    expect(W.isOverload(U.lightning.overloadAt, 1)).toBe(false);
    expect(W.isOverload(U.lightning.overloadAt, 0)).toBe(false);
  });
  it('блискавка: перша ціль лише в межах rangePx', () => {
    const o = { x: 0, y: 0 };
    const near = { x: 0, y: -B.weapons.lightning.rangePx + 1 };
    const far = { x: 0, y: -B.weapons.lightning.rangePx - 1 };
    expect(W.lightningInRange(o, [near, far])).toEqual([near]);
  });
  it('steer доворачує не більше maxRad і зберігає швидкість', () => {
    const r = W.steer(100, 0, 0, 100, Math.PI / 4);
    expect(Math.hypot(r.vx, r.vy)).toBeCloseTo(100);
    expect(Math.atan2(r.vy, r.vx)).toBeCloseTo(Math.PI / 4);
    const full = W.steer(100, 0, 100, 10, Math.PI);
    expect(Math.atan2(full.vy, full.vx)).toBeCloseTo(Math.atan2(10, 100));
  });
  it('чакра: самонаведення з homingAt', () => {
    expect(W.chakraHoming(U.chakra.homingAt - 1)).toBeNull();
    expect(W.chakraHoming(U.chakra.homingAt).degPerSec).toBe(U.chakra.homingDegPerSec);
  });
  it('сокира: хвиля кожен waveEvery-й розмах з waveAt', () => {
    expect(W.axeWave(U.axe.waveAt - 1, U.axe.waveEvery)).toBe(false);
    expect(W.axeWave(U.axe.waveAt, U.axe.waveEvery)).toBe(true);
    expect(W.axeWave(U.axe.waveAt, U.axe.waveEvery + 1)).toBe(false);
  });
  it('кровожерність: +1 життя за bloodKills вбивств, перезарядка, повні життя чекають', () => {
    const A = U.axe;
    const s0 = { kills: 0, lastAt: null };
    expect(W.stepBloodlust(s0, A.bloodAt - 1, 99, 0, true).heal).toBe(false);
    let r = W.stepBloodlust(s0, A.bloodAt, A.bloodKills - 1, 0, true);
    expect(r.heal).toBe(false);
    r = W.stepBloodlust(r.state, A.bloodAt, 1, 1000, true);
    expect(r.heal).toBe(true);
    expect(r.state).toEqual({ kills: 0, lastAt: 1000 });
    r = W.stepBloodlust(r.state, A.bloodAt, A.bloodKills, 1000 + A.bloodCdMs - 1, true);
    expect(r.heal).toBe(false); // перезарядка
    r = W.stepBloodlust(r.state, A.bloodAt, 0, 1000 + A.bloodCdMs, false);
    expect(r.heal).toBe(false); // повні життя — чекає
    r = W.stepBloodlust(r.state, A.bloodAt, 0, 1000 + A.bloodCdMs, true);
    expect(r.heal).toBe(true);
  });
});

describe('фідбек-10: картки прокачки пишуть нову здібність', () => {
  test('кожна здібність зброї з’являється на картці саме тієї прокачки, на якій відкривається', async () => {
    const { cardText, weaponPerks } = await import('../src/systems/CardText.js');
    const { upgradeCard } = await import('../src/systems/Progression.js');
    for (const id of Object.keys(BALANCE.weapons)) {
      for (const p of weaponPerks(id)) {
        const t = cardText(upgradeCard(id), {}, { upgrades: { [id]: p.at - 1 } });
        expect(t.perk).toContain(p.text);
      }
    }
    // між здібностями — підказка, коли наступна
    const t = cardText(upgradeCard('lightning'), {}, { upgrades: { lightning: 0 } });
    expect(t.perk).toBeNull();
    expect(t.hint).toMatch(/\+3/);
    expect(weaponPerks('chakra').map((p) => p.at)).toContain(BALANCE.weaponUpgrades.chakra.homingAt);
    expect(weaponPerks('axe').map((p) => p.at)).toEqual(expect.arrayContaining([5, 9, 12]));
  });
});
