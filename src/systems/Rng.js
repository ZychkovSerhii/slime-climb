// Рандом забігу з seed (бот балансу, 2026-11-27): той самий seed — ті самі вороги, шипи, дропи й картки,
// тож забіг можна повторити й чесно порівняти пресети складності. Для гравця нічого не міняється:
// без ?seed= seed береться з Date.now(). Геймплей бере rand(), косметика (сніг, жар, іскри, зигзаг блискавки) —
// fxRand(): її кількість залежить від кадрів, і в спільному потоці вона зсувала б геймплей.

/** Маленький швидкий ГПВЧ: повертає функцію, що дає числа в [0, 1). */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

let seed = 0;
let game = () => 0;
let fx = () => 0;
let override = null; // лише для тестових скриптів (spawntest, zombietest): підкрутити шанс

/** Почати забіг з цим seed: обидва потоки з нуля. */
export function seedRun(s) {
  seed = s >>> 0;
  game = mulberry32(seed);
  fx = mulberry32(seed ^ 0x9e3779b9);
}

/** Геймплейний рандом (замість стандартного рандому JS). */
export function rand() {
  return override ? override() : game();
}

/** Тестові скрипти: підмінити геймплейний рандом (fn) або повернути (null). Потік гри не зсувається. */
export function overrideRand(fn) {
  override = fn;
}

/** Косметичний рандом — не впливає на rand(). */
export function fxRand() {
  return fx();
}

/** Seed поточного забігу. */
export function runSeed() {
  return seed;
}

/** ?seed=N (ціле ≥ 0) з рядка запиту, інакше fallback. */
export function parseSeed(search, fallback) {
  const raw = new URLSearchParams(search).get('seed');
  return raw !== null && /^\d+$/.test(raw) ? Number(raw) >>> 0 : fallback >>> 0;
}

seedRun(Date.now()); // до першого забігу (меню, тести) — як раніше, випадково

/** Дробове в [lo, hi) з геймплейного потоку (замість FloatBetween Phaser — той бере стандартний рандом). */
export const randFloat = (lo, hi) => lo + rand() * (hi - lo);

/** Ціле в [lo, hi] з косметичного потоку (кадр анімації, позиція сніжинки). */
export const fxInt = (lo, hi) => lo + Math.floor(fxRand() * (hi - lo + 1));

/** Дробове в [lo, hi) з косметичного потоку. */
export const fxFloat = (lo, hi) => lo + fxRand() * (hi - lo);
