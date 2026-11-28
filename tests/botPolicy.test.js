import { expect, test } from 'vitest';
import { SKILLS, immortalRefill, noticeDelay, pickCard } from '../scripts/bot/policy.js';

test('pro: помічає одразу', () => {
  expect(noticeDelay(SKILLS.pro, () => 0)).toBe(0);
});

test('noob: зазвичай reactionMs, а прогавивши — ще на missExtraMs пізніше', () => {
  expect(noticeDelay(SKILLS.noob, () => 0.9)).toBe(400);
  expect(noticeDelay(SKILLS.noob, () => 0.01)).toBe(1100);
});

test('рівні впорядковані: noob повільніший за mid, mid — за pro', () => {
  expect(SKILLS.noob.reactionMs).toBeGreaterThan(SKILLS.mid.reactionMs);
  expect(SKILLS.mid.reactionMs).toBeGreaterThan(SKILLS.pro.reactionMs);
});

test('meta: урон > швидкість атаки > сповільнення, інакше перша', () => {
  expect(pickCard(['hat', 'damage', 'slow'], 'meta', Math.random)).toBe('damage');
  expect(pickCard(['hat', 'loot:web'], 'meta', Math.random)).toBe('hat');
});

test('random: картка за r', () => {
  expect(pickCard(['a', 'b', 'c'], 'random', () => 0.99)).toBe('c');
  expect(pickCard(['a', 'b', 'c'], 'random', () => 0)).toBe('a');
});

test('weapon:<id>: бере свою зброю або її прокачку, інакше як meta', () => {
  expect(pickCard(['damage', 'weapon:boomerang', 'hat'], 'weapon:boomerang', Math.random)).toBe('weapon:boomerang');
  expect(pickCard(['upgrade:boomerang', 'damage'], 'weapon:boomerang', Math.random)).toBe('upgrade:boomerang');
  expect(pickCard(['weapon:axe', 'attackSpeed'], 'weapon:boomerang', Math.random)).toBe('attackSpeed');
});

test('вікно слота: своя зброя — ставимо в слот, чужа — «Не брати»', () => {
  expect(pickCard(['slot:0', 'slot:1', 'slot:keep'], 'weapon:boomerang', Math.random, 'boomerang')).toBe('slot:0');
  expect(pickCard(['slot:0', 'slot:1', 'slot:keep'], 'meta', Math.random, 'axe')).toBe('slot:keep');
});

test('безсмертя: удар, що вбив би (і −3 від Пшикача), — життів вистачає пережити', () => {
  expect(immortalRefill(1, 1)).toBe(2);
  expect(immortalRefill(2, 3)).toBe(4);
  expect(immortalRefill(3, 3)).toBe(4);
  expect(immortalRefill(3, 1)).toBeNull();
  expect(immortalRefill(2, undefined)).toBeNull();
});

test('«Не брати» у вікні трофеїв бот не обирає ні в meta, ні в random', () => {
  expect(pickCard(['loot:web', 'loot:armor', 'lootSkip'], 'meta', Math.random)).toBe('loot:web');
  expect(pickCard(['loot:web', 'loot:armor', 'lootSkip'], 'random', () => 0.99)).toBe('loot:armor');
});
