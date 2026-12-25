import { describe, expect, test } from 'vitest';
import { BALANCE } from '../src/config/balance.js';
import {
  afterPartDeath, createLungeClock, eatHeal, endLunge, fanAngles, kolyaBounds, kolyaHpFloor, kolyaMode, kolyaPhase,
  snakePos, splitHp, spitterTarget, spitterY, tryLunge,
} from '../src/systems/KolyaPlanner.js';
import { bossHp } from '../src/systems/Cycle.js';

const K = BALANCE.kolya;

describe('Коля: фази й пороги', () => {
  test('фідбек-14: Шкодько 210, Коля 550, Казан 800 (рішення користувача; Казан товстіший за Колю)', () => {
    expect(BALANCE.shkodko.hp).toBe(210);
    expect(K.hp).toBe(550); // фідбек-14: було 600
    expect(BALANCE.kazan.hp).toBe(800);
    expect(BALANCE.boss.hp).toBeLessThan(BALANCE.shkodko.hp);
    expect(BALANCE.bearBoss.hp).toBeLessThan(BALANCE.shkodko.hp); // міні-бос слабший за головного
  });

  test('народження на 80%, поділ на 40%; фази не відкочуються', () => {
    expect(kolyaPhase(0.9, { born: false, split: false })).toBe('p1');
    expect(kolyaPhase(0.8, { born: false, split: false })).toBe('birth');
    expect(kolyaPhase(0.95, { born: true, split: false })).toBe('p2'); // підлікувався — все одно фаза 2
    expect(kolyaPhase(0.4, { born: true, split: false })).toBe('split');
    expect(kolyaPhase(0.1, { born: true, split: true })).toBe('parts');
  });

  test('сильний удар не перескакує подію: HP тримається на порозі', () => {
    expect(kolyaHpFloor(110, { born: false, split: false })).toBe(88);
    expect(kolyaHpFloor(110, { born: true, split: false })).toBe(44);
    expect(kolyaHpFloor(110, { born: true, split: true })).toBe(0);
  });

  test('поділ: сума збережена, уламки рівні (±1), кожен ≥ 1', () => {
    expect(splitHp(44)).toEqual([15, 15, 14]);
    expect(splitHp(44).reduce((a, b) => a + b)).toBe(44);
    expect(splitHp(2)).toEqual([1, 1, 1]);
    expect(splitHp(59, 3)).toEqual([20, 20, 19]);
  });

  test('з\'їдання лікує до 15% від maxHp кола, але не зменшує HP', () => {
    expect(eatHeal(3, 110)).toBe(17);
    expect(eatHeal(3, K.hp)).toBe(83); // 15% від 550
    expect(eatHeal(3, bossHp(110, 1))).toBe(Math.round(0.15 * bossHp(110, 1)));
    expect(eatHeal(30, 110)).toBe(30);
  });

  test('після смерті уламків: лишився один — з\'їдання, нікого — бос мертвий, з\'їдання раз', () => {
    expect(afterPartDeath(2, false)).toBe('none');
    expect(afterPartDeath(1, false)).toBe('eat'); // зокрема коли двоє загинули в одному кадрі
    expect(afterPartDeath(0, false)).toBe('dead'); // усі троє в одному кадрі
    expect(afterPartDeath(0, true)).toBe('dead');
    expect(afterPartDeath(1, true)).toBe('none');
  });

  test('режими: ривки частішають, лють найшвидша', () => {
    const p1 = kolyaMode('p1');
    const p2 = kolyaMode('p2');
    const part = kolyaMode('part');
    const rage = kolyaMode('rage');
    expect(p1.spitEveryMs).toBe(0);
    expect(p2.lungeEveryMs).toBeLessThan(p1.lungeEveryMs);
    expect(part.speedMul).toBe(K.split.speedMul);
    expect(rage.lungeEveryMs).toBe(K.rage.lungeEveryMs);
    expect(rage.fan).toBe(3);
  });
});

describe('Коля: рух і атаки', () => {
  const b = kolyaBounds(720, 72, 896);

  test('зона: між стінами й вище за гравця', () => {
    expect(b.minX).toBe(BALANCE.wallWidth + 72);
    expect(b.maxX).toBe(720 - BALANCE.wallWidth - 72);
    expect(b.maxY).toBe(896 - K.zone.bottomGap);
  });

  test('змійка не виходить за зону', () => {
    for (let t = 0; t < 20000; t += 137) {
      const p = snakePos(t, b);
      expect(p.x).toBeGreaterThanOrEqual(b.minX - 1e-6);
      expect(p.x).toBeLessThanOrEqual(b.maxX + 1e-6);
      expect(p.y).toBeGreaterThanOrEqual(b.minY - 1e-6);
      expect(p.y).toBeLessThanOrEqual(b.maxY + 1e-6);
    }
  });

  test('ривки по черзі: поки один телеграфує чи летить, інший чекає; між ними пауза gapMs', () => {
    let c = createLungeClock();
    let r = tryLunge(c, 1000);
    expect(r.go).toBe(true);
    c = r.clock;
    expect(tryLunge(c, 1000).go).toBe(false); // той самий кадр — другий уламок
    expect(tryLunge(c, 5000).go).toBe(false); // перший ще в ривку
    c = endLunge(c, 5000);
    expect(tryLunge(c, 5000 + K.lunge.gapMs - 1).go).toBe(false);
    expect(tryLunge(c, 5000 + K.lunge.gapMs).go).toBe(true);
  });

  test('віяло симетричне навколо прицілу', () => {
    const a = fanAngles(0, 3, 15);
    expect(a).toHaveLength(3);
    expect(a[1]).toBe(0);
    expect(a[0]).toBeCloseTo(-a[2]);
    expect(fanAngles(1, 1, 15)).toEqual([1]);
  });

  test('патч 2026-12-25: личинка-стрілець повзає у верхніх 20% екрана від стіни до стіни', () => {
    for (const k of [0, 0.5, 1]) {
      expect(spitterY(1280, k)).toBeGreaterThan(0);
      expect(spitterY(1280, k)).toBeLessThanOrEqual(1280 * 0.2);
    }
    const y = spitterY(1280, 0.5);
    expect(spitterTarget({ x: 300 }, 1, y, b)).toEqual({ x: b.maxX, y, dir: 1 });
    expect(spitterTarget({ x: b.maxX }, 1, y, b)).toEqual({ x: b.minX, y, dir: -1 });
    expect(spitterTarget({ x: b.minX }, -1, y, b)).toEqual({ x: b.maxX, y, dir: 1 });
    expect(BALANCE.enemies.slugSpitter.hp).toBe(63);
  });
});
