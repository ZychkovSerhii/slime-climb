import { describe, expect, test } from 'vitest';
import { BALANCE } from '../src/config/balance.js';
import { createSpringState, rollChance, springDue, springHeal } from '../src/systems/HotSpring.js';

const H = BALANCE.hotSpring;
const never = () => 0.999;
const always = () => 0;
const step = (s, tSec, rng, blocked = false) => springDue(s, { tSec, spiderDead: true, blocked }, rng);

describe('Гаряче джерело (фідбек-9, фідбек-14)', () => {
  test('фідбек-14: шанс 15%, +7% щохвилини, кидок щосекунди', () => {
    expect(H).toMatchObject({ chance: 0.15, chanceStep: 0.07, everySec: 60, rollSec: 1 });
  });

  test('до смерті павучихи таймер не йде', () => {
    const r = springDue(createSpringState(), { tSec: 500, spiderDead: false, blocked: false }, always);
    expect(r.spawn).toBe(false);
    expect(r.state.startedAt).toBe(null);
  });

  test('60 кидків за хвилину разом дають шанс хвилини', () => {
    for (const c of [0.15, 0.22, 0.5]) expect(1 - (1 - rollChance(c)) ** 60).toBeCloseTo(c, 9);
    expect(rollChance(1)).toBe(1);
    expect(rollChance(0.15)).toBeLessThan(0.003);
  });

  test('може з\'явитися не на рівній хвилині (1:47 після павучихи)', () => {
    let s = step(createSpringState(), 0, never).state;
    let spawnAt = null;
    for (let t = 1; t <= 200 && spawnAt === null; t++) {
      const r = step(s, t, t === 107 ? always : never);
      s = r.state;
      if (r.spawn) spawnAt = t;
    }
    expect(spawnAt).toBe(107);
  });

  test('без появи шанс +7% кожні 60 кидків; після появи — знову 15%', () => {
    let s = step(createSpringState(), 0, never).state;
    for (let t = 1; t <= 59; t++) s = step(s, t, never).state;
    expect(s.chance).toBeCloseTo(0.15);
    s = step(s, 60, never).state;
    expect(s.chance).toBeCloseTo(0.22);
    for (let t = 61; t <= 120; t++) s = step(s, t, never).state;
    expect(s.chance).toBeCloseTo(0.29);
    const hit = step(s, 121, always);
    expect(hit.spawn).toBe(true);
    expect(hit.state.chance).toBe(0.15);
    expect(hit.state.quietSec).toBe(0);
  });

  test('кадри між секундами не кидають', () => {
    const s = step(createSpringState(), 10, never).state;
    const r = step(s, 10.6, always);
    expect(r.spawn).toBe(false);
    expect(r.state).toBe(s);
  });

  test('під час бою не з\'являється, і секунди бою не рахуються в ріст шансу', () => {
    let s = step(createSpringState(), 0, never).state;
    for (let t = 1; t <= 300; t++) {
      const r = step(s, t, always, true);
      expect(r.spawn).toBe(false);
      s = r.state;
    }
    expect(s.chance).toBe(0.15);
    expect(s.quietSec).toBe(0);
    expect(step(s, 301, always).spawn).toBe(true); // після бою — одразу кидок
  });

  test('статистика: частка хвилин з появою ≈ 15% при сталому шансі', () => {
    let seed = 12345;
    const rng = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
    const p = rollChance(0.15);
    let minutes = 0;
    let hits = 0;
    for (let m = 0; m < 20000; m++) {
      let got = false;
      for (let i = 0; i < 60; i++) if (rng() < p) got = true;
      minutes++;
      if (got) hits++;
    }
    expect(hits / minutes).toBeGreaterThan(0.14);
    expect(hits / minutes).toBeLessThan(0.16);
  });

  test('лікує до максимуму, раз; з повними життями — нічого', () => {
    expect(springHeal(1, 5, false)).toBe(4);
    expect(springHeal(5, 5, false)).toBe(null);
    expect(springHeal(1, 5, true)).toBe(null);
  });
});
