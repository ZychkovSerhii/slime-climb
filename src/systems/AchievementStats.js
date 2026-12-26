// Патч 2026-12-26: який відсоток гравців отримав кожне досягнення. Рахує сервер (GET /achievements) за даними
// статистики забігів: з пачкою забігів клієнт шле й свої досягнення (RunStats.flushRuns). Скільки гравців усього,
// сервер не каже. Немає мережі чи сервер ще старий — показуємо останню відповідь, а без неї — нічого.
import { getJson } from './Leaderboard.js';
import { PROGRESS_VERSION } from '../config/progressVersion.js';
import { L } from '../i18n/index.js';

const CACHE_KEY = 'slime-climb.ach.share';

const clean = (pct) => {
  if (!pct || typeof pct !== 'object' || Array.isArray(pct)) return null;
  return Object.fromEntries(Object.entries(pct).filter(([, v]) => Number.isFinite(v) && v >= 0 && v <= 100));
};

/** Остання відповідь сервера для цієї версії прогресу: { id: відсоток } або null. */
export function cachedShares(storage) {
  try {
    const c = JSON.parse(storage?.getItem(CACHE_KEY) ?? 'null');
    return c?.pv === PROGRESS_VERSION ? clean(c.pct) : null;
  } catch {
    return null;
  }
}

/** Свіжі відсотки; не вдалося — остання відповідь (або null). Не кидає. */
export async function fetchShares(storage, { url = '', fetchFn, timeoutMs } = {}) {
  if (!url) return null;
  const r = await getJson(`${url}/achievements`, { fetchFn, timeoutMs });
  const pct = r?.status === 200 ? clean(r.body?.pct) : null;
  if (!pct) return cachedShares(storage);
  try {
    storage?.setItem(CACHE_KEY, JSON.stringify({ pv: PROGRESS_VERSION, pct }));
  } catch { /* сховище зламалось — просто не запам'ятали */ }
  return pct;
}

/** Рядок над досягненням; pct == null (даних немає) — null. mine — є в самого гравця: тоді щонайменше «<1%», а не 0%. */
export function shareLine(pct, id, mine = false) {
  if (!pct) return null;
  const v = pct[id] ?? 0;
  const shown = (v > 0 || mine) && v < 1 ? '<1' : String(Math.round(v));
  return L(`Отримали ${shown}% гравців`, `Unlocked by ${shown}% of players`);
}
