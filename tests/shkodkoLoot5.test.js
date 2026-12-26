import { describe, expect, test } from 'vitest';
import { bellExtraSteps, bellGiftMul, bellXp, elfBounceTarget, ribbonReady, ribbonXp } from '../src/systems/ShkodkoLoot.js';
import { BALANCE } from '../src/config/balance.js';

const K = BALANCE.shkodkoLoot;
const e = (x, y, extra = {}) => ({ x, y, active: true, hp: 10, ...extra });

describe('трофеї-5 Шкодька: числа', () => {
  test('нові картки читаються з BALANCE.shkodkoLoot', () => {
    expect(K.elfHelper.everyMs).toBeGreaterThan(0);
    expect(K.ribbon.bombs).toBeGreaterThan(0);
    expect(K.bell.giftEveryMul).toBeLessThan(1);
  });
});

describe('«Ельф-підмайстер»: відскок цукерки', () => {
  const hit = e(100, 100);
  test('найближчий інший ворог у межах bouncePx', () => {
    const near = e(150, 100);
    const far = e(250, 100);
    expect(elfBounceTarget(hit, [hit, far, near], 160)).toBe(near);
  });
  test('сама ціль не відскакує сама в себе', () => {
    expect(elfBounceTarget(hit, [hit], 160)).toBeNull();
  });
  test('за межами bouncePx — немає відскоку; рівно на межі — є', () => {
    expect(elfBounceTarget(hit, [hit, e(300, 100)], 160)).toBeNull();
    const edge = e(260, 100);
    expect(elfBounceTarget(hit, [hit, edge], 160)).toBe(edge);
  });
  test('мертвих і неактивних пропускає', () => {
    const dead = e(120, 100, { hp: 0 });
    const gone = e(110, 100, { active: false });
    const ok = e(200, 100);
    expect(elfBounceTarget(hit, [hit, dead, gone, ok], 160)).toBe(ok);
  });
  test('порожній список — null', () => {
    expect(elfBounceTarget(hit, [], 160)).toBeNull();
  });
});

describe('«Стрічка-пастка»: кулдаун', () => {
  test('першого разу готова', () => {
    expect(ribbonReady(null, 0, 8000)).toBe(true);
  });
  test('до cdMs — ні, рівно через cdMs — так', () => {
    expect(ribbonReady(1000, 8999, 8000)).toBe(false);
    expect(ribbonReady(1000, 9000, 8000)).toBe(true);
  });
});

describe('«Дзвіночок»', () => {
  test('без картки — нічого не міняється', () => {
    expect(bellGiftMul([])).toBe(1);
    expect(bellExtraSteps([])).toBe(0);
  });
  test('з карткою — інтервал × giftEveryMul і +extraSteps', () => {
    expect(bellGiftMul(['bell'])).toBe(K.bell.giftEveryMul);
    expect(bellExtraSteps(['sack', 'bell'])).toBe(K.bell.extraSteps);
  });
});

describe('патч 2026-12-21: «Дзвіночок» дає ще 10% рівня досвіду за подарунок', () => {
  test('без картки — 0, з карткою — 10% рівня, не менше 1', () => {
    expect(K.bell.xpShare).toBe(0.1);
    expect(bellXp([], 200)).toBe(0);
    expect(bellXp(['bell'], 200)).toBe(20);
    expect(bellXp(['bell'], 3)).toBe(1);
  });
});

test('патч 2026-12-26, «Стрічка-пастка»: втрачене життя — 10% рівня досвіду, щонайменше 1', () => {
  expect(ribbonXp(200)).toBe(20);
  expect(ribbonXp(3)).toBe(1);
});
