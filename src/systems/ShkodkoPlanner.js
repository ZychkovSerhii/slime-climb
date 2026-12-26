// Логіка боса «Шкодько» (етап 6b, специфікація §6.2) без Phaser: фази, точки танцю, бомби, подарунковий дощ, HP-пороги.
import { BALANCE } from '../config/balance.js';

const S = BALANCE.shkodko;

/** Скільки подарунків-бомб у залпі: з 2-го кола (enhanced) — на loopLess менше (патч 2026-12-26b). */
export function volleyCount(enhanced) {
  return S.volley.count - (enhanced ? S.volley.loopLess : 0);
}

/**
 * Фаза за часткою HP. Фази не відкочуються: prev — поточна фаза (1…4), лікування дощем її не знижує.
 * 'train' і 'rage' (після потяга) керує сам бос, ця функція рахує лише 1–4.
 */
export function phaseFor(hpFrac, prev = 1) {
  let p = 1;
  if (hpFrac <= S.phases.p4) p = 4;
  else if (hpFrac <= S.phases.p3) p = 3;
  else if (hpFrac <= S.phases.p2) p = 2;
  return Math.max(p, prev);
}

/** Параметри танцю для фази (1, 2, 3) або 'rage'. */
export function danceCfg(phase) {
  if (phase === 'rage') return S.dance.rage;
  return S.dance[`p${Math.min(Math.max(phase, 1), 3)}`];
}

/**
 * Наступна точка танцю. stopNo рахується з 1; кожна aimEvery-та — на гравця (x у межах коридору, y — його висота
 * мінус abovePx). abovePx 0 — ривок з укусом (фаза 1, з попередженням); фідбек-15: інакше — зависає над гравцем,
 * бо без попередження він просто таранив слизака. bounds: { minX, maxX, minY, maxY }.
 */
export function danceTarget(stopNo, aimEvery, player, bounds, rng, abovePx = 0) {
  const clampX = (x) => Math.min(Math.max(x, bounds.minX), bounds.maxX);
  if (aimEvery > 0 && stopNo % aimEvery === 0) return { x: clampX(player.x), y: Math.max(player.y - abovePx, bounds.minY), aimed: true };
  return {
    x: bounds.minX + rng() * (bounds.maxX - bounds.minX),
    y: bounds.minY + rng() * (bounds.maxY - bounds.minY),
    aimed: false,
  };
}

/** Зона танцю: між стінами, від zone.top до (y гравця − bottomGap). */
export function danceBounds(width, halfW, playerY) {
  const minX = BALANCE.wallWidth + halfW;
  const maxX = width - BALANCE.wallWidth - halfW;
  const minY = S.zone.top;
  const maxY = Math.max(minY, playerY - S.zone.bottomGap);
  return { minX, maxX, minY, maxY };
}

/**
 * Куди падають n бомб: частка nearPlayerShare — біля гравця (±nearSpreadPx по x, по y — на його висоті),
 * решта — випадково в коридорі між zone.top і висотою гравця. laneMin/laneMax — межі центру бомби.
 */
export function bombTargets(n, player, laneMin, laneMax, rng) {
  const B = S.bomb;
  const clamp = (x) => Math.min(Math.max(x, laneMin), laneMax);
  const out = [];
  for (let i = 0; i < n; i++) {
    if (rng() < B.nearPlayerShare) {
      out.push({ x: clamp(player.x + (rng() * 2 - 1) * B.nearSpreadPx), y: player.y - rng() * 40 });
    } else {
      out.push({ x: laneMin + rng() * (laneMax - laneMin), y: S.zone.top + rng() * (player.y - S.zone.top) });
    }
  }
  return out;
}

/** Запал бомби: випадково в [fuseMinMs, fuseMaxMs]. */
export function bombFuseMs(rng) {
  return S.bomb.fuseMinMs + rng() * (S.bomb.fuseMaxMs - S.bomb.fuseMinMs);
}

/** Чи зачіпає вибух гравця. */
export function blastHits(bomb, player, radius = S.bomb.radiusPx) {
  return Math.hypot(bomb.x - player.x, bomb.y - player.y) <= radius;
}

// ---------- Подарунковий дощ (фаза 3) ----------

/** Стан дощу: { startMs, spawned, collected, done }. Подарунки з'являються рівномірно за durationMs. */
export function createRush(nowMs) {
  return { startMs: nowMs, spawned: 0, collected: 0, done: false };
}

/** Скільки подарунків уже мало з'явитися на nowMs (перший — одразу). */
export function rushDueCount(rush, nowMs) {
  const R = S.rush;
  const k = Math.floor(((nowMs - rush.startMs) / R.durationMs) * R.count) + 1;
  return Math.min(Math.max(k, 0), R.count);
}

/**
 * x нового подарунка в [laneMin, laneMax] (як giftX: по 20% відступу з країв), не ближче minGap до prevXs.
 * 12 спроб; якщо вільного місця нема — бере найвіддаленіший від решти кандидат.
 */
export function pickGiftX(rng, laneMin, laneMax, prevXs, minGap) {
  const pad = (laneMax - laneMin) * 0.2;
  let best = null;
  let bestDist = -1;
  for (let i = 0; i < 12; i++) {
    const x = laneMin + pad + rng() * (laneMax - laneMin - 2 * pad);
    const d = prevXs.length ? Math.min(...prevXs.map((p) => Math.abs(p - x))) : Infinity;
    if (d >= minGap) return x;
    if (d > bestDist) { best = x; bestDist = d; }
  }
  return best;
}

/**
 * Фідбек-10: x цукерки дощу в тій самій смузі, що й подарунки (по 20% відступу — стіни й гравець на них не під ударом),
 * не ближче minGap до giftXs. Перебирає смугу кроком 10 px і бере випадкову з придатних; немає жодної — null
 * (подарунки щільно — цукерку краще відкласти, ніж кинути впритул).
 */
export function pickCandyX(rng, laneMin, laneMax, giftXs, minGap) {
  const pad = (laneMax - laneMin) * 0.2;
  const lo = laneMin + pad;
  const hi = laneMax - pad;
  const dist = (x) => (giftXs.length ? Math.min(...giftXs.map((g) => Math.abs(g - x))) : Infinity);
  const xs = [];
  for (let x = lo; x <= hi + 1e-9; x += 10) xs.push(x);
  const ok = xs.filter((x) => dist(x) >= minGap);
  return ok.length ? ok[Math.floor(rng() * ok.length) % ok.length] : null;
}

/** Дощ скінчився: час вийшов (плюс час падіння останнього — його ще можна зловити). */
export function rushOver(rush, nowMs, fallMs) {
  return nowMs >= rush.startMs + S.rush.durationMs + fallMs;
}

/**
 * Лікування після дощу: ціль не виконано → +healFail від maxHp (фідбек-6: 25%), але HP не вище healCap
 * і ніколи не нижче поточного. hp — поточне, повертає нове HP.
 */
export function rushHeal(hp, maxHp, collected) {
  const R = S.rush;
  if (collected >= R.goal) return hp;
  const healed = hp + R.healFail * maxHp;
  return Math.max(hp, Math.min(healed, R.healCap * maxHp));
}

// ---------- Потяг і лють ----------

/**
 * Шкода по Шкодьку, що визирає з потяга: HP не опускається нижче peekFloor (визирання не добиває).
 * Повертає нове HP.
 */
export function peekDamage(hp, maxHp, damage) {
  const floor = S.train.peekFloor * maxHp;
  if (hp <= floor) return hp;
  return Math.max(hp - damage, floor);
}

/** HP після потяга: min(поточне, rageHpCap), але не менше 1. */
export function afterTrainHp(hp, maxHp) {
  return Math.max(1, Math.min(hp, Math.round(S.rageHpCap * maxHp)));
}

/**
 * Чи можна кинути віяло цукерок зараз: не впритул (minPx, фідбек-13) і згори — щонайменше minAbovePx над гравцем
 * (фідбек-15): лише крутий кидок можна обійти стрибком на іншу стіну.
 */
export function candyClear(boss, player) {
  const C = S.candy;
  return player.y - boss.y >= C.minAbovePx && Math.hypot(player.x - boss.x, player.y - boss.y) >= C.minPx;
}

/** Кути віяла цукерок навколо напрямку aim (радіани). */
export function candyAngles(aim) {
  const C = S.candy;
  const d = (C.spreadDeg * Math.PI) / 180;
  return Array.from({ length: C.count }, (_, i) => aim + (i - (C.count - 1) / 2) * d);
}
