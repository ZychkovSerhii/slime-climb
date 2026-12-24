// Прогрес з нуля в новій версії гри (src/config/progressVersion.js). Чиста функція: сховище передається ззовні.
// Обнуляємо те, що гравець заробив грою: рекорд, мета-прогрес (Кроки, скіни, вбивства, досягнення)
// і результат, що чекає відправки на сервер (сервер його вже не прийме).
// Лишаємо: нік і ID (таблиця лідерів, статистика), налаштування, звук, «Що нового», чергу статистики й звітів.
const VERSION_KEY = 'slime-climb.progressVersion';
export const PROGRESS_KEYS = ['slime-climb.highScore', 'slime-climb.meta', 'slime-climb.lb.pending'];

/** Якщо збережена версія прогресу не та — стирає прогрес і запам'ятовує нову. Повертає true, якщо стерто. Не кидає. */
export function resetProgressOnNewVersion(storage, version) {
  try {
    if (!storage || storage.getItem(VERSION_KEY) === String(version)) return false;
    for (const key of PROGRESS_KEYS) storage.removeItem(key);
    storage.setItem(VERSION_KEY, String(version));
    return true;
  } catch {
    return false; // сховище недоступне — прогресу там однаково немає
  }
}
