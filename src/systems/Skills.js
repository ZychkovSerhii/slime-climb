import { BALANCE } from '../config/balance.js';

// Чиста логіка скілів етапу 4b і унікальних карток павучихи. Без Phaser — легко тестувати.

const S = BALANCE.skills;
const L = BALANCE.bossLoot;

/** Текстура пострілу гравця: скіновий постріл, але «Павутина» (трофей) головніша. Відтінок отрути текстуру не міняє. */
export function playerShotTexture(shot, relics) {
  return relics.includes('web') ? 'webShot' : shot;
}

/** Невидимість після n взять: { durationMs, cooldownMs }; n = 0 — скіла немає (null). */
export function invisStats(n) {
  if (!n) return null;
  const I = S.invisibility;
  return {
    durationMs: I.durationMs + I.durStepMs * (n - 1),
    cooldownMs: Math.max(I.cooldownMs - I.cdStepMs * (n - 1), I.cdMinMs),
  };
}

export function createInvis() {
  return { activeUntil: 0, readyAt: 0 };
}

/** Чи можна натиснути кнопку зараз. */
export function invisReady(inv, nowMs) {
  return nowMs >= inv.readyAt;
}

/** Натискання кнопки: якщо готово — невидимість на durationMs, перезарядка рахується від натискання. */
export function activateInvis(inv, stats, nowMs) {
  if (!stats || !invisReady(inv, nowMs)) return inv;
  return { activeUntil: nowMs + stats.durationMs, readyAt: nowMs + stats.cooldownMs };
}

export function isInvisible(inv, nowMs) {
  return nowMs < inv.activeUntil;
}

/** Частка перезарядки, що вже минула: 1 — готово (для кільця на кнопці). */
export function invisCharge(inv, stats, nowMs) {
  if (!stats || nowMs >= inv.readyAt) return 1;
  return 1 - (inv.readyAt - nowMs) / stats.cooldownMs;
}

/** Шляпи після n взять: { count, damage }. Шкода — damage[n-1] (фідбек-15: таблиця); другий капелюх — з secondAt-го. */
export function hatStats(n) {
  if (!n) return { count: 0, damage: 0 };
  const table = S.hat.damage;
  const damage = table[Math.min(n, table.length) - 1];
  return { count: n >= (S.hat.secondAt ?? S.hat.maxPicks) ? 2 : 1, damage };
}

/**
 * Сюрикени після n взять (фідбек-6 п.8): { count, damage, radius }. damage — до множника біому (Cycle.familiarDamage
 * тут не підходить: «Урон» основної зброї кільце не посилює, інакше воно затьмарить саму зброю).
 */
export function shurikenStats(n) {
  const R = S.shuriken;
  if (!n) return { count: 0, damage: 0, radius: R.radiusPx };
  const k = Math.min(n, R.maxPicks);
  return {
    count: R.counts[Math.min(k, R.counts.length) - 1],
    damage: R.damage[Math.min(k, R.damage.length) - 1],
    radius: R.radiusPx + R.radiusStep * (k - 1),
  };
}

/** Точки сюрикенів на колі навколо (cx, cy) у мить nowMs: рівномірно, кільце обертається turnsPerSec. */
export function orbitPoints(cx, cy, count, radius, nowMs, turnsPerSec = S.shuriken.turnsPerSec) {
  const base = (nowMs / 1000) * turnsPerSec * Math.PI * 2;
  const out = [];
  for (let i = 0; i < count; i++) {
    const a = base + (i * Math.PI * 2) / count;
    out.push({ x: cx + Math.cos(a) * radius, y: cy + Math.sin(a) * radius });
  }
  return out;
}

/** Шкода кільця по ворогу: × множник біому; боса — × bossMul. */
export function orbitDamage(damage, biomeMul, isBoss) {
  return damage * biomeMul * (isBoss ? S.shuriken.bossMul : 1);
}

/** Максимум життів з урахуванням карток «Додаткове життя»; bonus — понад стелю («Кістяний панцир», трофеї-5). */
export function maxLivesFor(extraLifePicks, bonus = 0) {
  return Math.min(BALANCE.maxLives + (extraLifePicks ?? 0), S.extraLife.maxLives) + bonus;
}

// ---------- Унікальні картки павучихи ----------

export const LOOT_IDS = ['armor', 'venom', 'oksana', 'web', 'form'];
const LOOT_PREFIX = 'loot:';
export const lootCard = (id) => LOOT_PREFIX + id;
/** Картка «Не брати» у вікні трофеїв (фідбек-6 п.5): нічого не дає, трофеї боса лишаються невзятими. */
export const LOOT_SKIP = 'lootSkip';
export function cardLoot(cardId) {
  return cardId.startsWith(LOOT_PREFIX) ? cardId.slice(LOOT_PREFIX.length) : null;
}

/** offer випадкових ще не взятих трофеїв з ids (павучиха — LOOT_IDS, Шкодько — SHKODKO_LOOT_IDS); може бути менше або 0. */
export function rollLoot(taken, rng, ids = LOOT_IDS, offer = L.offer) {
  const pool = ids.filter((id) => !taken.includes(id));
  const out = [];
  while (out.length < offer && pool.length) {
    const i = Math.min(Math.floor(rng() * pool.length), pool.length - 1);
    out.push(pool.splice(i, 1)[0]);
  }
  return out.map(lootCard);
}

/** Множник стрибка: зброя × форма павука, але не більше maxJumpMul. */
export function jumpMul(weaponMul, hasForm) {
  return Math.min(weaponMul * (hasForm ? L.form.jumpSpeedMul : 1), L.maxJumpMul);
}

// ---------- Броня («Кожух з павучихи») ----------

/** Стан броні: on — чорне життя є; regenAt — коли відновиться після втрати. */
export function createArmor() {
  return { on: true, regenAt: 0 };
}

/** Крок часу: втрачена броня відновлюється через regenMs. */
export function stepArmor(a, nowMs) {
  if (a && !a.on && nowMs >= a.regenAt) return { on: true, regenAt: 0 };
  return a;
}

/** Удар забирає броню (замість життя). Повертає нову броню. */
export function breakArmor(a, nowMs) {
  return { on: false, regenAt: nowMs + L.armor.regenMs };
}

// ---------- Ефекти влучань ----------

/**
 * Ефекти одного влучання основною зброєю: картка «Сповільнення» (slow), «Отруйна морда» (venom → slow + dot),
 * «Дупа павучихи» (web → root). Крига й отрута: сповільнення множаться, шкода/с додається (фідбек-15).
 * Бос сповільнюється лише до slow.bossFactor (крига — −5%).
 */
export function hitEffects(slowCard, relics) {
  // «Крижана атака» (картка slow): сповільнення + заморозка; боса лише на bossFactor
  let slow = slowCard ? { factor: slowCard.factor, durationMs: slowCard.durationMs, bossFactor: slowCard.bossFactor } : null;
  let dot = slowCard?.dps ? { dps: slowCard.dps, durationMs: slowCard.durationMs } : null;
  const ice = Boolean(slowCard?.ice);
  if (relics.includes('venom')) {
    const v = L.venom;
    // фідбек-15: сповільнення отрути множиться з кригою (−35% × −20%), а не береться сильніше
    slow = slow
      ? { factor: slow.factor * v.slowFactor, durationMs: Math.max(slow.durationMs, v.slowMs), bossFactor: (slow.bossFactor ?? slow.factor) * v.slowFactor }
      : { factor: v.slowFactor, durationMs: v.slowMs, bossFactor: v.slowFactor };
    // [рішення] заморозка й отрута складаються в одну шкоду за секунду
    dot = { dps: (dot?.dps ?? 0) + v.dps, durationMs: Math.max(dot?.durationMs ?? 0, v.durationMs) };
  }
  if (slow) slow.ice = ice;
  // фідбек-15: отруєний ворог зеленіє, поки діє отрута
  const poison = relics.includes('venom') ? { durationMs: L.venom.durationMs } : null;
  const root = relics.includes('web') ? { ms: L.web.rootMs, bossMs: L.web.bossRootMs, bossCdMs: L.web.bossCdMs, tickMs: L.web.tickMs, damage: L.web.damage } : null;
  return { slow, dot, root, poison };
}

/**
 * «Дупа павучихи» (фідбек-12): чи приклеїть зараз. rootedAt — коли клеїло востаннє (null — ще ні).
 * Звичайного ворога — лише раз за життя; боса — не частіше root.bossCdMs. Повертає тривалість у мс або 0.
 */
export function rootMsFor(root, { isBoss, rootedAt, nowMs }) {
  if (!root) return 0;
  if (rootedAt == null) return isBoss ? root.bossMs : root.ms;
  if (!isBoss) return 0;
  return nowMs - rootedAt >= (root.bossCdMs ?? 0) ? root.bossMs : 0;
}

/**
 * Отрута на ворогові: тики по 1 с. state { until, nextTickAt, dps } або null.
 * Повертає { state, damage } — скільки шкоди нанести за цей крок.
 */
export function stepDot(state, nowMs) {
  if (!state) return { state: null, damage: 0 };
  let damage = 0;
  let next = state.nextTickAt;
  while (next <= nowMs && next <= state.until) {
    damage += state.dps;
    next += 1000;
  }
  const done = next > state.until;
  return { state: done ? null : { ...state, nextTickAt: next }, damage };
}

/** Нова отрута від влучання: оновлює тривалість (не стакується). Перший тик — через 1 с. */
export function applyDot(state, dot, nowMs) {
  return { dps: dot.dps, until: nowMs + dot.durationMs, nextTickAt: state ? state.nextTickAt : nowMs + 1000 };
}

/**
 * Контент-18: горіння з стаками. state { dps (сумарний), per, count, until, nextTickAt } — stepDot бере dps.
 * Повторне влучання при burn.stacks > 1 додає стак (до stacks), інакше лише оновлює тривалість. bossMul — множник
 * для боса (ставить Enemy).
 */
export function applyBurn(state, burn, nowMs, isBoss = false) {
  const per = burn.dps * (isBoss ? (burn.bossMul ?? 1) : 1);
  const count = state ? Math.min(Math.max(state.count ?? 1, 1) + (burn.stacks > 1 ? 1 : 0), Math.max(burn.stacks ?? 1, 1)) : 1;
  return { dps: per * count, per, count, until: nowMs + burn.durationMs, nextTickAt: state ? state.nextTickAt : nowMs + 1000 };
}
