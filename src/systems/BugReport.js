// Клієнт звітів про баг (фідбек-14, етап 0б): відправка на Worker (POST /reports) і черга на телефоні, якщо немає мережі.
// ID — той самий, що в статистиці забігів (RunStats): звіт можна зв'язати з забігом у `runs`, але не з ніком.
// Звіт — явна дія гравця, тож іде й тоді, коли статистику вимкнено. Жодна функція не кидає.
import { playerId, postJson } from './Leaderboard.js';
import { STATS_ID_KEY } from './RunStats.js';

const PENDING_KEY = 'slime-climb.reports.pending';
export const MAX_PENDING_REPORTS = 3; // зі скриншотами це ~300 КБ у localStorage — більше не тримаємо

const read = (storage, key) => {
  try {
    return storage?.getItem(key) ?? null;
  } catch {
    return null;
  }
};
const write = (storage, key, value) => {
  try {
    if (value === null) storage?.removeItem(key);
    else storage?.setItem(key, value);
    return true;
  } catch {
    return false; // сховище повне чи зламане
  }
};

export function pendingReports(storage) {
  try {
    const q = JSON.parse(read(storage, PENDING_KEY) ?? '[]');
    return Array.isArray(q) ? q : [];
  } catch {
    return [];
  }
}

/** У чергу (переповнення викидає найстаріші). Не влізло в сховище — пробуємо без скриншота. true — збережено. */
export function enqueueReport(storage, report) {
  const q = [...pendingReports(storage), report].slice(-MAX_PENDING_REPORTS);
  if (write(storage, PENDING_KEY, JSON.stringify(q))) return true;
  const light = q.map((r) => ({ ...r, shot: null }));
  return write(storage, PENDING_KEY, JSON.stringify(light));
}

const post = (url, storage, report, net) =>
  postJson(`${url}/reports`, { id: playerId(storage, undefined, STATS_ID_KEY), ...report }, net);

/**
 * Надсилає звіт одразу. Статуси: 'sent', 'queued' (немає мережі чи сервер просить пізніше — лежить у черзі),
 * 'rejected' (сервер відкинув — не повторюємо), 'disabled' (адреси сервера немає), 'failed' (і в чергу не влізло).
 */
export async function sendReport(storage, report, { url = '', fetchFn, timeoutMs } = {}) {
  if (!url) return 'disabled';
  const r = await post(url, storage, report, { fetchFn, timeoutMs });
  if (r?.status === 200) return 'sent';
  if (r?.status === 400 || r?.status === 413 || r?.status === 422) return 'rejected';
  return enqueueReport(storage, report) ? 'queued' : 'failed';
}

/** Черга (меню кличе разом зі статистикою): по одному, доки сервер приймає. */
export async function flushReports(storage, { url = '', fetchFn, timeoutMs } = {}) {
  if (!url) return { status: 'disabled' };
  let sent = 0;
  for (const report of pendingReports(storage)) {
    const r = await post(url, storage, report, { fetchFn, timeoutMs });
    if (r?.status !== 200 && r?.status !== 400 && r?.status !== 413 && r?.status !== 422) return { status: 'later', sent };
    // прибираємо саме цей (за часом створення): новий звіт, доданий поки йшов запит, лишається
    const rest = pendingReports(storage).filter((x) => x?.at !== report?.at);
    write(storage, PENDING_KEY, rest.length ? JSON.stringify(rest) : null);
    if (r.status === 200) sent += 1;
  }
  return { status: sent ? 'sent' : 'empty', sent };
}
