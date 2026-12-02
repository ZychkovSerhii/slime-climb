import { BALANCE } from '../config/balance.js';
/** Найближча активна ціль до точки from або null. При рівній відстані — перша в масиві. */
export function pickNearest(from, targets) {
  let best = null;
  let bestD = Infinity;
  for (const t of targets) {
    if (t.active === false) continue;
    const dx = t.x - from.x;
    const dy = t.y - from.y;
    const d = dx * dx + dy * dy;
    if (d < bestD) {
      bestD = d;
      best = t;
    }
  }
  return best;
}

/**
 * Точка зустрічі снаряда (швидкість speed, старт from) з ціллю, що рухається рівномірно
 * (target: { x, y, vx, vy }, px/s). Снаряд летить по прямій — це упередження, а не самонаведення.
 * Якщо наздогнати неможливо — повертає поточну позицію цілі.
 */
export function interceptPoint(from, target, speed) {
  const px = target.x - from.x;
  const py = target.y - from.y;
  const vx = target.vx;
  const vy = target.vy;
  const a = vx * vx + vy * vy - speed * speed;
  const b = 2 * (vx * px + vy * py);
  const c = px * px + py * py;

  let t;
  if (Math.abs(a) < 1e-9) {
    t = b !== 0 ? -c / b : -1;
  } else {
    const disc = b * b - 4 * a * c;
    if (disc < 0) return { x: target.x, y: target.y };
    const r = Math.sqrt(disc);
    const t1 = (-b - r) / (2 * a);
    const t2 = (-b + r) / (2 * a);
    const ts = [t1, t2].filter((v) => v > 0);
    t = ts.length ? Math.min(...ts) : -1;
  }
  if (!(t > 0)) return { x: target.x, y: target.y };
  return { x: target.x + vx * t, y: target.y + vy * t };
}

/** Чи може рослина на висоті plantY стріляти в гравця на висоті playerY: лише коли вона вище на minAbovePx. */
export function plantMayFire(plantY, playerY) {
  return playerY - plantY >= BALANCE.enemies.plant.minAbovePx;
}

/**
 * Фідбек-14 етап 3: чи летить уже снаряд у ціль (target {x, y}). projectiles — [{ x, y, vx, vy, owner }] (px, px/s,
 * відносно екрана). Снаряд «летить у ціль», якщо найближче зближення по прямій буде ближче hitPx і настане
 * за 0…withinMs. Снаряди з owner === except (свої) не рахуються. Повертає true/false.
 */
export function projectileIncoming(projectiles, target, { withinMs, hitPx, except = null }) {
  for (const p of projectiles) {
    if (except !== null && p.owner === except) continue;
    const dx = target.x - p.x;
    const dy = target.y - p.y;
    const v2 = p.vx * p.vx + p.vy * p.vy;
    if (v2 < 1) {
      if (dx * dx + dy * dy <= hitPx * hitPx) return true; // стоїть просто на цілі
      continue;
    }
    const t = (dx * p.vx + dy * p.vy) / v2; // секунди до найближчого зближення
    if (t < 0 || t * 1000 > withinMs) continue;
    const cx = p.x + p.vx * t - target.x;
    const cy = p.y + p.vy * t - target.y;
    if (cx * cx + cy * cy <= hitPx * hitPx) return true;
  }
  return false;
}
