import { BALANCE } from '../config/balance.js';

/**
 * Тимчасові стани слизака (час — мс гри): отруєння від павучків рою, приголомшення ричанням ведмедя;
 * фідбек-14 етап 4б: прилип до сітки павучихи (не стрибає), у слизу Колі (стрибок повільніший).
 */
export function createStatus() {
  return { poisonUntil: 0, roarUntil: 0, stuckUntil: 0, slimeUntil: 0 };
}

/** Сітка павучихи: stuckMs слизак не може стрибнути. Повторна — оновлює таймер. */
export function stick(s, nowMs) {
  return { ...s, stuckUntil: nowMs + BALANCE.bossLoop.web.stuckMs };
}

export function isStuck(s, nowMs) {
  return nowMs < (s.stuckUntil ?? 0);
}

/** Слиз Колі: ще slowMs після дотику стрибок повільніший. */
export function slime(s, nowMs) {
  return { ...s, slimeUntil: nowMs + BALANCE.bossLoop.slime.slowMs };
}

export function isSlimed(s, nowMs) {
  return nowMs < (s.slimeUntil ?? 0);
}

/** Ричання ведмедя: на roar.durationMs стрибок і стрільба повільніші. Повторне — оновлює таймер, не стакується. */
export function roar(s, nowMs) {
  return { ...s, roarUntil: nowMs + BALANCE.bearBoss.roar.durationMs };
}

export function isRoared(s, nowMs) {
  return nowMs < (s.roarUntil ?? 0);
}

/** Множник інтервалу пострілу (1 — звичайний): під ричанням стрільба на 30% рідша. */
export function fireIntervalMul(s, nowMs) {
  return isRoared(s, nowMs) ? 1 / BALANCE.bearBoss.roar.fireMul : 1;
}

/** Отруєння на poison.durationMs від nowMs; повторне — оновлює таймер, сповільнення не стакується. */
export function poison(s, nowMs) {
  return { ...s, poisonUntil: nowMs + BALANCE.boss.poison.durationMs };
}

export function isPoisoned(s, nowMs) {
  return nowMs < s.poisonUntil;
}

/** Множник швидкості стрибка (1 — звичайна). */
export function playerSpeedMul(s, nowMs) {
  const p = isPoisoned(s, nowMs) ? BALANCE.boss.poison.speedMul : 1;
  const sl = isSlimed(s, nowMs) ? BALANCE.bossLoop.slime.speedMul : 1;
  return p * sl * (isRoared(s, nowMs) ? BALANCE.bearBoss.roar.speedMul : 1);
}
