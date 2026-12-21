// Трофеї-5: чиста логіка нових карток Мерця-Велетня (secondHeart, rot, stench, boneArmor).
import { describe, expect, test } from 'vitest';
import { BALANCE } from '../src/config/balance.js';
import { boneArmorBonus, canRevive, reviveHealth, rotMul, rotUntilFor, stenchDamage, stenchTargets } from '../src/systems/ZombieLoot.js';
import { maxLivesFor } from '../src/systems/Skills.js';
import { heal } from '../src/systems/Health.js';

const K = BALANCE.zombieLoot;

describe('«Друге серце»', () => {
  test('патч 2026-12-21: «Останній шанс» — раз за біом і лише з карткою', () => {
    expect(canRevive(true, null, 0)).toBe(true);
    expect(canRevive(true, 2, 2)).toBe(false);
    expect(canRevive(true, 2, 3)).toBe(true);
    expect(canRevive(false, null, 0)).toBe(false);
    expect(K.secondHeart.invulnMs).toBe(8000);
  });
  test('1 життя і невразливість від nowMs', () => {
    const h = reviveHealth({ lives: 0, invulnerableUntil: 100 }, 5000);
    expect(h.lives).toBe(1);
    expect(h.invulnerableUntil).toBe(5000 + K.secondHeart.invulnMs);
  });
  test('не вкорочує довшу невразливість', () => {
    expect(reviveHealth({ lives: 0, invulnerableUntil: 99999 }, 5000).invulnerableUntil).toBe(99999);
  });
});

describe('«Гниль»', () => {
  test('після влучання діє durationMs', () => {
    expect(rotUntilFor(1000)).toBe(1000 + K.rot.durationMs);
  });
  test('множник: звичайний, бос, закінчилась, ніколи', () => {
    expect(rotMul(5000, 1000, false)).toBe(K.rot.mul);
    expect(rotMul(5000, 1000, true)).toBe(K.rot.bossMul);
    expect(rotMul(1000, 1000, false)).toBe(1);
    expect(rotMul(0, 1000, false)).toBe(1);
    expect(rotMul(undefined, 1000, false)).toBe(1);
  });
});

describe('«Сморід»', () => {
  const e = (x, y, extra = {}) => ({ x, y, active: true, hp: 5, ...extra });
  test('лише живі в радіусі', () => {
    const r = K.stench.radiusPx;
    const list = [e(r - 1, 0), e(r + 1, 0), e(0, 0, { hp: 0 }), e(0, 0, { active: false }), e(0, r, {})];
    expect(stenchTargets(list, 0, 0, r)).toEqual([list[0], list[4]]);
  });
  test('шкода: бос × bossMul', () => {
    expect(stenchDamage(false)).toBe(K.stench.damage);
    expect(stenchDamage(true)).toBe(K.stench.damage * K.stench.bossMul);
  });
});

describe('«Кістяний панцир»', () => {
  test('бонус лише з карткою', () => {
    expect(boneArmorBonus(['necro'])).toBe(0);
    expect(boneArmorBonus(['boneArmor'])).toBe(K.boneArmor.maxLives);
  });
  test('стеля карток не з’їдає бонус', () => {
    const cap = BALANCE.skills.extraLife.maxLives;
    expect(maxLivesFor(99, 1)).toBe(cap + 1);
    expect(maxLivesFor(0, 1)).toBe(BALANCE.maxLives + 1);
    expect(maxLivesFor(2)).toBe(BALANCE.maxLives + 2);
  });
  test('лікування в новий максимум', () => {
    const max = maxLivesFor(99, 1);
    expect(heal({ lives: max - 1 }, K.boneArmor.heal, max).lives).toBe(max);
  });
});
