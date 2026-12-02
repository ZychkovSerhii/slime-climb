import { describe, expect, test } from 'vitest';
import { busySides, floodZones, loopAttackDue, zoneHits, zonePhase, zoneTop } from '../src/systems/WallZone.js';

const z = { side: 'left', yFrom: 700, yTo: 1000, bornAt: 1000, warnMs: 600, ms: 2000 };
const on = { side: 'left', y: 850, jumping: false };

describe('зона на стіні', () => {
  test('фази: попередження, діє, скінчилась', () => {
    expect(zonePhase(z, 1000)).toBe('warn');
    expect(zonePhase(z, 1599)).toBe('warn');
    expect(zonePhase(z, 1600)).toBe('on');
    expect(zonePhase(z, 3599)).toBe('on');
    expect(zonePhase(z, 3600)).toBe('done');
  });

  test('попередження не б\'є — лише діюча фаза', () => {
    expect(zoneHits(z, 1500, on)).toBe(false);
    expect(zoneHits(z, 2000, on)).toBe(true);
    expect(zoneHits(z, 4000, on)).toBe(false);
  });

  test('не б\'є на іншій стіні, у стрибку і поза висотою', () => {
    expect(zoneHits(z, 2000, { ...on, side: 'right' })).toBe(false);
    expect(zoneHits(z, 2000, { ...on, jumping: true })).toBe(false);
    expect(zoneHits(z, 2000, { ...on, y: 600 })).toBe(false);
  });

  test('гейзер росте від низу: спершу не дістає, потім дістає', () => {
    const g = { ...z, rise: 1000 };
    expect(zoneTop(g, 1600)).toBe(1000);
    expect(zoneHits(g, 1650, on)).toBe(false); // верх 950
    expect(zoneHits(g, 1800, on)).toBe(true); // верх 800
    expect(zoneTop(g, 9999)).toBe(700); // не вище yFrom
  });
});

describe('повінь Плаксія', () => {
  const zs = floodZones({ dry: 'right', y: 900, gapPx: 240, top: 150, bottom: 1300, bornAt: 0, warnMs: 900, ms: 1100 });

  test('на висоті гравця одна стіна суха — та, що dry', () => {
    expect(busySides(zs, 0, 900)).toEqual({ left: true, right: false });
    expect(zs.some((q) => zoneHits(q, 1000, { side: 'right', y: 900, jumping: false }))).toBe(false);
    expect(zs.some((q) => zoneHits(q, 1000, { side: 'left', y: 900, jumping: false }))).toBe(true);
  });

  test('поза вікном мокро на обох стінах', () => {
    expect(busySides(zs, 0, 400)).toEqual({ left: true, right: true });
  });
});

test('нова атака: перша в бою, далі кожна every-та', () => {
  expect([1, 2, 3, 4, 5, 6, 7].filter((n) => loopAttackDue(n, 3))).toEqual([1, 4, 7]);
  expect(loopAttackDue(0, 3)).toBe(false);
});
