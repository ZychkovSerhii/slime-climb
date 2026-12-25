// Вібрація телефона (огляд 2026-12-22): удар і смерть слизака. Без Phaser.
// navigator.vibrate працює в Android WebView з дозволом VIBRATE (AndroidManifest); де його немає — тихо нічого.
const OFF_KEY = 'slime-climb:vibroOff';

/** Візерунки: мс вібрації (або [вібрація, пауза, вібрація…]). */
export const BUZZ = { hurt: 60, death: [90, 60, 180] };

const nav = () => globalThis.navigator;

/** Чи є чим вібрувати: від цього залежить рядок у налаштуваннях. */
export const canVibrate = () => typeof nav()?.vibrate === 'function';

export function vibrationOn(storage) {
  try {
    return storage?.getItem(OFF_KEY) !== '1';
  } catch {
    return true;
  }
}

export function setVibration(storage, on) {
  try {
    if (on) storage?.removeItem(OFF_KEY);
    else storage?.setItem(OFF_KEY, '1');
  } catch { /* сховище зламалось — лишається як було */ }
}

/** Повертає true, якщо вібрацію запущено. Ніколи не кидає: гра важливіша. */
export function buzz(kind, storage) {
  try {
    if (!canVibrate() || !vibrationOn(storage)) return false;
    // до першого дотику браузер блокує вібрацію і пише помилку в консоль
    if (nav().userActivation && !nav().userActivation.hasBeenActive) return false;
    return nav().vibrate(BUZZ[kind]) !== false;
  } catch {
    return false;
  }
}
