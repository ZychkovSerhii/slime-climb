// Біом 6 «Пекло» і портал (PR 1): свинорил-мрець, вогняний дух, лава, що пульсує, підпал. Чисті функції без Phaser.
// Дизайн — docs/superpowers/specs/2026-11-27-hell-design.md.
import { BALANCE } from '../config/balance.js';

const E = BALANCE.enemies;
const L = BALANCE.hell.lava;
const P = BALANCE.portal;

/** Скільки свинорилів у групі: groupMin…groupMax рівномірно (ТЗ: 1–4). */
export function pigGroupSize(rng) {
  const { groupMin, groupMax } = E.pigZombie;
  return groupMin + Math.floor(rng() * (groupMax - groupMin + 1));
}

/**
 * Свинорил замахується мечем, коли гравець на ТІЙ САМІЙ стіні (не в стрибку) і ближче reachPx по висоті.
 * Від удару рятує стрибок на іншу стіну.
 */
export function pigShouldSwing({ pigSide, playerSide, pigY, playerY, airborne }) {
  return !airborne && pigSide === playerSide && Math.abs(pigY - playerY) <= E.pigZombie.reachPx;
}

/**
 * Ривок розлюченого свинорила: напрямок по вертикалі до висоти гравця (1 — вниз, −1 — угору); на тій самій висоті — вниз.
 * Біжить далі за екран, не паркується навпроти (одна стіна має лишатися вільною).
 */
export function pigRageDir(pigY, playerY) {
  return playerY < pigY ? -1 : 1;
}

/** Точка, куди летить вогняний дух: у проході між стінами (з відступом margin) і у верхній смузі екрана. */
export function spiritHoverPoint(rng, width, height, margin = 50) {
  const S = E.fireSpirit;
  const w = BALANCE.wallWidth + margin;
  return { x: w + rng() * (width - 2 * w), y: height * (S.minYFrac + rng() * (S.maxYFrac - S.minYFrac)) };
}

/** Дух стріляє, лише коли вище за гравця щонайменше на minAbovePx (як лучник: від кулі рятує стрибок). */
export function spiritMayFire(spiritY, playerY) {
  return playerY - spiritY >= E.fireSpirit.minAbovePx;
}

/** Масштаб лави, що пульсує, у мить tMs (phase — зсув, щоб сусідні не пульсували в такт): pulseMin…pulseMax. */
export function lavaPulse(tMs, phase = 0) {
  const k = (1 - Math.cos((2 * Math.PI * tMs) / L.pulseMs + phase)) / 2;
  return L.pulseMin + (L.pulseMax - L.pulseMin) * k;
}

/**
 * Чи пора виставити портал: відрізок трави після Мерця має portalAtSec, порталу на екрані немає, гравець ще не ввійшов,
 * і з моменту, коли попередній пролетів повз (goneAtSec), минуло againSec.
 */
export function portalDue(seg, tSec, { alive, goneAtSec = null }) {
  if (seg?.portalAtSec === undefined || alive || tSec < seg.portalAtSec) return false;
  return goneAtSec === null || tSec >= goneAtSec + P.againSec;
}

/** Пекло скінчилось (PR 1: без боса — за durationSec після входу; ?hell=1 — ніколи). */
export function hellEnded(seg, tSec) {
  return seg?.biome === 'hell' && Number.isFinite(seg.endSec) && tSec >= seg.endSec;
}
