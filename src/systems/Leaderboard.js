// Клієнт таблиці лідерів (етап 12): ID пристрою, нік, черга результату, запити до Worker'а.
// Сховище й fetch передаються ззовні (тести). Жодна функція не кидає: мережа і сховище можуть зламатися,
// гра від цього не має гальмувати чи падати.
import { isPlausible, validateNick } from './LeaderboardRules.js';
import { PROGRESS_VERSION } from '../config/progressVersion.js';
import { L } from '../i18n/index.js';

const ID_KEY = 'slime-climb.lb.id';
const NICK_KEY = 'slime-climb.lb.nick';
const PENDING_KEY = 'slime-climb.lb.pending';
const ASKED_KEY = 'slime-climb.lb.nickAsked';
const DEFAULT_TIMEOUT_MS = 5000;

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
    return false;
  }
};

/** Випадковий ID пристрою (16 hex), створюється один раз. Зі зламаним сховищем — новий щоразу. */
export function playerId(storage, random = Math.random, key = ID_KEY) {
  const saved = read(storage, key);
  if (saved && /^[0-9a-f]{16}$/.test(saved)) return saved;
  let id = '';
  for (let i = 0; i < 16; i++) id += Math.floor(random() * 16).toString(16);
  write(storage, key, id);
  return id;
}

export function loadNick(storage) {
  const v = validateNick(read(storage, NICK_KEY));
  return v.ok ? v.nick : null;
}

/**
 * Нік за замовчуванням (фідбек-14 етап 1б): «Гравець-» + 4 цифри з ID. Не зберігається як нік гравця,
 * тож видно, що свого ніку він ще не обрав. [Claude] Не «Гравець 1, 2…»: номер вимагав би лічильника на сервері
 * і показував би, скільки людей грає. Цифри, а не hex: «E6A», «EBA» фільтр мату читає як лайку.
 */
export function autoNick(id) {
  const n = parseInt(String(id).slice(0, 6), 16);
  const digits = String(Number.isFinite(n) ? n % 10000 : 0).padStart(4, '0');
  return L(`Гравець-${digits}`, `Player-${digits}`);
}

/**
 * Фідбек-14 етап 1в: запропонувати нік при першому вході? Так, якщо свого ніку немає і ще не питали.
 * Зі зламаним сховищем — ні (інакше вікно вискакувало б щоразу).
 */
export function shouldAskNick(storage) {
  if (loadNick(storage)) return false;
  try {
    return storage?.getItem(ASKED_KEY) !== '1';
  } catch {
    return false;
  }
}

/** Вікно ніку показано (зберіг чи пропустив) — більше не питати. */
export function markNickAsked(storage) {
  write(storage, ASKED_KEY, '1');
}

/** Нік для таблиці: свій або автонік; auto — свого ще немає (✎ підказує, що його можна змінити). */
export function currentNick(storage) {
  const own = loadNick(storage);
  return own ? { nick: own, auto: false } : { nick: autoNick(playerId(storage)), auto: true };
}

export function saveNick(storage, nick) {
  const v = validateNick(nick);
  return v.ok && write(storage, NICK_KEY, v.nick);
}

export function pendingResult(storage) {
  try {
    const r = JSON.parse(read(storage, PENDING_KEY) ?? 'null');
    return isPlausible(r) ? { height: r.height, timeSec: r.timeSec } : null;
  } catch {
    return null;
  }
}

/** Ставить результат у чергу, якщо він кращий за той, що вже чекає. Неправдоподібний — ігнорує. */
export function enqueueResult(storage, { height, timeSec }) {
  const r = { height, timeSec };
  if (!isPlausible(r)) return;
  const old = pendingResult(storage);
  if (old && old.height >= height) return;
  write(storage, PENDING_KEY, JSON.stringify(r));
}

/** fetch з таймаутом; повертає {status, body} або null (мережа, таймаут, не-JSON). */
async function request(url, init, { fetchFn = globalThis.fetch, timeoutMs = DEFAULT_TIMEOUT_MS } = {}) {
  const ctrl = typeof AbortController === 'function' ? new AbortController() : null;
  let timer;
  const timeout = new Promise((resolve) => {
    timer = setTimeout(() => {
      ctrl?.abort();
      resolve(null);
    }, timeoutMs);
  });
  const run = (async () => {
    try {
      const res = await fetchFn(url, { ...init, signal: ctrl?.signal });
      const body = await res.json();
      return { status: res.status, body };
    } catch {
      return null;
    }
  })();
  try {
    return await Promise.race([run, timeout]);
  } finally {
    clearTimeout(timer);
  }
}

const jsonPost = (body) => ({ method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

/** POST JSON з таймаутом; {status, body} або null. Спільне з RunStats. */
export const postJson = (url, body, opts) => request(url, jsonPost(body), opts);

/** GET JSON з таймаутом; {status, body} або null. Спільне з AchievementStats. */
export const getJson = (url, opts) => request(url, { method: 'GET' }, opts);

/** Надсилає результат із черги. Див. statusLine щодо статусів. */
export async function flush(storage, { url = '', fetchFn, timeoutMs } = {}) {
  if (!url) return { status: 'disabled' };
  const pending = pendingResult(storage);
  if (!pending) return { status: 'empty' };
  // фідбек-14 етап 1б: без свого ніку — автонік (раніше результат без ніку не йшов зовсім)
  const { nick, auto } = currentNick(storage);
  const r = await request(`${url}/score`, jsonPost({ id: playerId(storage), nick, ...pending, pv: PROGRESS_VERSION }), { fetchFn, timeoutMs });
  if (r?.status === 200 && Number.isInteger(r.body?.rank)) {
    write(storage, PENDING_KEY, null);
    return { status: 'sent', rank: r.body.rank, best: r.body.best, auto };
  }
  // 422 — і результат старої версії гри (pv): сервер його вже не прийме
  if (r?.status === 400 || r?.status === 422) {
    write(storage, PENDING_KEY, null);
    return { status: 'rejected' };
  }
  // 429 — забіги частіше ніж раз на 20 с: сервер живий, результат лишається в черзі
  if (r?.status === 429) return { status: 'later' };
  return { status: 'offline' };
}

export async function fetchTop(storage, { url = '', fetchFn, timeoutMs } = {}) {
  if (!url) return { status: 'disabled' };
  const r = await request(`${url}/top?id=${playerId(storage)}`, { method: 'GET' }, { fetchFn, timeoutMs });
  if (r?.status !== 200 || !Array.isArray(r.body?.top)) return { status: 'offline' };
  return { status: 'ok', top: r.body.top, me: r.body.me ?? null };
}

/** Зберігає нік локально (навіть офлайн) і повідомляє сервер. */
export async function sendNick(storage, raw, { url = '', fetchFn, timeoutMs } = {}) {
  const v = validateNick(raw);
  if (!v.ok) return 'invalid';
  saveNick(storage, v.nick);
  if (!url) return 'disabled';
  const r = await request(`${url}/nick`, jsonPost({ id: playerId(storage), nick: v.nick }), { fetchFn, timeoutMs });
  if (r?.status === 200) return 'ok';
  if (r?.status === 422) return 'invalid';
  return 'offline';
}

/** Рядок на екрані кінця забігу. result — відповідь flush або ще немає (надсилається). */
export function statusLine({ eligible, result }) {
  if (!eligible) return L('Не Норма — у таблицю не йде', 'Not Normal — not sent to the leaderboard');
  if (!result) return L('Надсилається…', 'Sending…');
  switch (result.status) {
    case 'sent': return result.auto ? L(`Твоє місце: ${result.rank} · ✎ свій нік`, `Your place: ${result.rank} · ✎ your nick`) : L(`Твоє місце: ${result.rank}`, `Your place: ${result.rank}`);
    case 'rejected': return L('Результат не прийнято', 'Result rejected');
    case 'offline': return L('Офлайн — надішлемо пізніше', 'Offline — we will send it later');
    case 'later': return L('Надішлемо трохи згодом', 'We will send it a bit later');
    default: return '';
  }
}
