import { describe, expect, test } from 'vitest';
import { BALANCE } from '../src/config/balance.js';
import { KOLYA_LOOT_IDS, larvaDamage, lootStepsBonus } from '../src/systems/KolyaLoot.js';
import { activeForm, formSkin } from '../src/systems/ShkodkoLoot.js';
import { rollLoot } from '../src/systems/Skills.js';

describe('трофеї Колі', () => {
  test('трофеї-5: вибір 1 з 2 із п\'яти; невзяті лишаються на наступне коло', () => {
    expect(rollLoot([], Math.random, KOLYA_LOOT_IDS, BALANCE.kolyaLoot.offer)).toHaveLength(2);
    expect(rollLoot(KOLYA_LOOT_IDS.slice(1), Math.random, KOLYA_LOOT_IDS, BALANCE.kolyaLoot.offer)).toEqual(['loot:larva']);
    expect(rollLoot(KOLYA_LOOT_IDS, Math.random, KOLYA_LOOT_IDS, BALANCE.kolyaLoot.offer)).toEqual([]);
  });

  test('«Я КОЛЯ» — трансформація: діє остання взята, скін слимака', () => {
    expect(activeForm(['form', 'iamkolya'])).toBe('iamkolya');
    expect(activeForm(['iamkolya', 'iam'])).toBe('iam');
    expect(formSkin(['iam', 'iamkolya'])).toBe('slimeKolya');
  });

  test("патч 2026-12-21: личинка б'є на 9 (було 7) раз на 1,5 с, без росту від «Урону»", () => {
    expect(larvaDamage()).toBe(9);
    expect(BALANCE.kolyaLoot.larva.everyMs).toBe(1500);
  });
});

describe('§0: усі трофеї боса вже взяті — +50% Кроків', () => {
  test('бонус лише коли пропонувати нічого', () => {
    expect(lootStepsBonus(120, [])).toBe(60);
    expect(lootStepsBonus(100, [])).toBe(50);
    expect(lootStepsBonus(120, ['loot:larva'])).toBe(0);
  });
});
