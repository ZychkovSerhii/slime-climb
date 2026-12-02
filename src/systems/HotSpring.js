// Гаряче джерело (фідбек-9): будівля на стіні, дотик лікує до повного. Розклад без Phaser.
// Правила користувача (фідбек-14): таймер — після смерті павучихи; шанс за хвилину chance (15%), кожна хвилина без появи
// +chanceStep (7%), після появи — знову chance. Кидок щосекунди (rollSec), щоб джерело могло з'явитися будь-коли (1:47),
// а не лише на рівних хвилинах. Рішення [Claude]: ймовірність кидка p = 1 − (1 − шанс)^(rollSec / everySec) — за хвилину
// без росту шансу виходить рівно chance, як було з одним кидком.
// Рішення користувача: не під час бою з босом. Рішення Claude: шанс скидається вже на появі (пропущене джерело теж
// скидає); секунди бою/тиші не кидаються і не рахуються в хвилину росту шансу.
import { BALANCE } from '../config/balance.js';

const H = BALANCE.hotSpring;

/**
 * Стан: startedAt — секунда смерті першої павучихи (null — ще жива), nextAt — наступний кидок, chance — шанс за хвилину,
 * quietSec — секунд кидків без появи з останнього росту шансу.
 */
export function createSpringState() {
  return { startedAt: null, nextAt: Infinity, chance: H.chance, quietSec: 0 };
}

/** Ймовірність одного кидка: за everySec / rollSec кидків разом виходить шанс chance. */
export function rollChance(chance) {
  if (chance >= 1) return 1;
  return 1 - (1 - chance) ** (H.rollSec / H.everySec);
}

/**
 * Крок розкладу на секунді tSec. spiderDead — павучиху вже вбито хоч раз; blocked — бій з босом чи підготовка/тиша.
 * Повертає { state, spawn }.
 */
export function springDue(state, { tSec, spiderDead, blocked }, rng) {
  if (state.startedAt === null) {
    if (!spiderDead) return { state, spawn: false };
    return { state: { ...state, startedAt: tSec, nextAt: tSec + H.rollSec }, spawn: false };
  }
  if (tSec < state.nextAt) return { state, spawn: false };
  if (blocked) return { state: { ...state, nextAt: tSec + H.rollSec }, spawn: false };
  const nextAt = state.nextAt + H.rollSec;
  if (rng() < rollChance(state.chance)) return { state: { ...state, nextAt, chance: H.chance, quietSec: 0 }, spawn: true };
  let { chance, quietSec } = state;
  quietSec += H.rollSec;
  if (quietSec >= H.everySec) {
    quietSec -= H.everySec;
    chance = Math.min(chance + H.chanceStep, 1);
  }
  return { state: { ...state, nextAt, chance, quietSec }, spawn: false };
}

/** Що дає дотик: життя до максимуму. used — уже використане; повертає null, якщо нічого (повні життя або вже випите). */
export function springHeal(lives, maxLives, used) {
  if (used || lives >= maxLives) return null;
  return maxLives - lives;
}
