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
// Як люди (D1, 7 забігів v3+ на f29f062…59a2086): extraLife беруть у 4 з 7 забігів по 1–3 рази, невидимість — по разу.
// Скільки взяти з meta — [Claude]: медіана людей. Ліміт рахуємо за картками, що вже взяті (picks гри).
const META_SKILLS = { extraLife: 2, invisibility: 1 };
const isSlot = (c) => c.startsWith('slot:');

// human (2026-12-07): людські забіги, що пройшли коло, — друга зброя з повною прокачкою (D1: блискавка ×10 дала 90% шкоди,
// чакра ×17). Користувач: «спасала імба-збірка, коли противники не встигали зблизитися». Пріоритет, коли запропоновано
// кілька, — [Claude] за цими двома забігами. 2026-12-10: користувач — «мета» = чакра або блискавка, тож іншу зброю human
// не бере зовсім і чекає на ці дві (A/B 2026-12-09: з бумерангом і дробовиком бот гинув у бамбуку, з чакрою — пройшов).
export const HUMAN_WEAPONS = ['lightning', 'chakra'];
/** Зброя, яку human качає лише тоді, коли у вікні немає урону чи швидкості атаки (так грав користувач). */
export const DAMAGE_FIRST = ['lightning'];
const weaponOf = (c) => (c.startsWith('weapon:') ? c.slice('weapon:'.length) : null);

/** Зброя, яку human уже почав брати (картка weapon:<id> є в picks), або null. */
export function humanWeapon(picks = {}, weapons = HUMAN_WEAPONS) {
  return weapons.find((w) => (picks[`weapon:${w}`] ?? 0) > 0) ?? null;
}

/**
 * Яку картку взяти. strategy: 'meta' | 'random' | 'weapon:<id>' | 'human' (сам обирає зброю й веде її)
 * | 'human:<id>' (той самий human, але чекає лише цю зброю: 'human:chakra' — «мета» користувача з чакрою).
 * pending — зброя, для якої відкрилось вікно «Куди поставити?» (картки 'slot:0' | 'slot:1' | 'slot:keep').
 * picks — скільки разів кожну картку вже взято (progression.picks).
 */
export function pickCard(cards, strategy, r, pending = null, picks = {}) {
  // «Не брати» у вікні трофеїв бот не обирає — щоб звіти лишались порівнянними зі старими
  if (cards.length > 1 && cards.includes('lootSkip')) cards = cards.filter((c) => c !== 'lootSkip');
  if (strategy === 'human' || strategy.startsWith('human:')) {
    const weapons = strategy === 'human' ? HUMAN_WEAPONS : [strategy.slice('human:'.length)];
    const own = humanWeapon(picks, weapons);
    if (!own && !cards.some(isSlot)) {
      const w = weapons.find((id) => cards.includes(`weapon:${id}`));
      if (w) return `weapon:${w}`;
    }
    if (own && cards.includes(`weapon:${own}`)) return `weapon:${own}`;
    // чужу зброю human не бере: картки weapon:<інша> відкидаємо, решта — як meta, але прокачка своєї перед уроном.
    // Без своєї зброї «чужа» — усе, крім HUMAN_WEAPONS (їх уже взяли б вище, якби запропонували)
    const mine = (w) => (own ? w === own : weapons.includes(w));
    const rest = cards.filter((c) => !weaponOf(c) || mine(weaponOf(c)));
    if (rest.length) cards = rest; // лише чужа зброя у вікні — брати доведеться її
    const skill = Object.keys(META_SKILLS).find((c) => cards.includes(c) && (picks[c] ?? 0) < META_SKILLS[c]);
    if (cards.some(isSlot)) {
      // своя зброя вкачана, а обидва слоти зайняті (чужою, взятою силоміць): ставимо в слот 1, стартова атака лишається [Claude]
      if (own && pending === own && cards.includes('slot:1')) return 'slot:1';
      return cards.includes('slot:keep') ? 'slot:keep' : cards[0];
    }
    if (skill) return skill;
    // блискавку користувач качав лише без урону й швидкості (2026-12-10): її прокачка +25% шкоди, урон і швидкість — на все
    if (own && DAMAGE_FIRST.includes(own)) { const c = ['damage', 'attackSpeed'].find((x) => cards.includes(x)); if (c) return c; }
    if (own && cards.includes(`upgrade:${own}`)) return `upgrade:${own}`;
    return META.find((c) => cards.includes(c)) ?? cards[0];
  }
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
  const skill = Object.keys(META_SKILLS).find((c) => cards.includes(c) && (picks[c] ?? 0) < META_SKILLS[c]);
  if (!want && skill) return skill;
  return META.find((c) => cards.includes(c)) ?? cards[0];
}

/**
 * Чи тиснути кнопку невидимості — як людина (етап «кнопки», 2026-12-04). Усе це видно на екрані: кнопка
 * з кільцем перезарядки, серця, бос, загрози. hitInSec — коли влучить найближча загроза за найкращого варіанту
 * (стояти чи стрибати), тобто удару вже не уникнути. Люди тиснуть 2–4 рази за забіг, а не на кожну перезарядку,
 * тож лише коли сердець мало або йде бій з босом. Пороги — [Claude].
 */
export const INVIS_RULE = { hitInSec: 0.5, lives: 2 };
export function wantInvis({ ready, invisible, blinking = false, lives, boss, hitInSec }) {
  // blinking — слизак блимає після удару (невразливий): людина бачить це й кнопку не марнує
  if (!ready || invisible || blinking || hitInSec > INVIS_RULE.hitInSec) return false;
  return lives <= INVIS_RULE.lives || boss;
}

/**
 * Безсмертя з підрахунком: скільки життів поставити ПЕРЕД ударом на amount (за замовчуванням 1),
 * щоб він не вбив; null — удар і так не смертельний.
 */
export function immortalRefill(lives, amount = 1) {
  return lives - amount <= 0 ? amount + 1 : null;
}
