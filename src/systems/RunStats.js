// Клієнт статистики забігів: перемикач, черга записів (RunRecord), відправка пачкою на Worker (POST /runs).
// ID пристрою — окремий від таблиці лідерів, щоб записи не зв'язувались із ніком.
// Жодна функція не кидає: мережа і сховище можуть зламатися, гра від цього не гальмує й не падає.
import { playerId, postJson } from './Leaderboard.js';
import { loadMeta } from './Meta.js';
import { PROGRESS_VERSION } from '../config/progressVersion.js';

export const STATS_ID_KEY = 'slime-climb.stats.id';
const OFF_KEY = 'slime-climb.stats.off';
const PENDING_KEY = 'slime-climb.stats.pending';
const RUN_NO_KEY = 'slime-climb.stats.runNo';
// версія сервера з останньої відповіді: кинуті забіги (outcome 'quit') шлемо лише серверу v2+ — старий Worker
// примусово писав outcome 'dead', і кинутий забіг став би «смертю» в статистиці
const SERVER_V_KEY = 'slime-climb.stats.serverV';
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

/** Котрий це забіг на пристрої (1, 2, …): лічильник у сховищі; сховище зламалось — null. */
export function nextRunNo(storage) {
  const n = Number.parseInt(read(storage, RUN_NO_KEY) ?? '0', 10);
  const next = (Number.isFinite(n) && n >= 0 ? n : 0) + 1;
  write(storage, RUN_NO_KEY, String(next));
  return read(storage, RUN_NO_KEY) === String(next) ? next : null;
}

export const serverTakesQuits = (storage) => Number(read(storage, SERVER_V_KEY) ?? 0) >= 2;

/** У чергу; переповнення викидає найстаріші. Вимкнено — нічого. Кинутий забіг — лише якщо сервер уже v2. */
export function enqueueRun(storage, row) {
  if (!row || !statsEnabled(storage)) return;
  if (row.outcome === 'quit' && !serverTakesQuits(storage)) return;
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
  // патч 2026-12-26: разом із забігами — свої досягнення, з них сервер рахує «отримали N% гравців»
  const ach = Object.keys(loadMeta(storage).achievements);
  const r = await postJson(`${url}/runs`, { id: playerId(storage, undefined, STATS_ID_KEY), runs, pv: PROGRESS_VERSION, ach }, { fetchFn, timeoutMs });
  if (r?.status === 200) {
    if (Number.isInteger(r.body?.v)) write(storage, SERVER_V_KEY, String(r.body.v));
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
