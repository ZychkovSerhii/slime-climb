// Фідбек-14 етап 4б: смуга небезпеки вздовж стіни (гарячий слід ведмедя, слиз Колі, гейзер Казана, сльози Плаксія). Без Phaser.
import { BALANCE } from '../config/balance.js';

// Зона: { side, yFrom, yTo, bornAt, warnMs, ms, rise? } — мс гри, px екрана. Спершу warnMs попередження (не діє),
// далі ms діє. rise (px/s) — гейзер: діюча частина росте від yTo вгору, верх = yTo − rise·t, але не вище yFrom.

/** 'warn' | 'on' | 'done' на момент nowMs. */
export function zonePhase(z, nowMs) {
  const t = nowMs - z.bornAt;
  if (t < z.warnMs) return 'warn';
  return t < z.warnMs + z.ms ? 'on' : 'done';
}

/** Верх діючої частини зони (для rise — росте від низу; інакше — yFrom). */
export function zoneTop(z, nowMs) {
  if (!z.rise) return z.yFrom;
  const t = Math.max(nowMs - z.bornAt - z.warnMs, 0) / 1000;
  return Math.max(z.yFrom, z.yTo - z.rise * t);
}

/** Чи зона зараз діє на гравця: він сидить на її стіні (не в стрибку) і його y усередині діючої частини. */
export function zoneHits(z, nowMs, player) {
  if (zonePhase(z, nowMs) !== 'on' || player.jumping || player.side !== z.side) return false;
  return player.y >= zoneTop(z, nowMs) && player.y <= z.yTo;
}

/**
 * Інваріант «безпечна стіна»: на висоті y хоча б одна стіна вільна від зон, що діють або от-от діятимуть.
 * Повертає стіни, зайняті на висоті y (зони з фазою 'done' не рахуються).
 */
export function busySides(zones, nowMs, y) {
  const busy = { left: false, right: false };
  for (const z of zones) if (zonePhase(z, nowMs) !== 'done' && y >= z.yFrom && y <= z.yTo) busy[z.side] = true;
  return busy;
}

/** Плаксій (повінь): зони на обох стінах на всю висоту [top, bottom], на стіні dry — сухе вікно gapPx довкола y. */
export function floodZones({ dry, y, gapPx, top, bottom, bornAt, warnMs, ms }) {
  const wet = dry === 'left' ? 'right' : 'left';
  const base = { bornAt, warnMs, ms };
  return [
    { ...base, side: wet, yFrom: top, yTo: bottom },
    { ...base, side: dry, yFrom: top, yTo: y - gapPx / 2 },
    { ...base, side: dry, yFrom: y + gapPx / 2, yTo: bottom },
  ].filter((z) => z.yTo > z.yFrom);
}

/**
 * Патч 2026-12-26b: чи доступна боссові його «атака 2-го кола» — на колі ≥ 1 завжди, на 1-му — коли HP впало до firstLoopAt.
 */
export function loopAttackOpen(enhanced, hpFrac) {
  return enhanced || hpFrac <= BALANCE.bossLoop.firstLoopAt;
}

/** Чи нова атака на цьому номері атаки (з 1): перша атака бою — нова, далі кожна every-та. */
export function loopAttackDue(attackNo, every) {
  return attackNo >= 1 && (attackNo - 1) % every === 0;
}
