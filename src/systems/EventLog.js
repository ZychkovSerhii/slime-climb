// Журнал останніх подій забігу для звіту про баг (фідбек-14, етап 0б): кільцевий буфер за часом гри.
// Чисті функції без Phaser: кожна повертає новий журнал. Що саме писати, вирішує game/BugJournal.js.
// Подія — { t, k, ...поля }: t — секунда забігу (час гри, на паузі стоїть), k — вид ('hit', 'lives', 'kill'…).
export const LOG_WINDOW_SEC = 30;
export const LOG_MAX = 150; // стеля і на випадок, коли за 30 с гине ціла хмара ворогів

const r1 = (x) => Math.round(x * 10) / 10;

export function createLog({ windowSec = LOG_WINDOW_SEC, max = LOG_MAX } = {}) {
  return { windowSec, max, events: [] };
}

/** Додає подію в момент t і викидає старше за вікно та зайве понад стелю (найстаріші). */
export function logEvent(log, t, kind, fields = {}) {
  const ev = { t: r1(t), k: kind, ...fields };
  const from = t - log.windowSec;
  const kept = log.events.filter((e) => e.t >= from);
  kept.push(ev);
  return { ...log, events: kept.slice(-log.max) };
}

/** Події за останні windowSec секунд на момент t (старі могли лишитися, якщо нових давно не було). */
export function recentEvents(log, t) {
  const from = t - log.windowSec;
  return log.events.filter((e) => e.t >= from);
}
