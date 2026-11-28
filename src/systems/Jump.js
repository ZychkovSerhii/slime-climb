import { BALANCE } from '../config/balance.js';

/**
 * Стрибок між стінами як чистий стан (без Phaser).
 * k — прогрес від стіни from (0) до стіни to (1); dir = +1 вперед, −1 після розвороту.
 * Утримання: поки holding і holdMs < holdMaxMs, політ подовжується і дуга росте.
 * Розворот: один за стрибок, слизак повертається на from.
 */
export function createJump(fromSide, { holding = false, charged = false, startLift = 0 } = {}) {
  return {
    from: fromSide,
    to: fromSide === 'left' ? 'right' : 'left',
    k: 0,
    dir: 1,
    holding,
    holdMs: 0,
    reversed: false,
    // етап 14: заряджений стрибок сідає вище; startLift — на скільки слизак був над baseY на старті (ще сповзав)
    charged,
    startLift,
    chargedAtK: null, // k, на якому утримання стало повним і заряд спрацював (null — не спрацював)
  };
}

/** Етап 14: на скільки px над baseY сяде стрибок: liftPx, якщо заряд спрацював (повне утримання), інакше 0. */
export function landingLift(j) {
  return j.chargedAtK !== null && j.chargedAtK !== undefined ? BALANCE.charge.liftPx : 0;
}

/** Чи вмикає цей стрибок кулдаун заряду (заряд спрацював і слизак сів на іншу стіну). */
export function usedCharge(j) {
  return landingLift(j) > 0 && !j.reversed;
}

/** Сповзання після зарядженого стрибку: підйом зменшується на liftPx за slideMs. */
export function slideLift(lift, dt) {
  const C = BALANCE.charge;
  return Math.max(lift - (C.liftPx * dt) / C.slideMs, 0);
}

/** Частка готовності заряду 0…1 (1 — готовий): readyAt — коли кулдаун скінчиться. */
export function chargeReadiness(readyAt, nowMs) {
  if (nowMs >= readyAt) return 1;
  return Math.max(1 - (readyAt - nowMs) / BALANCE.charge.cooldownMs, 0);
}

/** Частка повного утримання 0…1. */
export function holdFraction(j) {
  return Math.min(j.holdMs / BALANCE.holdMaxMs, 1);
}

/** Повна тривалість стрибка (мс) з урахуванням утримання; speedMul > 1 — швидший стрибок. */
export function jumpDurationMs(j, speedMul = 1) {
  const f = holdFraction(j);
  return (BALANCE.jumpDurationMs * (1 + (BALANCE.holdDurationMul - 1) * f)) / speedMul;
}

export function jumpArcPx(j) {
  const f = holdFraction(j);
  return BALANCE.jumpArcPx * (1 + (BALANCE.holdArcMul - 1) * f);
}

export function releaseJump(j) {
  return j.holding ? { ...j, holding: false } : j;
}

/** Розворот назад до стіни from. Повертає null, якщо розвертатися вже не можна. */
export function reverseJump(j) {
  if (j.reversed) return null;
  return { ...j, dir: -1, reversed: true, holding: false };
}

/**
 * Крок на dt мс. Повертає { jump, landedSide, lift, charged, fired } (fired — заряд спрацював на цьому кроці): landedSide — стіна, на яку слизак приземлився
 * (тоді jump = null), інакше null; lift — на скільки px над baseY він сів; charged — чи витрачено заряд.
 */
export function stepJump(j, dt, speedMul = 1) {
  let holdMs = j.holdMs;
  let holding = j.holding;
  if (holding) {
    holdMs = Math.min(holdMs + dt, BALANCE.holdMaxMs);
    if (holdMs >= BALANCE.holdMaxMs) holding = false;
  }
  // заряд спрацьовує в мить, коли утримання стало повним (лише вперед і лише раз)
  const fires = j.charged && j.chargedAtK == null && !j.reversed && holdMs >= BALANCE.holdMaxMs;
  const next = { ...j, holdMs, holding, chargedAtK: fires ? j.k : (j.chargedAtK ?? null) };
  const k = j.k + (j.dir * dt) / jumpDurationMs(next, speedMul);
  if (k >= 1) return { jump: null, landedSide: j.to, lift: landingLift(next), charged: usedCharge(next) };
  if (k <= 0 && j.dir < 0) return { jump: null, landedSide: j.from, lift: j.startLift, charged: false };
  return { jump: { ...next, k }, landedSide: null, fired: fires };
}

/**
 * Позиція слизака: x — лінійно між стінами, y — дуга вгору від baseY.
 * Етап 14: висота старту (startLift) плавно переходить у висоту приземлення (landingLift); підйом заряду
 * набирається від k спрацювання до 1 — без ривка посеред польоту.
 */
export function jumpPosition(j, fromX, toX, baseY) {
  const kc = j.chargedAtK ?? 0;
  const up = kc < 1 ? Math.min(Math.max((j.k - kc) / (1 - kc), 0), 1) : 1;
  const lift = (j.startLift ?? 0) * (1 - j.k) + landingLift(j) * up;
  return { x: fromX + (toX - fromX) * j.k, y: baseY - lift - jumpArcPx(j) * Math.sin(Math.PI * j.k) };
}
