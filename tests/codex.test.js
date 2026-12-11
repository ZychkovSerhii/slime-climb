import { TRAIT_TEXT } from '../src/systems/CodexTraits.js';
import { KAZAN_LOOT_IDS } from '../src/systems/KazanLoot.js';
import { expect, test } from 'vitest';
import { BALANCE } from '../src/config/balance.js';
import { buildCodex, CATEGORIES, queryCodex, SORTS } from '../src/systems/Codex.js';
import { CARD_IDS } from '../src/systems/Progression.js';
import { LOOT_IDS } from '../src/systems/Skills.js';
import { SHKODKO_LOOT_IDS } from '../src/systems/ShkodkoLoot.js';
import { KOLYA_LOOT_IDS } from '../src/systems/KolyaLoot.js';
import { SPRITES } from '../src/art/sprites/index.js';

const all = buildCodex();
const ids = new Set(all.map((e) => e.id));

test('every category from the spec has entries', () => {
  expect(CATEGORIES.map((c) => c.id)).toEqual(['character', 'weapon', 'skill', 'loot', 'enemy', 'boss', 'biome', 'skin']);
  for (const c of CATEGORIES) expect(all.some((e) => e.category === c.id), c.id).toBe(true);
});

test('nothing from BALANCE is forgotten', () => {
  for (const id of Object.keys(BALANCE.weapons)) expect(ids.has(`weapon:${id}`), id).toBe(true);
  for (const id of CARD_IDS) expect(ids.has(id), id).toBe(true);
  for (const id of [...LOOT_IDS, ...SHKODKO_LOOT_IDS, ...KOLYA_LOOT_IDS, ...KAZAN_LOOT_IDS]) expect(ids.has(`loot:${id}`), id).toBe(true);
  for (const id of Object.keys(BALANCE.enemies)) expect(ids.has(`enemy:${id}`), id).toBe(true);
  for (const s of BALANCE.meta.skins) expect(ids.has(`skin:${s.id}`), s.id).toBe(true);
  expect(ids.has('boss:spider') && ids.has('boss:shkodko') && ids.has('boss:kolya') && ids.has('boss:kazan')).toBe(true);
  expect(ids.has('biome:bamboo') && ids.has('biome:lava') && ids.has('biome:grass') && ids.has('boss:zombie')).toBe(true);
});

test('фідбек-17: боси — конкретне HP 2-го кола (з таблиці), а не загальний текст', () => {
  const bosses = all.filter((e) => e.category === 'boss');
  expect(bosses.length).toBeGreaterThan(5);
  for (const b of bosses) {
    expect(b.facts.join(' '), b.id).toMatch(/На 2-му колі: \d+ HP/);
    expect(b.facts.join(' '), b.id).not.toMatch(/за таблицею|Кожне наступне коло: HP ×/);
  }
  const text = (id) => all.find((e) => e.id === id).facts.join(' ');
  expect(text('boss:spider')).toContain('На 2-му колі: 2100 HP');
  expect(text('boss:zombie')).toContain('На 2-му колі: 3800 HP');
  const spider = bosses.find((e) => e.id === 'boss:spider');
  expect(spider.facts.join(' ')).toContain(`+${BALANCE.boss.swarm.loopExtra} павучки`);
});

test('ids are unique, every entry has a name, a description and a known sprite', () => {
  expect(ids.size).toBe(all.length);
  const keys = new Set(SPRITES.map((s) => s.key));
  for (const e of all) {
    expect(e.name, e.id).toBeTruthy();
    expect(e.desc, e.id).toBeTruthy();
    expect(e.desc, e.id).not.toMatch(/undefined|NaN/);
    for (const f of e.facts) expect(f, e.id).not.toMatch(/undefined|NaN/);
    if (e.sprite) expect(keys.has(e.sprite), `${e.id}: ${e.sprite}`).toBe(true);
  }
});

test('numbers come from BALANCE, so the codex follows balance changes', () => {
  const bear = all.find((e) => e.id === 'boss:bear');
  expect(bear.hp).toBe(BALANCE.bearBoss.hp);
  expect(all.find((e) => e.id === 'enemy:winterBat').hp).toBe(BALANCE.winter.bat.hp);
  expect(ids.has('heart')).toBe(true);
  const spring = all.find((e) => e.id === 'hotSpring'); // фідбек-14 Б3: джерело є в довіднику, числа з BALANCE
  expect(spring?.facts.join(' ')).toContain(`${Math.round(BALANCE.hotSpring.chance * 100)}%`);
  expect(all.find((e) => e.id === 'boss:shkodko').hp).toBe(BALANCE.shkodko.hp);
  expect(all.find((e) => e.id === 'skin:murzik').desc).toContain(String(BALANCE.meta.skins.find((s) => s.id === 'murzik').price));
});

test('achievements are not in the codex (hidden by design)', () => {
  const titles = BALANCE.meta.achievements.map((a) => a.title);
  expect(all.some((e) => titles.includes(e.name))).toBe(false);
});

test('search is case-insensitive and by name', () => {
  const r = queryCodex(all, { query: 'ВЕДМ' });
  expect(r.map((e) => e.id)).toEqual(['boss:bear', 'boss:lavaBear']); // фідбек-13
  expect(queryCodex(all, { query: '  ' }).length).toBe(all.length);
  expect(queryCodex(all, { query: 'немає такого' })).toEqual([]);
});

test('category filter', () => {
  const r = queryCodex(all, { category: 'boss' });
  expect(r.every((e) => e.category === 'boss')).toBe(true);
  expect(r.length).toBe(8); // + Плаксій (біом 6), Вулканічний ведмідь (фідбек-13)
});

test('numeric sort: strongest first, entries without the value last', () => {
  const r = queryCodex(all, { category: 'enemy', sort: 'hp' });
  const hp = r.map((e) => (typeof e.hp === 'string' ? parseFloat(e.hp) : e.hp));
  const known = hp.filter((v) => v != null);
  expect(known).toEqual([...known].sort((a, b) => b - a));
  expect(hp.slice(known.length).every((v) => v == null)).toBe(true);
  expect(['enemy:slugBiter', 'enemy:slugSpitter']).toContain(r[0].id); // фідбек-9: обидва слимаки Колі по 80 HP — найміцніші звичайні
});

test('biome sort: cave, then winter, then bamboo, then entries without a biome', () => {
  const r = queryCodex(all, { sort: 'biome' });
  const order = r.map((e) => e.biome);
  const firstWinter = order.indexOf('winter');
  const firstBamboo = order.indexOf('bamboo');
  const firstNone = order.indexOf(null);
  expect(order.lastIndexOf('cave')).toBeLessThan(firstWinter);
  expect(order.lastIndexOf('winter')).toBeLessThan(firstBamboo);
  expect(order.lastIndexOf('bamboo')).toBeLessThan(firstNone);
});

test('name sort and every sort option works without throwing; input is not mutated', () => {
  const copy = [...all];
  for (const s of SORTS) expect(queryCodex(all, { sort: s.id }).length).toBe(all.length);
  expect(all).toEqual(copy);
  expect(queryCodex(all).map((e) => e.id)).toEqual(all.map((e) => e.id)); // за замовчуванням — порядок категорій
  const names = queryCodex(all, { sort: 'name' }).map((e) => e.name);
  expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b, 'uk')));
});

test('фідбек-14 етап 4: кожен ворог з BALANCE.traits має текст властивості в довіднику', () => {
  const types = Object.keys(BALANCE.traits).filter((k) => k !== 'tint' && k !== 'outline');
  for (const t of types) expect(TRAIT_TEXT[t], t).toBeTypeOf('function');
});

test('фідбек-14 4б: кожен бос має рядок про нову атаку 2-го кола', async () => {
  const { BOSS_LOOP_TEXT } = await import('../src/systems/CodexBossLoop.js');
  const bosses = buildCodex().filter((e) => e.category === 'boss');
  expect(bosses.length).toBeGreaterThan(0);
  for (const b of bosses) {
    expect(BOSS_LOOP_TEXT[b.id], b.id).toBeTypeOf('function');
    expect(b.facts.at(-1)).toMatch(/^З 2-го кола — /);
  }
});

test('фідбек-17: звичайні вороги — HP на 2-му колі з таблиці (левиця 75), Санта без нього', () => {
  const text = (id) => all.find((e) => e.id === id).facts.join(' ');
  expect(text('enemy:lion')).toContain('На 2-му колі: 75 HP');
  expect(text('enemy:bambooLion')).toContain('На 2-му колі: 90 HP');
  expect(text('enemy:winterBat')).toContain('На 2-му колі: 68 HP');
  expect(text('enemy:lavaBall')).toContain('На 2-му колі: 300 HP');
  expect(text('enemy:santa')).not.toContain('На 2-му колі');
  for (const e of all.filter((x) => x.category === 'enemy' && x.id !== 'enemy:santa' && x.hp != null)) expect(e.facts.join(' '), e.id).toMatch(/На 2-му колі: \d+ HP/);
});

test('фідбек-17: аура ведмедів — правдиві числа кола 0 і 2-го кола', () => {
  const text = (id) => all.find((e) => e.id === id).facts.join(' ');
  expect(text('boss:bear')).toContain('аура з 55 HP (на 2-му колі — 166)');
  expect(text('boss:lavaBear')).toContain('аура з 137 HP (на 2-му колі — 411)');
});

test('фідбек-17: «Відкривається за N карток» — правильна відміна, чакра окремим фактом про чергу', () => {
  const chakra = all.find((e) => e.id === 'weapon:chakra').facts.join(' | ');
  expect(chakra).toContain('Відкривається за 3 картки');
  expect(chakra).not.toContain('3 карток');
  expect(chakra).toContain(`Черга: +1 постріл на кожній ${BALANCE.weaponUpgrades.chakra.burstEvery}-й прокачці, до ${BALANCE.weaponUpgrades.chakra.burstMax}`);
  expect(chakra).not.toMatch(/Кожна прокачка[^|]*постріл/);
  for (const e of all.filter((x) => x.category === 'weapon')) expect(e.facts.join(' '), e.id).not.toMatch(/за [2-4] карток|за 1 карток/);
});
