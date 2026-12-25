import { BALANCE } from '../config/balance.js';

// Патч 2026-12-25: зброя «Сюрикен» (id star; id shuriken — у скіла-кільця). Чиста логіка; снаряди — game/StarWeapon.js.
const W = BALANCE.weapons.star;
const U = BALANCE.weaponUpgrades.star;

/** Скільки разів звичайний сюрикен відскочить у нового ворога. */
export function starBounces(upgrades = 0) {
  if (upgrades >= U.masterAt) return U.masterBounces;
  return upgrades >= U.bouncesAt ? U.bounces : W.bounces;
}

/** Чи n-а атака (з 1) — великий сюрикен: ×bigMul шкоди, летить крізь ворогів. */
export function starBig(upgrades, n) {
  if (upgrades < U.bigAt || n <= 0) return false;
  return n % (upgrades >= U.masterAt ? U.masterBigEvery : U.bigEvery) === 0;
}

/** Підпал вогняного сюрикена (стала шкода, не росте з прокачкою) або null. */
export function starBurn(upgrades = 0) {
  if (upgrades < U.fireAt) return null;
  return { dps: U.burnDps, durationMs: U.burnMs, spread: false, explode: false, stacks: 1, bossMul: 1, src: 'star' };
}

/** Куди відскочити з точки from: найближчий живий, якого цей сюрикен ще не бив (seen), до bouncePx; або null. */
export function starNext(from, targets, seen) {
  let best = null;
  let bestD = W.bouncePx ** 2;
  for (const t of targets) {
    if (seen.has(t) || t.active === false || t.hp <= 0) continue;
    const d = (t.x - from.x) ** 2 + (t.y - from.y) ** 2;
    if (d <= bestD) {
      best = t;
      bestD = d;
    }
  }
  return best;
}
