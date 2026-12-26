import { BALANCE } from '../config/balance.js';

// Патч 2026-12-25: критичні удари — скіл «Критичний удар» і мітка Кислотного плювача.
const C = BALANCE.skills.crit;

/** Патч 2026-12-26b: свій крит зброї з прокачки critAt — { chance, bonus } або null (ще не відкрито чи зброя без нього). */
export function weaponCrit(weaponId, upgrades = 0) {
  const U = BALANCE.weaponUpgrades[weaponId];
  return U?.critAt && upgrades >= U.critAt ? { chance: U.critChance, bonus: U.critBonus } : null;
}

/**
 * Після n взять скіла: { chance (0…1), mul } — шанс і множник шкоди криту. Без скіла крит (від мітки кислоти) — ×(1 + markBonus).
 * own — крит самої зброї (weaponCrit): шанси додаються, множник — більший з двох.
 */
export function critStats(n = 0, own = null) {
  const k = Math.min(n, C.maxPicks) - 1;
  const skill = n > 0 ? { chance: C.chance + C.chanceStep * k, mul: 1 + C.bonus + C.bonusStep * k } : null;
  if (!own) return skill ?? { chance: 0, mul: 1 + C.markBonus };
  return { chance: (skill?.chance ?? 0) + own.chance, mul: Math.max(skill?.mul ?? 0, 1 + own.bonus) };
}

/**
 * Чи критичний удар. marked — ворог з міткою: крит напевно. roll — функція [0, 1); без скіла її не кличемо,
 * щоб не зсувати послідовність seed.
 */
export function isCrit(n, marked, roll, own = null) {
  if (marked) return true;
  const { chance } = critStats(n, own);
  return chance > 0 && roll() < chance;
}
