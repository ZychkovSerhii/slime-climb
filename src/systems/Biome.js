// Біоми (етап 6a): який біом зараз, перехід ворога за край, Санта, подарунки. Чисті функції без Phaser.
import { BALANCE } from '../config/balance.js';

const W = BALANCE.winter;

/**
 * Перехід за край по одній осі. pos — координата центру, [min, max] — межі екрана, margin — запас за краєм.
 * Вилетів за край і переходи ще є → з'являється з протилежного боку (за краєм, щоб не «вистрибнути» посеред екрана).
 * Переходів немає → gone: ворог зникає (інакше екран засмічується, а слабкі телефони гальмують).
 */
export function wrapAxis(pos, min, max, margin, wrapsLeft) {
  if (pos >= min - margin && pos <= max + margin) return { pos, wrapsLeft, wrapped: false, gone: false };
  if (wrapsLeft <= 0) return { pos, wrapsLeft: 0, wrapped: false, gone: true };
  const next = pos < min - margin ? max + margin : min - margin;
  return { pos: next, wrapsLeft: wrapsLeft - 1, wrapped: true, gone: false };
}

/**
 * Санта: раз на 60 с зими кидаємо кубик з шансом chancePerMin. state — { nextCheckAt } (секунди гри).
 * Повертає { state, spawn }.
 */
export function createSantaState(winterStartSec) {
  return { nextCheckAt: winterStartSec + 60 };
}

export function santaDue(state, tSec, rng, suppressed = false) {
  if (tSec < state.nextCheckAt) return { state, spawn: false };
  const next = { nextCheckAt: state.nextCheckAt + 60 };
  if (suppressed) return { state: next, spawn: false };
  return { state: next, spawn: rng() < BALANCE.enemies.santa.chancePerMin };
}

/**
 * Подарунок біому (фідбек-14 етап 3): зимовий — BALANCE.winter.gift, інші — BALANCE.biomeGift (свій спрайт, рідше,
 * без Шагів). Повертає { everyMs, jitter, firstMs, weights, sprite, name } або null (у біомі подарунків немає).
 */
export function giftConfig(biome) {
  if (biome === 'winter') return { ...W.gift, sprite: 'gift', name: 'Подарунок' };
  const B = BALANCE.biomeGift;
  const kind = B.kinds[biome];
  return kind ? { everyMs: B.everyMs, jitter: B.jitter, firstMs: B.firstMs, weights: B.weights, ...kind } : null;
}

/** Подарунки: { nextAt } у мс гри. Перший — через firstMs від початку біому, далі everyMs ± jitter (cfg — giftConfig). */
export function createGiftState(startMs, cfg = W.gift) {
  return { nextAt: startMs + cfg.firstMs };
}

export function giftDue(state, nowMs, rng, suppressed = false, cfg = W.gift) {
  if (nowMs < state.nextAt) return { state, spawn: false };
  const delay = cfg.everyMs * (1 - cfg.jitter + 2 * cfg.jitter * rng());
  return { state: { nextAt: nowMs + delay }, spawn: !suppressed };
}

/**
 * x подарунка: посередині коридору, де проходить траєкторія стрибка (не біля стін — туди слизак не дотягнеться,
 * поки сидить на стіні, і подарунок лежав би під шипами). laneMin/laneMax — внутрішні краї стін.
 */
export function giftX(rng, laneMin, laneMax) {
  const pad = (laneMax - laneMin) * 0.2;
  return laneMin + pad + rng() * (laneMax - laneMin - 2 * pad);
}

/** Розмір снігової кулі (фідбек-6 п.15) через ageMs після появи: від startScale лінійно до maxScale за growMs. */
export function snowballScale(ageMs) {
  const S = BALANCE.enemies.snowball;
  const k = Math.min(Math.max(ageMs / S.growMs, 0), 1);
  return S.startScale + (S.maxScale - S.startScale) * k;
}

/** Чи зачіпає ричання ведмедя гравця: відстань між центрами ≤ радіуса. */
export function roarReaches(bear, player, radius = BALANCE.bearBoss.aura.radiusPx) {
  return Math.hypot(bear.x - player.x, bear.y - player.y) <= radius;
}

/** Скільки досвіду до наступного рівня — Санта дає рівно стільки (тобто рівень). */
export function xpToLevelUp(xp, need) {
  return Math.max(need - xp, 0);
}

/**
 * Бонус подарунка (фідбек-3): 'xp' | 'steps' | 'shield' | 'life' за вагами gift.weights.
 * livesFull — життя повні: +1 життя нічого б не дало, тож вага life не рахується. weights — ваги біому (giftConfig).
 */
export function rollGift(rng, { livesFull = false, weights: base = W.gift.weights } = {}) {
  const weights = { ...base };
  if (livesFull) delete weights.life;
  const total = Object.values(weights).reduce((a, b) => a + b, 0);
  let x = rng() * total;
  for (const [kind, w] of Object.entries(weights)) {
    x -= w;
    if (x < 0) return kind;
  }
  return 'xp';
}

/** Шаги з подарунка: випадково від stepsMin до stepsMax включно (фідбек-14: було рівно 4). */
export function giftSteps(rng) {
  const { stepsMin, stepsMax } = W.gift;
  return stepsMin + Math.floor(rng() * (stepsMax - stepsMin + 1));
}

/**
 * Досвід з подарунка, щонайменше 1: частка від потрібного на поточному рівні — xpShare або, коли є range [min, max]
 * (giftConfig.xpRange, зима), випадкова в цих межах.
 */
export function giftXp(need, range = null, rng = null) {
  const share = range ? range[0] + (range[1] - range[0]) * rng() : W.gift.xpShare;
  return Math.max(1, Math.round(need * share));
}
