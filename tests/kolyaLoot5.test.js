// Трофеї-5: чиста логіка нових карток Колі (shell, spear, hatch).
import { describe, expect, test } from 'vitest';
import { BALANCE } from '../src/config/balance.js';
import { hatchAllowed, hatchRolls, hatchTarget, hungryPrey, isEnemyShot, shellAbsorb, shellReady, spearVictims } from '../src/systems/KolyaLoot.js';

const K = BALANCE.kolyaLoot;
const en = (x, y, extra = {}) => ({ x, y, active: true, hp: 5, ...extra });

describe('Мушля Колі', () => {
  test('снаряд — лише об\'єкт з позначкою ворожого снаряда', () => {
    expect(isEnemyShot({ isEnemyShot: true })).toBe(true);
    expect(isEnemyShot({ type: 'slug' })).toBe(false); // дотик ворога
    expect(isEnemyShot({ burns: true })).toBe(false); // шип/лава
    expect(isEnemyShot('lavaBearTrail')).toBe(false); // рядкове джерело (смуги, бомби)
    expect(isEnemyShot(null)).toBe(false);
  });
  test('заряджена на старті, після поглинання — на rechargeMs', () => {
    const s0 = null;
    expect(shellReady(s0, 0)).toBe(true);
    const s1 = shellAbsorb(s0, 1000, K.shell.rechargeMs);
    expect(shellReady(s1, 1000)).toBe(false);
    expect(shellReady(s1, 1000 + K.shell.rechargeMs - 1)).toBe(false);
    expect(shellReady(s1, 1000 + K.shell.rechargeMs)).toBe(true);
  });
});

describe('Бамбуковий спис', () => {
  const p = { x: 200, y: 600 };
  test('б\'є лише вище за гравця й у смузі widthPx', () => {
    const half = K.spear.widthPx / 2;
    const inLane = en(200 + half, 300);
    const outLane = en(200 + half + 1, 300);
    const below = en(200, 700);
    const v = spearVictims(p, [inLane, outLane, below, en(180, 100)], K.spear.widthPx);
    expect(v).toHaveLength(2);
    expect(v).toContain(inLane);
    expect(v).not.toContain(outLane);
    expect(v).not.toContain(below);
  });
  test('мертвих і неактивних пропускає, кожного ворога один раз', () => {
    const a = en(200, 300);
    const v = spearVictims(p, [a, a, en(200, 200, { hp: 0 }), en(200, 100, { active: false })], K.spear.widthPx);
    expect(v).toEqual([a]);
  });
});

describe('Виводок', () => {
  test('шанс лише для звичайних ворогів', () => {
    expect(hatchRolls({ isBoss: true }, () => 0, 0.25)).toBe(false);
    expect(hatchRolls({ isBoss: false }, () => 0.24, 0.25)).toBe(true);
    expect(hatchRolls({ isBoss: false }, () => 0.25, 0.25)).toBe(false);
  });
  test('ліміт живих личинок тримає ланцюг', () => {
    expect(hatchAllowed(0, K.hatch.maxAlive)).toBe(true);
    expect(hatchAllowed(K.hatch.maxAlive - 1, K.hatch.maxAlive)).toBe(true);
    expect(hatchAllowed(K.hatch.maxAlive, K.hatch.maxAlive)).toBe(false);
  });
  test('ланцюг: навіть коли кожна смерть вилуплює, живих ≤ maxAlive', () => {
    let alive = 0;
    let peak = 0;
    for (let i = 0; i < 100; i++) {
      if (hatchRolls({ isBoss: false }, () => 0, 1) && hatchAllowed(alive, K.hatch.maxAlive)) alive += 1;
      peak = Math.max(peak, alive);
      if (i % 5 === 4) alive -= 1; // личинка влучила
    }
    expect(peak).toBeLessThanOrEqual(K.hatch.maxAlive);
  });
  test('ціль — найближчий живий, крім того, що щойно помер', () => {
    const dead = en(100, 100);
    const near = en(130, 100);
    const far = en(400, 100);
    expect(hatchTarget({ x: 100, y: 100 }, [dead, far, near], dead)).toBe(near);
    expect(hatchTarget({ x: 100, y: 100 }, [dead], dead)).toBe(null);
    expect(hatchTarget({ x: 100, y: 100 }, [en(110, 100, { hp: 0 }), far], null)).toBe(far);
  });
});

describe('патч 2026-12-21: «Голодний Коля»', () => {
  const mob = (extra = {}) => ({ type: 'lion', isBoss: false, active: true, hp: 5, takeHit() {}, ...extra });
  test('кд 30 с', () => expect(K.shell.rechargeMs).toBe(30000));
  test('їсть снаряд і звичайного моба', () => {
    expect(hungryPrey({ isEnemyShot: true })).toBe('shot');
    expect(hungryPrey(mob())).toBe('mob');
  });
  test('не їсть боса, частини атак босів, мертвих, шипи й лаву', () => {
    expect(hungryPrey(mob({ isBoss: true }))).toBe(null);
    expect(hungryPrey(mob({ type: 'wagon' }))).toBe(null);
    expect(hungryPrey(mob({ type: 'bearAura' }))).toBe(null);
    expect(hungryPrey(mob({ hp: 0 }))).toBe(null);
    expect(hungryPrey(mob({ active: false }))).toBe(null);
    expect(hungryPrey(null)).toBe(null);
    expect(hungryPrey('spike')).toBe(null);
    expect(hungryPrey({ burns: true })).toBe(null); // лава: без takeHit
  });
});
