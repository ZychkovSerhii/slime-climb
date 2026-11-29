import { describe, expect, test } from 'vitest';
import { BALANCE } from '../src/config/balance.js';
import { dashSpeed, dashTargetX, plaksiyHpFloor, plaksiyPhase, shotEveryMs, stalactiteBusy, stalactiteSide } from '../src/systems/PlaksiyPlanner.js';

const P = BALANCE.plaksiy;

describe('Плаксій: фази', () => {
  test('p1 до 55%, крик screamMs, далі лють', () => {
    expect(plaksiyPhase(0.6, 0)).toBe('p1');
    expect(plaksiyPhase(P.phases.scream, 0)).toBe('scream');
    expect(plaksiyPhase(0.5, 1000, 1000 + P.scream.ms)).toBe('scream');
    expect(plaksiyPhase(0.5, 1000 + P.scream.ms, 1000 + P.scream.ms)).toBe('rage');
    expect(plaksiyPhase(0.9, 99999, 1000)).toBe('rage'); // не відкочується
  });
  test('HP не падає нижче 55%, поки не закричав', () => {
    expect(plaksiyHpFloor(800, false)).toBeCloseTo(440);
    expect(plaksiyHpFloor(800, true)).toBe(0);
  });
  test('лють: постріли частіше, ривки швидше', () => {
    expect(shotEveryMs(true)).toBeLessThan(shotEveryMs(false));
    expect(dashSpeed(false)).toBe(P.speed);
    expect(dashSpeed(true)).toBeGreaterThan(P.speed);
  });
  test('фідбек-13: HP 1800, швидкість 600; куб — 4 HD-слизаки', () => {
    expect(P.hp).toBe(1800);
    expect(P.speed).toBe(600);
    expect(96 * P.scale).toBe(4 * 48);
  });
});

describe('Плаксій: ривок', () => {
  const cx = 360;
  test('завжди в межах ±rangePx і не ближче minMovePx', () => {
    for (const x of [cx - P.dash.rangePx, cx - 40, cx, cx + 70, cx + P.dash.rangePx]) {
      for (let i = 0; i <= 20; i++) {
        const t = dashTargetX(() => i / 20.0001, x, cx);
        expect(t).toBeGreaterThanOrEqual(cx - P.dash.rangePx - 1e-6);
        expect(t).toBeLessThanOrEqual(cx + P.dash.rangePx + 1e-6);
        expect(Math.abs(t - x)).toBeGreaterThanOrEqual(P.dash.minMovePx - 1e-6);
      }
    }
  });
  test('куб у ривку не заходить у стіни', () => {
    const half = (P.bodyW / 2);
    expect(cx - P.dash.rangePx - half).toBeGreaterThan(BALANCE.wallWidth);
    expect(cx + P.dash.rangePx + half).toBeLessThan(720 - BALANCE.wallWidth);
  });
});

describe('Плаксій: сталактити — одна стіна завжди вільна', () => {
  const free = { left: false, right: false };
  test('обидві вільні — над стіною гравця з ownWallChance', () => {
    expect(stalactiteSide(() => 0, 'left', free)).toBe('left');
    expect(stalactiteSide(() => 0.99, 'left', free)).toBe('right');
  });
  test('одна зайнята — серія над нею ж до streak, далі чекає; обидві — нічого (НІКОЛИ дві стіни разом)', () => {
    for (const r of [0, 0.5, 0.99]) {
      for (const ps of ['left', 'right']) {
        expect(stalactiteSide(() => r, ps, { left: false, right: true }, 1)).toBe('right');
        expect(stalactiteSide(() => r, ps, { left: true, right: false }, 1)).toBe('left');
        expect(stalactiteSide(() => r, ps, { left: true, right: false }, P.scream.streak)).toBe(null);
        expect(stalactiteSide(() => r, ps, { left: true, right: true }, 0)).toBe(null);
      }
    }
  });
  test('камінь тримає стіну, поки не пролетів гравця', () => {
    expect(stalactiteBusy(null, 900)).toBe(false);
    expect(stalactiteBusy({ warning: true }, 900)).toBe(true);
    expect(stalactiteBusy({ active: true, y: 100 }, 900)).toBe(true);
    expect(stalactiteBusy({ active: true, y: 900 + P.scream.passPx + 1 }, 900)).toBe(false);
    expect(stalactiteBusy({ active: false, y: 100 }, 900)).toBe(false);
    expect(stalactiteBusy([{ active: false, y: 100 }, { warning: true }], 900)).toBe(true);
    expect(stalactiteBusy([], 900)).toBe(false);
  });
  test('камінь встигає: від тріщини до гравця більше за стрибок (380 мс)', () => {
    const toPlayer = P.scream.warnMs + (1280 * BALANCE.playerYRatio / P.scream.fallSpeed) * 1000;
    expect(toPlayer).toBeGreaterThan(1000);
  });
});
