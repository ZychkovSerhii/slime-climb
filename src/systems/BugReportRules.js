// Звіт про баг (фідбек-14, етап 0б): форма і межі — спільні для гри (systems/BugReport.js) і сервера (server/src/index.js).
// Чисте: без Phaser і мережі. Пропускає лише відомі поля з обрізаними рядками й списками — решта в базу не потрапляє.
export const TEXT_MAX = 300;
// скриншот — JPEG у data URL; гра стискає до ширини SHOT_WIDTH, звичайно виходить 30–90 КБ
export const SHOT_MAX = 180_000;
export const SHOT_WIDTH = 540;
export const BODY_MAX = 200_000; // увесь запит; більше — сервер відкидає не читаючи
export const LOG_MAX_EVENTS = 150;
const SHOT_RE = /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/;
const BUILD_RE = /^[0-9a-z]{1,12}$/;

const str = (x, max = 24) => (typeof x === 'string' ? x.slice(0, max) : null);
const num = (x) => (Number.isFinite(x) ? Math.round(x * 10) / 10 : null);
const int = (x, max = 1_000_000) => (Number.isInteger(x) && x >= 0 ? Math.min(x, max) : null);

/** Текст гравця: керувальні символи геть (крім переносу рядка), пробіли по краях геть, не довше TEXT_MAX. */
export function cleanText(s) {
  if (typeof s !== 'string') return '';
  // eslint-disable-next-line no-control-regex
  return s.replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, '').trim().slice(0, TEXT_MAX);
}

/** Подія журналу (systems/EventLog.js): t і k обов'язкові, ще до 4 полів — короткі рядки або числа. */
function cleanEvent(e) {
  if (!e || typeof e !== 'object' || Array.isArray(e)) return null;
  const t = num(e.t);
  const k = str(e.k, 12);
  if (t == null || !k) return null;
  const out = { t, k };
  let extra = 0;
  for (const [key, v] of Object.entries(e)) {
    if (key === 't' || key === 'k' || extra >= 4 || key.length > 12) continue;
    const clean = typeof v === 'string' ? str(v) : num(v);
    if (clean == null) continue;
    out[key] = clean;
    extra += 1;
  }
  return out;
}

const DEV_STR = { platform: 12, maker: 32, model: 32, os: 12, osVer: 16, webView: 24, screen: 12, lang: 12 };
const DEV_NUM = ['dpr', 'memGb', 'cores'];

/** Пристрій (systems/DeviceInfo.js) — ті самі поля, що в статистиці забігів. */
export function cleanDevice(d) {
  if (!d || typeof d !== 'object' || Array.isArray(d)) return null;
  const out = {};
  for (const [k, max] of Object.entries(DEV_STR)) out[k] = str(d[k], max);
  for (const k of DEV_NUM) out[k] = num(d[k]) != null && d[k] >= 0 && d[k] < 1000 ? d[k] : null;
  out.virtual = typeof d.virtual === 'boolean' ? d.virtual : null;
  return out;
}

function cleanState(st) {
  const s0 = st && typeof st === 'object' && !Array.isArray(st) ? st : {};
  const picks = {};
  for (const [k, v] of Object.entries(s0.picks && typeof s0.picks === 'object' ? s0.picks : {}).slice(0, 40)) {
    const n = int(v, 999);
    if (n != null) picks[k.slice(0, 24)] = n;
  }
  const boss = s0.boss && typeof s0.boss === 'object' ? { type: str(s0.boss.type), hp: num(s0.boss.hp) } : null;
  return {
    t: num(s0.t), biome: str(s0.biome), stage: str(s0.stage), loop: int(s0.loop, 99), variant: str(s0.variant, 16),
    boss, lives: int(s0.lives, 99), maxLives: int(s0.maxLives, 99), level: int(s0.level, 999),
    slots: Array.isArray(s0.slots) ? s0.slots.slice(0, 2).map((x) => str(x)) : [],
    picks, forms: Array.isArray(s0.forms) ? s0.forms.slice(0, 8).map((x) => str(x)).filter(Boolean) : [],
    paused: typeof s0.paused === 'boolean' ? s0.paused : null, dead: typeof s0.dead === 'boolean' ? s0.dead : null,
    params: str(s0.params, 80), // параметри URL (?kazan=1…) — на телефоні порожньо
  };
}

/**
 * Перевірка й чистка звіту. Повертає чистий об'єкт або null (немає збірки, зламаний скриншот, порожній звіт).
 * Скриншот не той формат чи завеликий — звіт лишається, скриншот відкидається (shotDropped: true).
 */
export function sanitizeReport(r) {
  if (!r || typeof r !== 'object' || Array.isArray(r)) return null;
  if (typeof r.build !== 'string' || !BUILD_RE.test(r.build)) return null;
  const shotOk = typeof r.shot === 'string' && r.shot.length <= SHOT_MAX && SHOT_RE.test(r.shot);
  const log = Array.isArray(r.log) ? r.log.slice(-LOG_MAX_EVENTS).map(cleanEvent).filter(Boolean) : [];
  return {
    build: r.build, text: cleanText(r.text), shot: shotOk ? r.shot : null, shotDropped: r.shot != null && !shotOk,
    dev: cleanDevice(r.dev), state: cleanState(r.state), log,
  };
}
