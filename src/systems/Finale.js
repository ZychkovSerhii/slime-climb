// Патч 2026-12-26: катсцена після пекла (сценарій — слова Сергія). Без Phaser: кроки, тривалість, репліки.
// Герой радіє й видихає → «…» → з'являється Бог → сміється → тягне героя вгору крізь стелі пекла → біом «Випробування».
// Самого біому ще немає: крок 'trials' — лише напис-заглушка, далі гра йде, як і раніше, у печеру наступного кола.
import { L } from '../i18n/index.js';

/** Після якого боса катсцена. */
export const FINALE_BOSS = 'plaksiy';
/** Скільки стель пекла пробиває герой. */
export const FINALE_CEILINGS = 3;
/** Дотик гортає крок лише після цього часу: тап зі стрибка не має проскочити репліку. */
export const FINALE_TAP_MS = 500;

// ms — скільки триває крок; who — хто говорить; tap — дотик гортає далі
const STEPS = [
  { id: 'zoom', ms: 1000 },
  { id: 'won', ms: 2400, who: 'hero', text: () => L('Нарешті я переміг!', 'I won at last!'), tap: true },
  { id: 'exhale', ms: 1500, tap: true },
  { id: 'dots', ms: 1800, who: 'hero', text: () => '...', tap: true },
  { id: 'god', ms: 1500 },
  { id: 'hello', ms: 3800, who: 'god', text: () => L('Привіт, сину мій! Я тобі ще декілька випробувань підготував.', 'Hello, my son! I have prepared a few more trials for you.'), tap: true },
  { id: 'laugh', ms: 1900, who: 'god', text: () => L('АХАХААХА!', 'AHAHAHAHA!'), tap: true },
  { id: 'lift', ms: 3400 },
  { id: 'trials', ms: 2600, tap: true },
];

/** Кроки з готовими текстами поточною мовою. */
export function finaleSteps() {
  return STEPS.map((s) => ({ ...s, text: s.text?.() ?? null }));
}

/** Чи крок закінчився: сам за часом або дотиком (tapped), якщо крок це дозволяє. */
export function finaleStepOver(step, elapsedMs, tapped = false) {
  return elapsedMs >= step.ms || (tapped && Boolean(step.tap) && elapsedMs >= FINALE_TAP_MS);
}

/** На якій частці кроку 'lift' герой пробиває i-ту стелю (0…FINALE_CEILINGS-1). */
export function ceilingAt(i) {
  return 0.3 + (i * 0.55) / (FINALE_CEILINGS - 1);
}
