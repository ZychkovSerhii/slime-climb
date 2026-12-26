import { PATCH_NOTES } from '../config/patchNotes.js';
import { isEn } from '../i18n/index.js';

const KEY = 'slime-climb.patchNotesSeen';

/** id найновішого патчноуту або null. */
export function latestId(notes = PATCH_NOTES) {
  return notes[0]?.id ?? null;
}

/**
 * Стрічка вікна: усі випуски, свіжий перший (патч 2026-12-26; доти, з 2026-12-06, показувався лише останній).
 * Англійською — лише випуски з перекладом (поле en, з 2026-12-18): старі існують тільки українською. [Claude]
 */
export function notesToShow(notes = PATCH_NOTES) {
  if (!isEn()) return notes;
  return notes.filter((n) => n.en).map((n) => ({ ...n, title: n.en.title, items: n.en.items }));
}

const MONTHS = {
  uk: ['січня', 'лютого', 'березня', 'квітня', 'травня', 'червня', 'липня', 'серпня', 'вересня', 'жовтня', 'листопада', 'грудня'],
  en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
};

/** Дата випуску з його id («2026-12-26-…» → «26 грудня 2026»); id без дати — порожньо. */
export function noteDate(id) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(id ?? '');
  if (!m) return '';
  return `${Number(m[3])} ${MONTHS[isEn() ? 'en' : 'uk'][Number(m[2]) - 1]} ${m[1]}`;
}

/** Показати вікно? Так, якщо найновіший запис ще не бачили на цьому пристрої (і при першій установці теж). */
export function shouldShowPatchNotes(storage, notes = PATCH_NOTES) {
  const id = latestId(notes);
  if (!id) return false;
  try {
    return storage?.getItem(KEY) !== id;
  } catch {
    return false; // сховище недоступне — не набридаємо вікном щоразу
  }
}

export function markPatchNotesSeen(storage, notes = PATCH_NOTES) {
  const id = latestId(notes);
  if (!id) return;
  try {
    storage?.setItem(KEY, id);
  } catch {
    /* сховище недоступне — нічого */
  }
}
