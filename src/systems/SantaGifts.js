import { BALANCE } from '../config/balance.js';

// Патч 2026-12-25: Санта в польоті кидає подарунки. Чиста логіка; кидає entities/Santa.js, дає бонус game/Gifts.js.
const D = BALANCE.enemies.santa.drops;
const between = (rng, min, max) => Math.min(min + Math.floor(rng() * (max - min + 1)), max);

/** Скільки подарунків скине Санта за появу. */
export const santaDropCount = (rng) => between(rng, D.min, D.max);

/** Вміст одного подарунка: { kind: 'steps' | 'xp' | 'shield', amount }. */
export function santaDrop(rng) {
  const total = Object.values(D.weights).reduce((a, b) => a + b, 0);
  let roll = rng() * total;
  const kind = Object.keys(D.weights).find((k) => (roll -= D.weights[k]) < 0) ?? 'steps';
  if (kind === 'steps') return { kind, amount: between(rng, D.stepsMin, D.stepsMax) };
  if (kind === 'xp') return { kind, amount: between(rng, D.xpMin, D.xpMax) };
  return { kind, amount: 0 };
}
