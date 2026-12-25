import { BALANCE } from '../config/balance.js';

// Зброя слизака (чиста логіка, без Phaser). Патч 2026-12-25: зброя в руках одна — вкачана до кінця одразу замінює стару;
// кнопку перемикання й вікно «Куди поставити?» (етап 14) прибрано. slots лишився масивом з одного елемента:
// у такому вигляді його читають статистика забігів, журнал звітів і сервер. arsenal.main — зброя в руках
// (null для стандартної атаки): його читають Combat, WeaponView, стрибок чакри й тексти карток.

export const START = 'start';

/** Зброя в руках: id або null (стандартна атака). */
export function mainOf(a) {
  const w = a.slots[0];
  return w && w !== START ? w : null;
}

export function createSlots() {
  return { slots: [START] };
}

/**
 * Зброя щойно вкачана до кінця: стає в руки замість старої. Стара губить прогрес відкриття (її можна знайти знову),
 * а рівень прокачки (upgrades) зберігається. Не змінює вхід.
 */
export function weaponReady(a, weaponId) {
  const old = mainOf(a);
  if (old === weaponId) return a;
  const next = { ...a, slots: [weaponId], progress: old ? { ...a.progress, [old]: 0 } : a.progress, lastTaken: null };
  return { ...next, main: mainOf(next) };
}

/** Назва зброї в руках для карток (українською — ключ словника i18n/names.js). */
export function weaponTitle(weaponId) {
  return weaponId ? BALANCE.weapons[weaponId].name : 'Стандартна атака';
}
