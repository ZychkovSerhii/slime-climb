// Патч 2026-12-21: мова інтерфейсу UK/EN. Джерело тексту — українська в коді; англійська поруч:
//   L('Магазин', 'Shop') — короткий рядок чи шаблон з числами (обидві мови в одному місці);
//   tn('Сокира Рагнара') — назва з даних (зброя, боси, вороги, картки, скіни): словник i18n/names.js.
// Без перекладу показується українська — гра не ламається. Мова зберігається в localStorage.
import { EN_NAMES } from './names.js';

export const LANGS = ['uk', 'en'];
const KEY = 'slime-climb:lang';

let current = null;

function store() {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

/** Поточна мова: 'uk' (типово) або 'en'. */
export function getLang() {
  if (!current) {
    let saved = null;
    try {
      saved = store()?.getItem(KEY) ?? null;
    } catch {
      saved = null;
    }
    current = LANGS.includes(saved) ? saved : 'uk';
  }
  return current;
}

/** Змінити мову; повертає true, якщо збережено. Сцени перебудовуються самі (кличе той, хто перемикає). */
export function setLang(lang) {
  current = LANGS.includes(lang) ? lang : 'uk';
  try {
    store()?.setItem(KEY, current);
    return true;
  } catch {
    return false;
  }
}

/** Лише для тестів: скинути кеш мови (наступний getLang перечитає сховище). */
export function resetLangCache() {
  current = null;
}

export const isEn = () => getLang() === 'en';

/** Рядок поточною мовою: uk — завжди, en — якщо є. */
export function L(uk, en) {
  return isEn() && en != null ? en : uk;
}

/** Назва з даних поточною мовою (словник EN_NAMES; немає — українська). */
export function tn(uk) {
  if (!isEn() || uk == null) return uk;
  return EN_NAMES[uk] ?? uk;
}

/** Англійський порядковий: 1st, 2nd, 3rd, 4th, 11th, 22nd… («кожен 3-й» → «every 3rd»). */
export function ord(n) {
  const t = n % 100;
  if (t >= 11 && t <= 13) return `${n}th`;
  return `${n}${{ 1: 'st', 2: 'nd', 3: 'rd' }[n % 10] ?? 'th'}`;
}
