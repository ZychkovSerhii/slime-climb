// Клієнт статистики забігів: перемикач, черга записів (RunRecord), відправка пачкою на Worker (POST /runs).
// ID пристрою — окремий від таблиці лідерів, щоб записи не зв'язувались із ніком.
// Жодна функція не кидає: мережа і сховище можуть зламатися, гра від цього не гальмує й не падає.
import { playerId, postJson } from './Leaderboard.js';

const ID_KEY = 'slime-climb.stats.id';
const OFF_KEY = 'slime-climb.stats.off';
const PENDING_KEY = 'slime-climb.stats.pending';
export const MAX_PENDING = 20;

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
  } catch { /* сховище зламалось — нічого */ }
};

export const statsEnabled = (storage) => read(storage, OFF_KEY) !== '1';

export function setStatsEnabled(storage, on) {
  write(storage, OFF_KEY, on ? null : '1');
  if (!on) write(storage, PENDING_KEY, null);
}

export function pendingRuns(storage) {
  try {
    const q = JSON.parse(read(storage, PENDING_KEY) ?? '[]');
    return Array.isArray(q) ? q : [];
  } catch {
    return [];
  }
}

/** У чергу; переповнення викидає найстаріші. Вимкнено — нічого. */
export function enqueueRun(storage, row) {
  if (!row || !statsEnabled(storage)) return;
  write(storage, PENDING_KEY, JSON.stringify([...pendingRuns(storage), row].slice(-MAX_PENDING)));
}

// прибирає лише надіслані: запис, доданий поки йшов запит, лишається
const dropSent = (storage, sent) => {
  const ids = new Set(sent.map((r) => r?.rid));
  const rest = pendingRuns(storage).filter((r) => !ids.has(r?.rid));
  write(storage, PENDING_KEY, rest.length ? JSON.stringify(rest) : null);
};

export async function flushRuns(storage, { url = '', fetchFn, timeoutMs } = {}) {
  if (!url || !statsEnabled(storage)) {
    if (url) write(storage, PENDING_KEY, null);
    return { status: 'disabled' };
  }
  const runs = pendingRuns(storage);
  if (!runs.length) return { status: 'empty' };
  const r = await postJson(`${url}/runs`, { id: playerId(storage, undefined, ID_KEY), runs }, { fetchFn, timeoutMs });
  if (r?.status === 200) {
    dropSent(storage, runs);
    return { status: 'sent' };
  }
  if (r?.status === 400 || r?.status === 422) {
    dropSent(storage, runs);
    return { status: 'rejected' };
  }
  if (r?.status === 429) return { status: 'later' };
  return { status: 'offline' };
}
