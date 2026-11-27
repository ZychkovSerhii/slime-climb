// Бос 6 «Плаксій» (пекло): фази, ривки вбік, постріли, крик зі сталактитами. Чисті функції без Phaser.
// Числа — BALANCE.plaksiy (config/balanceHell.js). Частки HP — від maxHp.
import { BALANCE } from '../config/balance.js';

const P = BALANCE.plaksiy;
const EPS = 1e-9;

/**
 * Фаза: 'p1' (100–55%) → 'scream' (раз: на 55% — screamMs невразливий, падають сталактити) → 'rage' (до кінця).
 * screamUntil — коли крик скінчиться (null — ще не кричав). Фази не відкочуються.
 */
export function plaksiyPhase(hpFrac, nowMs, screamUntil = null) {
  if (screamUntil !== null) return nowMs < screamUntil ? 'scream' : 'rage';
  return hpFrac <= P.phases.scream + EPS ? 'scream' : 'p1';
}

/** Нижче цього HP удар не опускає, поки крик не почався (як у інших босів: подію фази не проскочити одним залпом). */
export function plaksiyHpFloor(maxHp, screamed) {
  return screamed ? 0 : maxHp * P.phases.scream;
}

/** Пауза між пострілами: у люті — ×rage.shotMul. */
export function shotEveryMs(raged) {
  return raged ? P.shot.everyMs * P.rage.shotMul : P.shot.everyMs;
}

/** Швидкість ривка: у люті — ×rage.speedMul. */
export function dashSpeed(raged) {
  return raged ? P.speed * P.rage.speedMul : P.speed;
}

/**
 * Куди ривок: випадкова точка в межах ±rangePx від центру проходу cx, не ближче minMovePx до поточної x
 * (інакше «ривок» на 10 px виглядає як смикання). rng — () => [0, 1).
 */
export function dashTargetX(rng, x, cx) {
  const { rangePx, minMovePx } = P.dash;
  const lo = cx - rangePx;
  const hi = cx + rangePx;
  // відрізки, де можна стати: [lo, x − min] і [x + min, hi]
  const left = Math.max(0, x - minMovePx - lo);
  const right = Math.max(0, hi - (x + minMovePx));
  if (left + right <= 0) return x < cx ? hi : lo;
  const r = rng() * (left + right);
  return r < left ? lo + r : x + minMovePx + (r - left);
}

/**
 * Над якою стіною тріснути стелю. busy — { left, right }: над стіною ще падає камінь, що не пролетів гравця.
 * Ніколи не обидві разом. Одна зайнята — ще камінь над нею ж, поки серія streak < scream.streak, інакше нічого
 * (чекаємо, поки звільняться обидві). Вільні обидві — нова серія: над стіною гравця з імовірністю ownWallChance.
 */
export function stalactiteSide(rng, playerSide, busy, streak = 0) {
  const other = playerSide === 'left' ? 'right' : 'left';
  if (busy.left && busy.right) return null;
  if (busy.left || busy.right) return streak < P.scream.streak ? (busy.left ? 'left' : 'right') : null;
  return rng() < P.scream.ownWallChance ? playerSide : other;
}

/** Каміння над стіною ще «тримає» її: йде попередження або камінь вище за гравця + passPx. stones — масив або один. */
export function stalactiteBusy(stones, playerY) {
  const list = Array.isArray(stones) ? stones : [stones];
  return list.some((s) => Boolean(s) && (s.warning || (s.active && s.y < playerY + P.scream.passPx)));
}
