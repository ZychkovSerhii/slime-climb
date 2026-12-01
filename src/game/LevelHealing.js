import { heal, healForLevels, levelHealText } from '../systems/Health.js';

/**
 * Лікування за нові рівні. Правило — systems/Health.healForLevels: до healLateFrom (етап 10) кожен рівень,
 * далі лише парні, за боса — завжди (фідбек-12).
 * Фідбек-14 Б1: над слизаком напис, чи рівень вилікував, щоб «рівень без лікування» не був несподіванкою.
 * Від сцени бере: progression.level, health, maxLives, floatText.
 */
export function healForNewLevels(scene, { fromLevel, levelsGained, bossKill }) {
  const amount = healForLevels(fromLevel, scene.progression.level, undefined, bossKill);
  const livesBefore = scene.health.lives;
  if (amount > 0) scene.health = heal(scene.health, amount, scene.maxLives);
  const note = levelHealText({ levelsGained, livesBefore, livesAfter: scene.health.lives, maxLives: scene.maxLives });
  if (note) scene.floatText(note.text, note.color);
}
