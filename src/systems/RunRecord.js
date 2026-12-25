// Запис одного забігу гравця у форматі бота балансу (scripts/bot/summarize.js), щоб порівнювати бота з людьми 1:1.
// Чисті функції без Phaser: кожна повертає новий запис. Особистого нічого: ні ніка, ні ID; dev — лише модель/ОС/екран
// (systems/DeviceInfo.js), runNo — котрий це забіг на пристрої (крива навчання).
// v3 (фідбек-14 етап 1): картки — лічильники, боси кожного кола, час і удари по біомах, звідки Кроки й досвід,
// форми й невидимість, моменти «1 життя».
// v4: причина паузи (pauseFrom: button | app | back) і скільки секунд гра стояла на паузі (pauseSec); удари павучихи — spider;
// запропоновані картки (offered — разом із cards дає частку взяття) і шкода за джерелом (dmg; dmgBoss — з неї по босах).
const BOSS_OF = { boss: 'spider' }; // тип ворога → id боса, як у боті
const r1 = (x) => Math.round(x * 10) / 10;
const inc = (obj, k, n = 1) => ({ ...obj, [k]: (obj[k] ?? 0) + n });
export const RECORD_V = 4;

/** Ключ кола: 1-ше коло — голий id (як у боті й старих записах), далі id@2, id@3… loop — номер кола з 0. */
export const loopKey = (id, loop = 0) => (loop > 0 ? `${id}@${loop + 1}` : id);

export function newRecord({ startedAtMs, variant, build, dev = null, runNo = null }) {
  return {
    startedAtMs, variant, build, dev, runNo, hits: {}, lastSrc: null, cards: {}, bosses: {}, fpsSum: 0, fpsN: 0,
    jumps: 0, charged: 0, pauses: 0, pauseFrom: {}, pauseMs: 0, offered: {}, dmg: {}, dmgBoss: {}, biomes: {}, stepsFrom: {}, xpFrom: {}, forms: {}, invis: 0,
    oneHp: { n: 0, healed: 0, died: 0, form: 0, invis: 0 }, at1: false,
  };
}

/** Стрибок; charged — заряд справді спрацював (повне утримання, подія Player 'chargeFired'). */
export function recordJump(rec) {
  return { ...rec, jumps: rec.jumps + 1 };
}

export function recordCharge(rec) {
  return { ...rec, charged: rec.charged + 1 };
}

/** Пауза з оверлеєм «Продовжити»; reason — хто її відкрив: 'button' (кнопка в HUD), 'app' (застосунок згорнули), 'back' («Назад»). */
export function recordPause(rec, reason = null) {
  return { ...rec, pauses: rec.pauses + 1, pauseFrom: inc(rec.pauseFrom ?? {}, reason || '?') };
}

/** Скільки мс гра простояла на паузі (реальний час, разом із часом у фоні). */
export function recordPauseTime(rec, ms) {
  if (!(ms > 0)) return rec;
  return { ...rec, pauseMs: (rec.pauseMs ?? 0) + ms };
}

/** Удар: загальний лічильник джерел і, якщо відомий біом (ключ loopKey), — лічильник цього біому. */
export function recordHit(rec, t, src, biomeKey = null) {
  const out = { ...rec, hits: inc(rec.hits, src), lastSrc: src, lastHitT: r1(t) };
  if (!biomeKey) return out;
  const b = rec.biomes[biomeKey] ?? { t: 0, hits: {} };
  return { ...out, biomes: { ...rec.biomes, [biomeKey]: { ...b, hits: inc(b.hits, src) } } };
}

/** Час гри в біомі (без пауз): накопичується щокадру, в запис іде з точністю 0,1 с. */
export function recordBiomeTime(rec, biomeKey, dt) {
  if (!biomeKey || !(dt > 0)) return rec;
  const b = rec.biomes[biomeKey] ?? { t: 0, hits: {} };
  return { ...rec, biomes: { ...rec.biomes, [biomeKey]: { ...b, t: b.t + dt } } };
}

/** Вікно карток відкрилось: кожна запропонована картка +1 (взята з них — у cards). */
export function recordOffer(rec, ids) {
  const offered = (ids ?? []).reduce((o, id) => (id ? inc(o, id) : o), rec.offered ?? {});
  return { ...rec, offered };
}

/** Шкода ворогу від src (зброя, скіл, трофей, форма) — лише в межах його HP; по босах ще й окремо. */
export function recordDamage(rec, src, n, isBoss = false) {
  if (!(n > 0)) return rec;
  const key = src || '?';
  const out = { ...rec, dmg: inc(rec.dmg ?? {}, key, n) };
  return isBoss ? { ...out, dmgBoss: inc(rec.dmgBoss ?? {}, key, n) } : out;
}

const roundCounts = (o = {}) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, Math.round(v)]));

export function recordPick(rec, id) {
  return { ...rec, cards: inc(rec.cards, id) };
}

/** Звідки Кроки (field 'stepsFrom') чи досвід ('xpFrom'): kill, boss, gift, rain, loot, santa. */
export function recordGain(rec, field, from, n) {
  if (!Number.isFinite(n) || n <= 0) return rec;
  return { ...rec, [field]: inc(rec[field], from || '?', n) };
}

/** Трансформація (id форми) або невидимість (id null); на 1 житті — ще й у oneHp. */
export function recordSkill(rec, formId = null) {
  const out = formId ? { ...rec, forms: inc(rec.forms, formId) } : { ...rec, invis: rec.invis + 1 };
  return rec.at1 ? { ...out, oneHp: inc(rec.oneHp, formId ? 'form' : 'invis') } : out;
}

/** Життя змінились: падіння до 1 відкриває «момент 1 життя», лікування вище 1 його закриває (healed). */
export function recordLives(rec, lives) {
  if (lives === 1 && !rec.at1) return { ...rec, at1: true, oneHp: inc(rec.oneHp, 'n') };
  if (lives > 1 && rec.at1) return { ...rec, at1: false, oneHp: inc(rec.oneHp, 'healed') };
  return rec;
}

/** what: 'reached' | 'killed'; перше значення лишається. «Вбив» без «дійшов» не пишемо — як у боті. loop — з 0. */
export function recordBoss(rec, type, what, t, loop = 0) {
  const id = loopKey(BOSS_OF[type] ?? type, loop);
  const cur = rec.bosses[id];
  if (what === 'reached') {
    if (cur?.reachedT != null) return rec;
    return { ...rec, bosses: { ...rec.bosses, [id]: { reachedT: r1(t), killedT: cur?.killedT ?? null } } };
  }
  if (!cur || cur.killedT != null) return rec;
  return { ...rec, bosses: { ...rec.bosses, [id]: { ...cur, killedT: r1(t) } } };
}

export function recordFps(rec, fps) {
  if (!Number.isFinite(fps)) return rec;
  return { ...rec, fpsSum: rec.fpsSum + fps, fpsN: rec.fpsN + 1 };
}

const roundBiomes = (biomes) => Object.fromEntries(Object.entries(biomes).map(([k, b]) => [k, { t: r1(b.t), hits: b.hits }]));

/** outcome: 'dead' (смерть) | 'quit' (вийшов у меню з паузи — у кинутого забігу вбивці немає). */
export function finishRecord(rec, { t, steps, distancePx, biome, stage, loop, maxLevel, slots }, outcome = 'dead') {
  const oneHp = rec.at1 && outcome === 'dead' ? inc(rec.oneHp, 'died') : rec.oneHp;
  return {
    v: RECORD_V, rid: String(rec.startedAtMs), build: rec.build, variant: rec.variant, skill: 'human', picks: 'human', outcome,
    t: r1(t), steps, distancePx: Math.round(distancePx), biome, stage, loop,
    killer: outcome === 'dead' ? rec.lastSrc ?? '?' : null, maxLevel, cards: rec.cards, bosses: rec.bosses, hits: rec.hits, slots,
    fps: rec.fpsN ? Math.round(rec.fpsSum / rec.fpsN) : null,
    jumps: rec.jumps ?? 0, charged: rec.charged ?? 0, pauses: rec.pauses ?? 0, pauseFrom: rec.pauseFrom ?? {}, pauseSec: Math.round((rec.pauseMs ?? 0) / 1000),
    offered: rec.offered ?? {}, dmg: roundCounts(rec.dmg), dmgBoss: roundCounts(rec.dmgBoss), runNo: rec.runNo ?? null, dev: rec.dev ?? null,
    biomes: roundBiomes(rec.biomes), stepsFrom: rec.stepsFrom, xpFrom: rec.xpFrom, forms: rec.forms, invis: rec.invis, oneHp,
  };
}
