// Таймер «раз на everyMs» без Phaser: спільний для частин трофеїв (game/loot/*Fx.js) і LootEffects.

/**
 * Скільки разів спрацював таймер на кроці: state { nextAt } (null — ще не стартував).
 * Перший раз — через everyMs від старту. Повертає { state, count }.
 */
export function stepTicker(state, nowMs, everyMs) {
  if (!state) return { state: { nextAt: nowMs + everyMs }, count: 0 };
  let { nextAt } = state;
  let count = 0;
  while (nowMs >= nextAt) {
    nextAt += everyMs;
    count += 1;
  }
  return { state: count ? { nextAt } : state, count };
}
