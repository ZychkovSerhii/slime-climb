import { BALANCE } from '../config/balance.js';

// Патч 2026-12-25: критичні удари — скіл «Критичний удар» і мітка Кислотного плювача.
const C = BALANCE.skills.crit;

/** Після n взять скіла: { chance (0…1), mul } — шанс і множник шкоди криту. Без скіла крит (від мітки кислоти) — ×(1 + markBonus). */
export function critStats(n = 0) {
  if (n <= 0) return { chance: 0, mul: 1 + C.markBonus };
  const k = Math.min(n, C.maxPicks) - 1;
  return { chance: C.chance + C.chanceStep * k, mul: 1 + C.bonus + C.bonusStep * k };
}

/**
 * Чи критичний удар. marked — ворог з міткою: крит напевно. roll — функція [0, 1); без скіла її не кличемо,
 * щоб не зсувати послідовність seed.
 */
export function isCrit(n, marked, roll) {
  if (marked) return true;
  const { chance } = critStats(n);
  return chance > 0 && roll() < chance;
}
