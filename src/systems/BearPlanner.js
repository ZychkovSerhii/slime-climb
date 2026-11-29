// Білий ведмідь — міні-бос (етап 10, §10.2): серії стрибків, аура, миші на допомогу. Без Phaser.
import { BALANCE } from '../config/balance.js';

const BB = BALANCE.bearBoss;

/**
 * Фідбек-13: числа ведмедя типу type — 'bear' (білий) або 'lavaBear' (Вулканічний: бере все з білого, свої ім'я, HP, аура).
 * texture — ключ спрайта.
 */
export function bearCfg(type = 'bear') {
  if (type !== 'lavaBear') return { ...BB, aura: { color: 0xcfe8ff, ...BB.aura }, texture: 'bear', batsBiome: 'winter' };
  const L = BALANCE.lavaBear;
  return { ...BB, ...L, aura: { ...BB.aura, ...L.aura }, texture: 'lavaBear', batsBiome: 'lava' };
}

/** Скільки стрибків у серії: посилений (коло 1+) — на enhancedJumps більше. */
export function bearJumps(enhanced = false) {
  return BB.jump.jumps + (enhanced ? BB.jump.enhancedJumps : 0);
}

/** Повзання між серіями: випадково в [crawlMinMs, crawlMaxMs]. */
export function crawlMs(rng) {
  return BB.crawlMinMs + rng() * (BB.crawlMaxMs - BB.crawlMinMs);
}

/**
 * Де повзає ведмідь (центр по y): від zone.top до (y гравця − zone.bottomGap), не нижче top.
 * sameWall — на стіні гравця: лише нижні zone.sameWallSpan px, там його дістає сокира.
 */
export function bearZone(playerY, sameWall = false) {
  const maxY = Math.max(BB.zone.top, playerY - BB.zone.bottomGap);
  const minY = sameWall ? Math.max(BB.zone.top, maxY - BB.zone.sameWallSpan) : BB.zone.top;
  return { minY, maxY };
}

/** Чи час атакувати, не чекаючи таймера повзання: гравець ближче за attackRangePx і ведмідь повзає не менше attackMinCrawlMs. */
export function attackNow(dist, crawledMs) {
  return dist <= BB.jump.attackRangePx && crawledMs >= BB.jump.attackMinCrawlMs;
}

/** Миші на допомогу — раз, коли HP упало до batsAt. */
export function bearBatsDue(hpFrac, done) {
  return !done && hpFrac <= BB.batsAt;
}

/** Вилетів за край біля x: з'являється на протилежній стіні. */
export function reenterSide(exitX, width) {
  return exitX < width / 2 ? 'right' : 'left';
}

/** Чи час ставати на задні лапи: аури немає і минуло rearEveryMs від попереднього ричання (перше — rearFirstMs від появи). */
export function rearDue(nowMs, nextRearAt, auraUp) {
  return !auraUp && nowMs >= nextRearAt;
}
