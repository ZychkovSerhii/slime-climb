// Трофеї-5: сторож «у кожного боса з трофеями рівно 5 унікальних карток» (прохання користувача 2026-12-18).
import { describe, expect, test } from 'vitest';
import { BOSS_LOOT_IDS, lootOffer } from '../src/systems/BossLoot.js';
import { cardText, LOOT_TEXT } from '../src/systems/CardText.js';
import { CARD_IDS } from '../src/systems/Progression.js';
import { lootCard } from '../src/systems/Skills.js';

const all = Object.values(BOSS_LOOT_IDS).flat();

describe('трофеї-5', () => {
  test('кожен бос з трофеями — рівно 5 карток', () => {
    expect(Object.keys(BOSS_LOOT_IDS).sort()).toEqual(['kazan', 'kolya', 'plaksiy', 'shkodko', 'spider', 'zombie']);
    for (const [boss, ids] of Object.entries(BOSS_LOOT_IDS)) expect(ids, boss).toHaveLength(5);
  });
  test('id унікальні й не збігаються зі звичайними картками', () => {
    expect(new Set(all).size).toBe(all.length);
    for (const id of all) expect(CARD_IDS, id).not.toContain(id);
  });
  test('кожен бос пропонує 2 картки за раз', () => {
    for (const boss of Object.keys(BOSS_LOOT_IDS)) expect(lootOffer(boss), boss).toBe(2);
  });
  test('у кожної картки є назва й опис без undefined/NaN', () => {
    for (const id of all) {
      expect(LOOT_TEXT[id], id).toBeTypeOf('function');
      const t = cardText(lootCard(id), {});
      expect(t.title.length, id).toBeGreaterThan(2);
      expect(t.desc.length, id).toBeGreaterThan(5);
      expect(`${t.title} ${t.desc}`, id).not.toMatch(/undefined|NaN|TODO/);
    }
  });
});
