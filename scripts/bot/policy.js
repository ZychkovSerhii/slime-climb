// Політика бота балансу (2026-11-27): «скіл» і вибір карток. Чисті функції без DOM і Phaser —
// їх тестує vitest, а сторінка вантажить через Vite: await import('/scripts/bot/policy.js').

/**
 * Рівні скілу — [Claude], калібрувати проти людини (медіана смерті людини на «Норма»).
 * Затримка — на ПОМІЧАННЯ нової загрози, а не на стрибок: людина бачить шип заздалегідь і стрибає вчасно,
 * але новий ворог чи куля доходять до неї із запізненням. reactionMs — скільки мс об'єкт уже на екрані,
 * перш ніж бот його врахує; з шансом missChance бот «прогавив» і помічає ще на missExtraMs пізніше.
 * Попередження гри (смуги, тіні, рамки) бот бачить одразу — вони для того й намальовані.
 */
export const SKILLS = {
  pro: { reactionMs: 0, missChance: 0, missExtraMs: 0 },
  mid: { reactionMs: 250, missChance: 0.1, missExtraMs: 400 },
  noob: { reactionMs: 400, missChance: 0.25, missExtraMs: 700 },
};

/** Через скільки мс після появи бот цього скілу помітить новий об'єкт. */
export function noticeDelay(skill, r) {
  if (skill.missChance > 0 && r() < skill.missChance) return skill.reactionMs + skill.missExtraMs;
  return skill.reactionMs;
}

const META = ['damage', 'attackSpeed', 'slow'];
const isSlot = (c) => c.startsWith('slot:');

/**
 * Яку картку взяти. strategy: 'meta' | 'random' | 'weapon:<id>'.
 * pending — зброя, для якої відкрилось вікно «Куди поставити?» (картки 'slot:0' | 'slot:1' | 'slot:keep').
 */
export function pickCard(cards, strategy, r, pending = null) {
  // «Не брати» у вікні трофеїв бот не обирає — щоб звіти лишались порівнянними зі старими
  if (cards.length > 1 && cards.includes('lootSkip')) cards = cards.filter((c) => c !== 'lootSkip');
  const want = strategy.startsWith('weapon:') ? strategy.slice('weapon:'.length) : null;
  if (cards.some(isSlot)) {
    if (want) return pending === want ? cards.find((c) => c !== 'slot:keep') ?? cards[0] : 'slot:keep';
    if (strategy === 'random') return cards[Math.floor(r() * cards.length)];
    return cards.includes('slot:keep') ? 'slot:keep' : cards[0];
  }
  if (strategy === 'random') return cards[Math.min(cards.length - 1, Math.floor(r() * cards.length))];
  if (want) {
    const own = cards.find((c) => c === `weapon:${want}` || c === `upgrade:${want}`);
    if (own) return own;
  }
  return META.find((c) => cards.includes(c)) ?? cards[0];
}

/**
 * Безсмертя з підрахунком: скільки життів поставити ПЕРЕД ударом на amount (за замовчуванням 1),
 * щоб він не вбив; null — удар і так не смертельний.
 */
export function immortalRefill(lives, amount = 1) {
  return lives - amount <= 0 ? amount + 1 : null;
}
