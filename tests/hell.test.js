import { describe, expect, test } from 'vitest';
import { BALANCE } from '../src/config/balance.js';
import { hellEnded, lavaPulse, pigGroupSize, pigRageDir, pigShouldSwing, portalDue, spiritHoverPoint, spiritMayFire } from '../src/systems/Hell.js';
import { BIOME_TYPES, createSpawnState } from '../src/systems/Spawner.js';

const E = BALANCE.enemies;

describe('пекло: числа ТЗ', () => {
  test('свинорил 30 HP, 200 → 700; вогняний дух 30 HP, 500, 3 кулі, стоїть 1 с', () => {
    expect(E.pigZombie).toMatchObject({ hp: 30, speed: 200, rageSpeed: 700, groupMin: 1, groupMax: 4 });
    expect(E.fireSpirit).toMatchObject({ hp: 30, speed: 500, volley: 3, standMs: 1000 });
    // усі 3 кулі встигають вилетіти, поки дух стоїть
    expect((E.fireSpirit.volley - 1) * E.fireSpirit.volleyGapMs).toBeLessThan(E.fireSpirit.standMs);
  });

  test('лава вища за шип, але хітбокс шипа (правила проміжків чесні)', () => {
    expect(BALANCE.hell.lava.visualPx).toBeGreaterThan(BALANCE.spikeHeight);
  });

  test('розклад пекла: лише свинорил і дух', () => {
    expect(BIOME_TYPES.hell).toEqual(['pigZombie', 'fireSpirit']);
    const s = createSpawnState('hell', 100);
    expect(s.nextAt).toEqual({ pigZombie: 100 + BALANCE.hell.from.pigZombie, fireSpirit: 100 + BALANCE.hell.from.fireSpirit });
  });
});

describe('свинорил', () => {
  test('група 1–4', () => {
    expect(pigGroupSize(() => 0)).toBe(1);
    expect(pigGroupSize(() => 0.999)).toBe(4);
    const seen = new Set();
    for (let i = 0; i < 40; i++) seen.add(pigGroupSize(() => i / 40));
    expect([...seen].sort()).toEqual([1, 2, 3, 4]);
  });

  test('меч — лише на тій самій стіні, поруч і не в стрибку', () => {
    const base = { pigSide: 'left', playerSide: 'left', pigY: 900, playerY: 900 + E.pigZombie.reachPx, airborne: false };
    expect(pigShouldSwing(base)).toBe(true);
    expect(pigShouldSwing({ ...base, playerSide: 'right' })).toBe(false);
    expect(pigShouldSwing({ ...base, airborne: true })).toBe(false);
    expect(pigShouldSwing({ ...base, playerY: 900 + E.pigZombie.reachPx + 1 })).toBe(false);
  });

  test('лють: ривок до висоти гравця', () => {
    expect(pigRageDir(100, 900)).toBe(1);
    expect(pigRageDir(1000, 900)).toBe(-1);
  });
});

describe('вогняний дух', () => {
  test('точка зависання — у проході й у верхній смузі', () => {
    for (const r of [0, 0.5, 0.999]) {
      const p = spiritHoverPoint(() => r, 720, 1280);
      expect(p.x).toBeGreaterThan(BALANCE.wallWidth);
      expect(p.x).toBeLessThan(720 - BALANCE.wallWidth);
      expect(p.y).toBeGreaterThanOrEqual(1280 * E.fireSpirit.minYFrac);
      expect(p.y).toBeLessThanOrEqual(1280 * E.fireSpirit.maxYFrac);
    }
  });

  test('стріляє лише згори', () => {
    expect(spiritMayFire(300, 300 + E.fireSpirit.minAbovePx)).toBe(true);
    expect(spiritMayFire(300, 300 + E.fireSpirit.minAbovePx - 1)).toBe(false);
  });
});

test('лава пульсує між pulseMin і pulseMax', () => {
  const L = BALANCE.hell.lava;
  expect(lavaPulse(0)).toBeCloseTo(L.pulseMin);
  expect(lavaPulse(L.pulseMs / 2)).toBeCloseTo(L.pulseMax);
});

describe('портал і кінець пекла', () => {
  const seg = { biome: 'grass', boss: null, portalAtSec: 100 };
  test('портал — з portalAtSec, один, повтор через againSec після промаху', () => {
    expect(portalDue(seg, 99, { alive: false })).toBe(false);
    expect(portalDue(seg, 100, { alive: false })).toBe(true);
    expect(portalDue(seg, 120, { alive: true })).toBe(false);
    expect(portalDue(seg, 110, { alive: false, goneAtSec: 109 })).toBe(false);
    expect(portalDue(seg, 109 + BALANCE.portal.againSec, { alive: false, goneAtSec: 109 })).toBe(true);
    expect(portalDue({ biome: 'grass', boss: 'zombie' }, 1e6, { alive: false })).toBe(false);
  });

  test('пекло PR 1 скінчується на endSec; ?hell=1 — ніколи', () => {
    expect(hellEnded({ biome: 'hell', endSec: 300 }, 299)).toBe(false);
    expect(hellEnded({ biome: 'hell', endSec: 300 }, 300)).toBe(true);
    expect(hellEnded({ biome: 'hell', endSec: Infinity }, 1e9)).toBe(false);
    expect(hellEnded({ biome: 'cave', endSec: 1 }, 5)).toBe(false);
  });
});
