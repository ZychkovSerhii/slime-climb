/** Секунди → «mm:ss». */
export function formatTime(sec) {
  const total = Math.max(0, Math.floor(sec));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

/** Українська форма слова за числом: 1 (не 11) — one, 2–4 (не 12–14) — few, решта — many. */
export function plural(n, one, few, many) {
  const t = n % 100;
  const d = n % 10;
  if (t >= 11 && t <= 14) return many;
  return d === 1 ? one : d >= 2 && d <= 4 ? few : many;
}

/** «1 життя / 3 життя / 5 життів» — число зі словом. */
export function livesUk(n) {
  return `${n} ${plural(n, 'життя', 'життя', 'життів')}`;
}
