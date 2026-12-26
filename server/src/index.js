// Cloudflare Worker таблиці лідерів (етап 12). D1: binding DB, схема — server/schema.sql.
// Правила (нік, мат, правдоподібність) — ті самі, що в грі: src/systems/LeaderboardRules.js.
import { isPlausible, validateNick } from '../../src/systems/LeaderboardRules.js';
import { heightPoints } from '../../src/systems/Score.js';
import { BODY_MAX, cleanDevice, sanitizeReport } from '../../src/systems/BugReportRules.js';
import { PROGRESS_VERSION as PV } from '../../src/config/progressVersion.js';

const TOP_LIMIT = 50;
const MIN_GAP_MS = 20_000;
const ID_RE = /^[0-9a-f]{16}$/;
const ALLOWED_ORIGIN = /^(https:\/\/localhost|capacitor:\/\/localhost|http:\/\/(localhost|127\.0\.0\.1)(:\d+)?)$/;

function corsHeaders(request) {
  const origin = request.headers.get('Origin');
  if (!origin || !ALLOWED_ORIGIN.test(origin)) return {};
  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    Vary: 'Origin',
  };
}

const json = (request, status, body) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', ...corsHeaders(request) } });

async function readBody(request) {
  try {
    const b = await request.json();
    return b && typeof b === 'object' && !Array.isArray(b) ? b : null;
  } catch {
    return null;
  }
}

/**
 * Перевірка тіла: id і нік; ліміт частоти окремо для результатів (last_submit_at) і ніків (nick_at),
 * щоб щойно збережений нік не блокував результат забігу. Повертає {nick} або {error: Response}.
 */
async function checkCommon(request, env, body, now, column) {
  if (!body || !ID_RE.test(body.id ?? '')) return { error: json(request, 400, { error: 'bad_request' }) };
  const v = validateNick(body.nick);
  if (!v.ok) return { error: json(request, 422, { error: v.error }) };
  const row = await env.DB.prepare(`SELECT ${column} AS at FROM leaders WHERE pv = ? AND id = ?`).bind(PV, body.id).first();
  if (row && now - row.at < MIN_GAP_MS) return { error: json(request, 429, { error: 'too_often' }) };
  return { nick: v.nick };
}

async function rankOf(env, id) {
  const me = await env.DB.prepare('SELECT height, updated_at FROM leaders WHERE pv = ? AND id = ?').bind(PV, id).first();
  if (!me || me.height <= 0) return null;
  const r = await env.DB
    .prepare('SELECT COUNT(*) AS n FROM leaders WHERE pv = ?3 AND (height > ?1 OR (height = ?1 AND updated_at < ?2))')
    .bind(me.height, me.updated_at, PV)
    .first();
  return { rank: Number(r.n) + 1, height: me.height };
}

async function postScore(request, env, now) {
  const body = await readBody(request);
  const c = await checkCommon(request, env, body, now, 'last_submit_at');
  if (c.error) return c.error;
  // результати лише поточної версії гри (рішення користувача 2026-12-04): старий APK — 422, клієнт викидає з черги
  if (body.pv !== PV) return json(request, 422, { error: 'old_version' });
  const run = { height: body.height, timeSec: body.timeSec };
  if (!isPlausible(run)) return json(request, 422, { error: 'implausible' });
  await env.DB
    .prepare(
      `INSERT INTO leaders (pv, id, nick, height, time_sec, updated_at, last_submit_at) VALUES (?6, ?1, ?2, ?3, ?4, ?5, ?5)
       ON CONFLICT(pv, id) DO UPDATE SET
         nick = excluded.nick,
         time_sec = CASE WHEN excluded.height > leaders.height THEN excluded.time_sec ELSE leaders.time_sec END,
         updated_at = CASE WHEN excluded.height > leaders.height THEN excluded.updated_at ELSE leaders.updated_at END,
         height = MAX(leaders.height, excluded.height),
         last_submit_at = excluded.last_submit_at`,
    )
    .bind(body.id, c.nick, run.height, Math.round(run.timeSec), now, PV)
    .run();
  const me = await rankOf(env, body.id);
  return json(request, 200, { rank: me?.rank ?? 0, best: me?.height ?? 0 });
}

async function postNick(request, env, now) {
  const body = await readBody(request);
  const c = await checkCommon(request, env, body, now, 'nick_at');
  if (c.error) return c.error;
  await env.DB
    .prepare(
      `INSERT INTO leaders (pv, id, nick, height, time_sec, updated_at, last_submit_at, nick_at) VALUES (?4, ?1, ?2, 0, 0, ?3, 0, ?3)
       ON CONFLICT(pv, id) DO UPDATE SET nick = excluded.nick, nick_at = excluded.nick_at`,
    )
    .bind(body.id, c.nick, now, PV)
    .run();
  return json(request, 200, { ok: true });
}

async function getTop(request, env, url) {
  const { results } = await env.DB
    .prepare('SELECT nick, height FROM leaders WHERE pv = ? AND height > 0 ORDER BY height DESC, updated_at ASC LIMIT ?')
    .bind(PV, TOP_LIMIT)
    .all();
  const id = url.searchParams.get('id') ?? '';
  const me = ID_RE.test(id) ? await rankOf(env, id) : null;
  return json(request, 200, { top: results.map((r) => ({ nick: r.nick, height: r.height })), me });
}

// Статистика забігів (src/systems/RunStats.js): пачка 1–20 записів, невалідні відкидаються поштучно.
const MAX_RUNS = 20;
const MAX_RUN_T = 7200;
// запас: забіг v2 ~1800 символів; v3 (біоми кожного кола, картки-лічильники) довгий — до ~5000;
// v4 (запропоновані картки, шкода за джерелом) на 3 кола — до ~9500, тож стеля 16000 (D1 тримає рядки до 2 МБ)
const MAX_DATA = 16000;
// спільна стеля на всі пристрої: ID вигадує клієнт, тож без неї скрипт заллє D1 (спільну з таблицею лідерів)
const RUNS_PER_HOUR = 300;
const HOUR_MS = 3_600_000;
const BUILD_RE = /^[0-9a-z]{1,12}$/;
const RID_RE = /^[0-9]{1,16}$/;
const intOrNull = (x) => (Number.isFinite(x) ? Math.round(x) : null);

const str = (x, max = 24) => (typeof x === 'string' ? x.slice(0, max) : null);
const num = (x) => (Number.isFinite(x) ? x : null);
// версія протоколу /runs у відповіді: з v2 клієнт шле й кинуті забіги (outcome 'quit')
const RUNS_V = 2;
const OUTCOMES = new Set(['dead', 'quit']);
// пристрій (src/systems/DeviceInfo.js): лише відомі поля — спільна чистка зі звітами «Баг?»
const sanitizeDev = cleanDevice;
const count = (x) => (Number.isInteger(x) && x >= 0 ? Math.min(x, 1_000_000) : null);

const obj = (x) => (x && typeof x === 'object' && !Array.isArray(x) ? x : {});
/** Словник «назва → лічильник» (удари, картки, Шаги за джерелом): до max ключів, ключ ≤ 24, ціле 0…cap. */
function counts(x, max, cap = 9999) {
  const out = {};
  for (const [k, v] of Object.entries(obj(x)).slice(0, max)) if (Number.isInteger(v) && v >= 0) out[k.slice(0, 24)] = Math.min(v, cap);
  return out;
}
const ONE_HP = ['n', 'healed', 'died', 'form', 'invis'];

/** Лише відомі поля з обрізаними списками: невідоме й зайве не потрапляє в базу; skill/picks — завжди люди, outcome — dead|quit. */
function sanitizeRun(r) {
  // v3 шле лічильники {id: n}, старі клієнти — масив (стеля 60)
  const cards = Array.isArray(r.cards) ? r.cards.slice(0, 60).map((c) => str(c)).filter(Boolean) : counts(r.cards, 120);
  const hits = counts(r.hits, 30);
  const bosses = {};
  for (const [k, v] of Object.entries(obj(r.bosses)).slice(0, 40)) {
    if (v && typeof v === 'object') bosses[k.slice(0, 24)] = { reachedT: num(v.reachedT), killedT: num(v.killedT) };
  }
  const biomes = {};
  for (const [k, v] of Object.entries(obj(r.biomes)).slice(0, 40)) {
    if (v && typeof v === 'object') biomes[k.slice(0, 24)] = { t: num(v.t), hits: counts(v.hits, 20) };
  }
  const oneHp = r.oneHp && typeof r.oneHp === 'object' ? Object.fromEntries(ONE_HP.map((k) => [k, count(r.oneHp[k]) ?? 0])) : null;
  const slots = Array.isArray(r.slots) ? r.slots.slice(0, 2).map((x) => str(x)) : [];
  const outcome = OUTCOMES.has(r.outcome) ? r.outcome : 'dead';
  return {
    rid: r.rid, build: r.build, variant: r.variant, skill: 'human', picks: 'human', outcome,
    t: r.t, steps: intOrNull(r.steps), distancePx: r.distancePx, biome: str(r.biome), stage: str(r.stage), loop: intOrNull(r.loop),
    killer: outcome === 'dead' ? str(r.killer) : null, maxLevel: intOrNull(r.maxLevel), cards, bosses, hits, slots, fps: intOrNull(r.fps),
    jumps: count(r.jumps), charged: count(r.charged), pauses: count(r.pauses), pauseFrom: counts(r.pauseFrom, 5), pauseSec: count(r.pauseSec),
    offered: counts(r.offered, 120), dmg: counts(r.dmg, 45, 1_000_000_000), dmgBoss: counts(r.dmgBoss, 45, 1_000_000_000), // трофеї-5: +9 джерел шкоди (стеля була 30)
    runNo: count(r.runNo), dev: sanitizeDev(r.dev),
    v: intOrNull(r.v), biomes, stepsFrom: counts(r.stepsFrom, 10, 1_000_000), xpFrom: counts(r.xpFrom, 10, 10_000_000),
    forms: counts(r.forms, 10), invis: count(r.invis), oneHp,
  };
}

function validRun(r) {
  if (!r || typeof r !== 'object' || Array.isArray(r)) return null;
  const { rid, build, variant, t, distancePx } = r;
  if (typeof rid !== 'string' || !RID_RE.test(rid)) return null;
  if (typeof build !== 'string' || !BUILD_RE.test(build)) return null;
  if (typeof variant !== 'string' || !variant || variant.length > 16) return null;
  if (typeof t !== 'number' || !Number.isFinite(t) || t < 0 || t > MAX_RUN_T) return null;
  if (!Number.isInteger(distancePx) || distancePx < 0) return null;
  if (!isPlausible({ height: heightPoints(distancePx), timeSec: t })) return null;
  const clean = sanitizeRun(r);
  const data = JSON.stringify(clean);
  if (data.length > MAX_DATA) return null;
  return { ...clean, data };
}

// Досягнення (патч 2026-12-26): їдуть разом із забігами; відсоток — від гравців поточної версії прогресу, що надіслали хоч один забіг.
const ACH_RE = /^[A-Za-z0-9]{1,24}$/;
const MAX_ACH = 80;
const PCT_CACHE_S = 300;

async function saveAchievements(env, body, now) {
  if (body.pv !== PV || !Array.isArray(body.ach)) return; // старий клієнт
  const ids = [...new Set(body.ach.slice(0, MAX_ACH).filter((x) => typeof x === 'string' && ACH_RE.test(x)))];
  await env.DB
    .prepare(
      `INSERT INTO achievements (pv, device, ids, updated_at) VALUES (?1, ?2, ?3, ?4)
       ON CONFLICT(pv, device) DO UPDATE SET ids = excluded.ids, updated_at = excluded.updated_at`,
    )
    .bind(PV, body.id, JSON.stringify(ids), now)
    .run();
}

/** { pct: { id: відсоток } }; ще ніхто не звітував — pct: null. Скільки гравців усього, не розкриваємо. */
async function getAchievements(request, env) {
  const all = await env.DB.prepare('SELECT COUNT(*) AS n FROM achievements WHERE pv = ?').bind(PV).first();
  const players = Number(all?.n ?? 0);
  let pct = null;
  if (players > 0) {
    const { results } = await env.DB
      .prepare('SELECT j.value AS id, COUNT(*) AS n FROM achievements a, json_each(a.ids) j WHERE a.pv = ? GROUP BY j.value ORDER BY n DESC LIMIT ?')
      .bind(PV, MAX_ACH)
      .all();
    pct = Object.fromEntries(results.map((r) => [r.id, Math.round((1000 * Number(r.n)) / players) / 10]));
  }
  const res = json(request, 200, { pct });
  res.headers.set('Cache-Control', `public, max-age=${PCT_CACHE_S}`);
  return res;
}

async function postRuns(request, env, now) {
  const body = await readBody(request);
  const list = body?.runs;
  if (!body || !ID_RE.test(body.id ?? '') || !Array.isArray(list) || list.length < 1 || list.length > MAX_RUNS) {
    return json(request, 400, { error: 'bad_request' });
  }
  const last = await env.DB.prepare('SELECT MAX(created_at) AS at FROM runs WHERE device = ?').bind(body.id).first();
  if (last?.at != null && now - last.at < MIN_GAP_MS) return json(request, 429, { error: 'too_often' });
  const recent = await env.DB.prepare('SELECT COUNT(*) AS n FROM runs WHERE created_at > ?').bind(now - HOUR_MS).first();
  if (Number(recent?.n ?? 0) >= RUNS_PER_HOUR) return json(request, 429, { error: 'too_often' });
  let saved = 0;
  let dropped = 0;
  for (const raw of list) {
    const v = validRun(raw);
    if (!v) {
      dropped += 1;
      continue;
    }
    const res = await env.DB
      .prepare(
        `INSERT OR IGNORE INTO runs (device, rid, build, variant, t, distance_px, biome, loop, killer, max_level, fps, data, created_at)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13)`,
      )
      .bind(body.id, v.rid, v.build, v.variant, v.t, v.distancePx, v.biome, v.loop, v.killer, v.maxLevel, v.fps, v.data, now)
      .run();
    saved += res?.meta?.changes ?? 0;
  }
  // лише від пристрою з хоч одним справжнім забігом; збій тут не має губити забіги
  if (dropped < list.length) {
    try {
      await saveAchievements(env, body, now);
    } catch { /* таблиці ще немає — відсотки зачекають */ }
  }
  return json(request, 200, { saved, dropped, v: RUNS_V });
}

// Звіти «Баг?» (фідбек-14, етап 0б): src/systems/BugReportRules.js — та сама чистка, що в грі.
const REPORTS_PER_DEVICE_HOUR = 5;
// спільна стеля: ID вигадує клієнт, тож без неї скрипт заллє D1 скриншотами (60 × 200 КБ = 12 МБ на годину максимум)
const REPORTS_PER_HOUR = 60;

async function postReport(request, env, now) {
  const declared = Number(request.headers.get('Content-Length') ?? 0);
  if (declared > BODY_MAX) return json(request, 413, { error: 'too_large' });
  let raw;
  try {
    raw = await request.text();
  } catch {
    return json(request, 400, { error: 'bad_request' });
  }
  if (raw.length > BODY_MAX) return json(request, 413, { error: 'too_large' });
  let body;
  try {
    body = JSON.parse(raw);
  } catch {
    return json(request, 400, { error: 'bad_request' });
  }
  if (!body || typeof body !== 'object' || !ID_RE.test(body.id ?? '')) return json(request, 400, { error: 'bad_request' });
  const r = sanitizeReport(body);
  if (!r) return json(request, 422, { error: 'invalid' });
  const mine = await env.DB
    .prepare('SELECT COUNT(*) AS n FROM reports WHERE device = ? AND created_at > ?')
    .bind(body.id, now - HOUR_MS)
    .first();
  if (Number(mine?.n ?? 0) >= REPORTS_PER_DEVICE_HOUR) return json(request, 429, { error: 'too_often' });
  const all = await env.DB.prepare('SELECT COUNT(*) AS n FROM reports WHERE created_at > ?').bind(now - HOUR_MS).first();
  if (Number(all?.n ?? 0) >= REPORTS_PER_HOUR) return json(request, 429, { error: 'too_often' });
  const data = JSON.stringify({ state: r.state, log: r.log, dev: r.dev, shotDropped: r.shotDropped });
  await env.DB
    .prepare(
      `INSERT INTO reports (device, build, t, biome, loop, text, data, shot, created_at)
       VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9)`,
    )
    .bind(body.id, r.build, r.state.t, r.state.biome, r.state.loop, r.text, data, r.shot, now)
    .run();
  return json(request, 200, { ok: true, shot: Boolean(r.shot) });
}

/** Обробник з явним часом — для тестів. */
export async function handle(request, env, now) {
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: corsHeaders(request) });
  const url = new URL(request.url);
  try {
    if (request.method === 'POST' && url.pathname === '/score') return await postScore(request, env, now);
    if (request.method === 'POST' && url.pathname === '/nick') return await postNick(request, env, now);
    if (request.method === 'POST' && url.pathname === '/runs') return await postRuns(request, env, now);
    if (request.method === 'POST' && url.pathname === '/reports') return await postReport(request, env, now);
    if (request.method === 'GET' && url.pathname === '/top') return await getTop(request, env, url);
    if (request.method === 'GET' && url.pathname === '/achievements') return await getAchievements(request, env);
  } catch {
    return json(request, 500, { error: 'server' });
  }
  return json(request, 404, { error: 'not_found' });
}

export default {
  fetch: (request, env) => handle(request, env, Date.now()),
};
