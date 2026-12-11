import { expect, test } from 'vitest';
import { SKILLS, immortalRefill, noticeDelay, pickCard, wantInvis } from '../scripts/bot/policy.js';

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

// етап «кнопки» (2026-12-04): люди беруть extraLife 1–3 рази й невидимість раз (D1, 7 забігів v3+)
test('meta бере extraLife до 2 разів і невидимість раз', () => {
  expect(pickCard(['damage', 'extraLife'], 'meta', Math.random, null, {})).toBe('extraLife');
  expect(pickCard(['damage', 'extraLife'], 'meta', Math.random, null, { extraLife: 1 })).toBe('extraLife');
  expect(pickCard(['damage', 'extraLife'], 'meta', Math.random, null, { extraLife: 2 })).toBe('damage');
  expect(pickCard(['damage', 'invisibility'], 'meta', Math.random, null, {})).toBe('invisibility');
  expect(pickCard(['damage', 'invisibility'], 'meta', Math.random, null, { invisibility: 1 })).toBe('damage');
  expect(pickCard(['extraLife', 'b'], 'random', () => 0.99, null, {})).toBe('b');
});

test('невидимість — лише коли удару не уникнути і мало сердець або бос', () => {
  const base = { ready: true, invisible: false, lives: 2, boss: false, hitInSec: 0.3 };
  expect(wantInvis(base)).toBe(true);
  expect(wantInvis({ ...base, lives: 3 })).toBe(false);
  expect(wantInvis({ ...base, lives: 3, boss: true })).toBe(true);
  expect(wantInvis({ ...base, hitInSec: 0.8 })).toBe(false);
  expect(wantInvis({ ...base, ready: false })).toBe(false);
  expect(wantInvis({ ...base, invisible: true })).toBe(false);
  expect(wantInvis({ ...base, blinking: true })).toBe(false);
});

// human (2026-12-07): обидва людські забіги, що пройшли коло, тримались на другій зброї з повною прокачкою
// (блискавка ×10 — 90% шкоди, чакра ×17). Бот обирає зброю сам — першу запропоновану за HUMAN_WEAPONS — і веде її.
// 2026-12-10: користувач — «мета» = чакра або блискавка; іншу зброю human не бере, чекає на ці дві.
test('human: без зброї бере лише чакру чи блискавку, з двох — за пріоритетом', () => {
  expect(pickCard(['damage', 'weapon:chakra', 'slow'], 'human', Math.random)).toBe('weapon:chakra');
  expect(pickCard(['weapon:chakra', 'weapon:lightning', 'damage'], 'human', Math.random)).toBe('weapon:lightning');
});

test('human: іншу зброю (бумеранг, дробовик, вогонь) не бере, поки чекає чакру чи блискавку', () => {
  expect(pickCard(['weapon:boomerang', 'damage', 'slow'], 'human', Math.random)).toBe('damage');
  expect(pickCard(['weapon:shotgun', 'weapon:fire', 'slow'], 'human', Math.random)).toBe('slow');
});

test('human: вікно слота для своєї зброї — ставить у слот 1, а не відкидає', () => {
  expect(pickCard(['slot:0', 'slot:1', 'slot:keep'], 'human', Math.random, 'chakra', { 'weapon:chakra': 2 })).toBe('slot:1');
});

test('human: обрану зброю веде до кінця — чужу зброю не бере', () => {
  const picks = { 'weapon:chakra': 1 };
  expect(pickCard(['weapon:lightning', 'weapon:chakra', 'damage'], 'human', Math.random, null, picks)).toBe('weapon:chakra');
  expect(pickCard(['weapon:lightning', 'damage'], 'human', Math.random, null, picks)).toBe('damage');
});

test('human: прокачка своєї зброї важливіша за урон; extraLife/невидимість — як meta', () => {
  const picks = { 'weapon:chakra': 2 };
  expect(pickCard(['damage', 'upgrade:chakra'], 'human', Math.random, null, picks)).toBe('upgrade:chakra');
  expect(pickCard(['upgrade:chakra', 'extraLife'], 'human', Math.random, null, picks)).toBe('extraLife');
  expect(pickCard(['upgrade:chakra', 'extraLife'], 'human', Math.random, null, { ...picks, extraLife: 2 })).toBe('upgrade:chakra');
});

test('human: вікно слота — залишити (друга зброя вже в руках)', () => {
  expect(pickCard(['slot:0', 'slot:1', 'slot:keep'], 'human', Math.random, 'fire', { 'weapon:chakra': 2 })).toBe('slot:keep');
});

// 2026-12-10, користувач: «качав урон, а блискавку — лише коли не випадав урон». Ведмідь: блискавка з колодою
// «прокачка перед уроном» билась 47,8 с проти 13,6 с чакри. Чакру лишаємо як було (2 з 3 з нуля дійшли до Казана).
test('human з блискавкою: урон важливіший за прокачку блискавки; прокачка — коли урону немає', () => {
  const picks = { 'weapon:lightning': 2 };
  expect(pickCard(['upgrade:lightning', 'damage', 'slow'], 'human', Math.random, null, picks)).toBe('damage');
  expect(pickCard(['upgrade:lightning', 'slow', 'invisibility'], 'human', Math.random, null, { ...picks, invisibility: 1 })).toBe('upgrade:lightning');
  expect(pickCard(['damage', 'extraLife'], 'human', Math.random, null, picks)).toBe('extraLife');
});

// 2026-12-10, користувач: «швидкість також брав» — урон і швидкість атаки перед прокачкою блискавки (кажан бамбука —
// 2 розряди, блискавка з ~1 розрядом за с не встигала).
test('human з блискавкою: швидкість атаки теж важливіша за прокачку блискавки; урон — перед швидкістю', () => {
  const picks = { 'weapon:lightning': 2 };
  expect(pickCard(['upgrade:lightning', 'attackSpeed', 'slow'], 'human', Math.random, null, picks)).toBe('attackSpeed');
  expect(pickCard(['attackSpeed', 'damage', 'upgrade:lightning'], 'human', Math.random, null, picks)).toBe('damage');
  expect(pickCard(['upgrade:lightning', 'slow'], 'human', Math.random, null, picks)).toBe('upgrade:lightning');
});

test('human:chakra чекає лише чакру: блискавку не бере, чакру веде як human', () => {
  expect(pickCard(['weapon:lightning', 'damage', 'slow'], 'human:chakra', Math.random)).toBe('damage');
  expect(pickCard(['weapon:lightning', 'weapon:chakra', 'damage'], 'human:chakra', Math.random)).toBe('weapon:chakra');
  expect(pickCard(['damage', 'upgrade:chakra'], 'human:chakra', Math.random, null, { 'weapon:chakra': 1 })).toBe('upgrade:chakra');
});
