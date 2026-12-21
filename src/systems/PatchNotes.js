import { PATCH_NOTES } from '../config/patchNotes.js';
import { isEn } from '../i18n/index.js';

const KEY = 'slime-climb.patchNotesSeen';

/** id найновішого патчноуту або null. */
export function latestId(notes = PATCH_NOTES) {
  return notes[0]?.id ?? null;
}

/** Що показати у вікні: лише останнє оновлення (рішення користувача 2026-12-06), не всю історію. */
export function notesToShow(notes = PATCH_NOTES) {
  // патч 2026-12-21: англійською — переклад із поля en (є лише у свіжих випусках; старі показуються як є)
  return notes.slice(0, 1).map((n) => (isEn() && n.en ? { ...n, title: n.en.title, items: n.en.items } : n));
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
