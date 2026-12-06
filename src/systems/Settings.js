// Налаштування гравця (етап 6a: сніг; етап 11: іскри лави; туман бамбука з 2026-12-06 запечено у фон; апскейл: HD-графіка). Сховище передається ззовні — localStorage або підробка в тестах.
const KEY = 'slime-climb.settings';

export function defaultSettings() {
  return { snow: true, embers: true };
}

/**
 * Перемикачі снігу, туману й іскор прибрано з меню (рішення користувача 2026-11-28: «усе за замовчуванням»), тож
 * збережене раніше «вимк.» більше не діє — завжди типові. storage лишився в підписі, щоб не чіпати виклики.
 */
export function loadSettings(_storage) {
  return defaultSettings();
}

/** Повертає true, якщо сховище прийняло запис. Ніколи не кидає. */
export function saveSettings(storage, settings) {
  try {
    if (!storage) return false;
    storage.setItem(KEY, JSON.stringify(settings));
    return true;
  } catch {
    return false;
  }
}
