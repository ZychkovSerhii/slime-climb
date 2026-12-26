import { BALANCE } from '../config/balance.js';

// Чиста логіка атак основної зброї (етап 4a). main — id зброї з BALANCE.weapons або null (стартовий постріл).

const U = BALANCE.weaponUpgrades;

/** Приріст шкоди за одну прокачку: спільний damageAdd або свій у зброї (дробовик — менший, бо куль кілька). */
export function weaponDamageAdd(main) {
  return U[main]?.damageAdd ?? U.damageAdd;
}

/**
 * Шкода одного удару: поточна шкода пострілу (база + «Урон») × множник зброї
 * + damageAdd за кожну прокачку основної зброї (фідбек-2).
 */
export function attackDamage(main, baseDamage, upgrades = 0) {
  const add = main ? weaponDamageAdd(main) * upgrades : 0;
  return baseDamage * (BALANCE.weapons[main]?.damageMul ?? 1) + add;
}

/** Множник швидкості стрибка від зброї (Ворота чакри — швидші стрибки). */
export function weaponJumpMul(main) {
  return BALANCE.weapons[main]?.jumpSpeedMul ?? 1;
}

/** Радіус розмаху сокири для ширини екрана width. */
export function axeRadius(width, upgrades = 0) {
  return Math.min(width * BALANCE.weapons.axe.radiusFrac * U.axe.radiusStep ** upgrades, width * U.axe.radiusMaxFrac);
}

/** Вигляд сокири (етап 10): індекс кадру 0…4 за прокачками (U.axe.tiers). */
export function axeTier(upgrades = 0) {
  let t = 0;
  U.axe.tiers.forEach((from, i) => {
    if (upgrades >= from) t = i;
  });
  return t;
}

/** Інтервал після прокачок: прокачки не опускають його нижче minFireIntervalMs (етап 10); якщо без них уже нижче — як є. */
function capped(ms, upMul) {
  return Math.max(ms * upMul, Math.min(ms, BALANCE.minFireIntervalMs));
}

/** Чи з'явилась міні-сокира-помічниця (прокачка сокири до miniAxeAt). */
export function hasMiniAxe(main, upgrades) {
  return main === 'axe' && upgrades >= U.axe.miniAxeAt;
}

/** Контент-18: кількість міні-сокир (0, 1 з miniAxeAt, 2 з twinMiniAt). */
export function miniAxeCount(main, upgrades) {
  if (main !== 'axe') return 0;
  return (upgrades >= U.axe.miniAxeAt ? 1 : 0) + (upgrades >= U.axe.twinMiniAt ? 1 : 0);
}

/** Контент-18: чи n-й розмах (з 1) важкий. */
export function axeHeavy(upgrades, n) {
  return upgrades >= U.axe.heavyAt && n % U.axe.heavyEvery === 0;
}

/** Контент-18: множник шкоди дробовика впритул (distPx — від стрільця до цілі). */
export function shotgunCloseMul(upgrades, distPx) {
  return upgrades >= U.shotgun.closeAt && distPx <= U.shotgun.closePx ? U.shotgun.closeMul : 1;
}

/** Контент-18: чи підпалює n-та куля (з 1). */
export function shotgunIgnites(upgrades, n) {
  return upgrades >= U.shotgun.igniteAt && n % U.shotgun.igniteEvery === 0;
}

/** Контент-18: чи n-й постріл (з 1) — дуплет. */
export function shotgunDouble(upgrades, n) {
  return upgrades >= U.shotgun.doubleAt && n % U.shotgun.doubleEvery === 0;
}

/** Розмір черги чакри з урахуванням прокачки. */
export function chakraBurst(upgrades = 0) {
  return Math.min(BALANCE.weapons.chakra.burst + Math.floor(upgrades / U.chakra.burstEvery), U.chakra.burstMax);
}

/** Контент-18: чи n-а (з 1, у черзі) куля чакри розколюється при влучанні. */
export function chakraSplit(upgrades, n) {
  return upgrades >= U.chakra.splitAt && n > 0 && n % U.chakra.splitEvery === 0;
}

/** Контент-18: чи кулі чакри збивають ворожі снаряди. */
export function chakraParry(upgrades) {
  return upgrades >= U.chakra.parryAt;
}

/** Контент-18: чи остання куля черги пробиває ворогів. */
export function chakraPierceLast(upgrades) {
  return upgrades >= U.chakra.pierceAt;
}

/** Контент-18: чи може куля чакри збити цей ворожий снаряд — атаки босів (сітка павучихи, кришка Казана) ні. */
export function chakraCanParry(bullet) {
  return !bullet.bossAttack;
}

/** Контент-18: множник перезарядки черги чакри (<1 — швидше). */
export function chakraReloadMul(upgrades) {
  return upgrades >= U.chakra.breathAt ? U.chakra.breathMul : 1;
}

/** Контент-18: «Громовідвід» — додатковий удар (0 чи 1), коли ланцюг складається з однієї цілі. */
export function lightningRodHits(upgrades, chainLen) {
  return upgrades >= U.lightning.rodAt && chainLen === 1 ? 1 : 0;
}

/** Множник інтервалу атаки від прокачки основної зброї (<1 — частіше). */
export function upgradeIntervalMul(main, upgrades = 0) {
  if (!upgrades) return 1;
  if (main === 'axe') return U.axe.intervalStep ** upgrades;
  if (U[main]?.speedStep) return 1 / U[main].speedStep ** upgrades; // дробовик, чакра, етап 14
  return 1;
}

// ---------- Контент-18: кислотний плювач ----------

/** Кислота на рівні upgrades: радіус бризок (зі стелею), крапель за раз, чи є калюжа й липкість. */
export function acidStats(upgrades = 0) {
  const A = U.acid;
  return {
    splashPx: Math.min(BALANCE.weapons.acid.splashPx * A.splashStep ** upgrades, A.splashMaxPx),
    count: upgrades >= A.twinAt ? 2 : 1,
    puddle: upgrades >= A.puddleAt,
    sticky: upgrades >= A.stickyAt,
  };
}

/**
 * Патч 2026-12-21: яд кислоти на прокачці upgrades — null до poisonAt, далі { slow, dps, durationMs };
 * кожна прокачка після poisonAt — ще −slowStep швидкості (до slowMax) і +dpsStep шкоди/с.
 */
export function acidPoison(upgrades = 0) {
  const A = U.acid;
  if (upgrades < A.poisonAt) return null;
  const P = A.poison;
  const extra = upgrades - A.poisonAt;
  return { slow: Math.min(P.slow + P.slowStep * extra, P.slowMax), dps: P.dps + P.dpsStep * extra, durationMs: P.durationMs };
}

/**
 * Ефекти влучання (hitEffects) з ядом кислоти: сповільнення множиться з наявним (як отрута «Отруйної морди»),
 * шкода за секунду складається, тривалість — довша. poison null — fx без змін.
 */
export function withAcidPoison(fx, poison) {
  if (!poison) return fx;
  const f = 1 - poison.slow;
  const s = fx?.slow;
  const slow = s
    ? { ...s, factor: s.factor * f, bossFactor: (s.bossFactor ?? s.factor) * f, durationMs: Math.max(s.durationMs, poison.durationMs) }
    : { factor: f, bossFactor: f, durationMs: poison.durationMs, ice: false };
  const dot = { dps: (fx?.dot?.dps ?? 0) + poison.dps, durationMs: Math.max(fx?.dot?.durationMs ?? 0, poison.durationMs) };
  const pois = { durationMs: Math.max(fx?.poison?.durationMs ?? 0, poison.durationMs) };
  return { ...fx, slow, dot, poison: pois };
}

/** Чи n-й постріл (з 1) — велика крапля (×bigMul шкоди). */
export function acidBig(upgrades, n) {
  return upgrades >= U.acid.bigAt && n > 0 && n % U.acid.bigEvery === 0;
}

/** Патч 2026-12-25: чи n-а атака (з 1) мітить ворога. */
export function acidMarks(n) {
  return n > 0 && n % BALANCE.weapons.acid.markEvery === 0;
}

/** Шкода бризок сусідам від прямого удару damage. */
export function splashDamage(damage) {
  return damage * BALANCE.weapons.acid.splashMul;
}

/** Шкода калюжі за один тік: damage × puddleDpsMul за секунду, боси ×puddleBossMul. */
export function puddleTickDamage(damage, isBoss) {
  const A = U.acid;
  return damage * A.puddleDpsMul * (A.puddleTickMs / 1000) * (isBoss ? A.puddleBossMul : 1);
}

/**
 * Лічильник калюжі: після dt мс життя — скільки тіків уже мало бути (floor(age/tickMs), без дрейфу накопичення), чи вийшов
 * строк. Спершу тік, потім зникнення: калюжа на 2000 мс б'є 4 рази (500/1000/1500/2000). Повертає { ageMs, ticksDone, tick, expired }.
 */
export function puddleAdvance(ageMs, ticksDone, dt, lifeMs, tickMs) {
  const age = ageMs + dt;
  const due = Math.floor(age / tickMs);
  return { ageMs: age, ticksDone: Math.max(ticksDone, due), tick: due > ticksDone, expired: age >= lifeMs };
}

/** Допуск вікна тіку (мс): кадр — не точно 500 мс. [Claude] контент-18 */
const PUDDLE_GATE_SLACK_MS = 50;

/**
 * Одне вікно puddleTickMs на ворога незалежно від числа калюж: ворог, якого вже шкодила кислота менш ніж tickMs тому
 * (lastAt — enemy.acidTickAt), цим тіком не б'ється. Калюжі, що перекриваються, не складаються.
 */
export function puddleTickReady(lastAt, nowMs, tickMs) {
  return lastAt == null || nowMs - lastAt >= tickMs - PUDDLE_GATE_SLACK_MS;
}

/** Спільна стеля сповільнення: добуток множників швидкості, але не нижче SLOW_FLOOR (отрута + крига + кислота). */
export const SLOW_FLOOR = 0.5;
export function slowMul(...factors) {
  return Math.max(SLOW_FLOOR, factors.reduce((a, f) => a * f, 1));
}

// ---------- Етап 14: блискавка, вогонь, бумеранг, рикошет дробовика ----------

/** Скільки ворогів б'є ланцюг блискавки і що відкрито на рівні upgrades. */
export function lightningStats(upgrades = 0) {
  const L = U.lightning;
  return {
    targets: BALANCE.weapons.lightning.targets + L.moreAt.filter((at) => upgrades >= at).length,
    overload: upgrades >= L.overloadAt,
    blast: upgrades >= L.blastAt,
  };
}

/** Фідбек-10: чи n-й (з 1) розряд — «Перевантаження» (×overloadMul по всьому ланцюгу). */
export function isOverload(upgrades, n) {
  const L = U.lightning;
  return upgrades >= L.overloadAt && n > 0 && n % L.overloadEvery === 0;
}

/** Патч 2026-12-26b: чи n-й (з 1) розряд лишає кульову блискавку. */
export function leavesBall(upgrades, n) {
  const L = U.lightning;
  return upgrades >= L.ballAt && n > 0 && n % L.ballEvery === 0;
}

/** Фідбек-10: перша ціль блискавки — лише ближче rangePx до слизака (раніше будь-хто на екрані, і ще не видимих угорі). */
export function lightningInRange(origin, targets, rangePx = BALANCE.weapons.lightning.rangePx) {
  return targets.filter((t) => (t.x - origin.x) ** 2 + (t.y - origin.y) ** 2 <= rangePx * rangePx);
}

/** Фідбек-10: самонаведення куль чакри з homingAt — { degPerSec, stopPx } або null. */
export function chakraHoming(upgrades = 0) {
  const C = U.chakra;
  return upgrades >= C.homingAt ? { degPerSec: C.homingDegPerSec, stopPx: C.homingStopPx } : null;
}

/**
 * Доворот швидкості (vx, vy) на точку (dx, dy) — вектор від кулі до цілі — не більше maxRad радіан.
 * Довжина швидкості не міняється.
 */
export function steer(vx, vy, dx, dy, maxRad) {
  const speed = Math.hypot(vx, vy);
  if (!speed || (!dx && !dy)) return { vx, vy };
  const cur = Math.atan2(vy, vx);
  let diff = Math.atan2(dy, dx) - cur;
  diff = Math.atan2(Math.sin(diff), Math.cos(diff)); // у межах −π…π
  const a = cur + Math.max(-maxRad, Math.min(maxRad, diff));
  return { vx: Math.cos(a) * speed, vy: Math.sin(a) * speed };
}

/** Фідбек-10: чи n-й (з 1) розмах сокири пускає ударну хвилю. */
export function axeWave(upgrades, n) {
  const A = U.axe;
  return upgrades >= A.waveAt && n > 0 && n % A.waveEvery === 0;
}

/**
 * Фідбек-10, «Кровожерність» (сокира з bloodAt): state { kills, lastAt } після нових вбивств сокирою.
 * Повертає { state, heal }: кожні bloodKills вбивств — +1 життя, не частіше bloodCdMs; з повними життями
 * (canHeal false) або на перезарядці лічильник не скидається — лікування дочекається.
 */
export function stepBloodlust(state, upgrades, newKills, nowMs, canHeal) {
  const A = U.axe;
  if (upgrades < A.bloodAt) return { state, heal: false };
  const kills = state.kills + newKills;
  const ready = state.lastAt === null || nowMs - state.lastAt >= A.bloodCdMs;
  if (kills >= A.bloodKills && ready && canHeal) return { state: { kills: kills - A.bloodKills, lastAt: nowMs }, heal: true };
  return { state: { ...state, kills: Math.min(kills, A.bloodKills) }, heal: false };
}

/**
 * Ланцюг блискавки: перша ціль first, далі щоразу найближчий ще не вражений до chainPx від попереднього.
 * Не більше max цілей. Повертає масив цілей по порядку.
 */
export function chainTargets(first, targets, max, chainPx = BALANCE.weapons.lightning.chainPx) {
  if (!first) return []; // баг 2026-11-21: жива ціль могла загинути від слизака в тому ж кадрі
  const out = [first];
  const left = targets.filter((t) => t !== first && t.active !== false);
  while (out.length < max && left.length) {
    const last = out[out.length - 1];
    let best = -1;
    let bestD = chainPx * chainPx;
    left.forEach((t, i) => {
      const d = (t.x - last.x) ** 2 + (t.y - last.y) ** 2;
      if (d <= bestD) {
        bestD = d;
        best = i;
      }
    });
    if (best < 0) break;
    out.push(left.splice(best, 1)[0]);
  }
  return out;
}

/** Шкода i-го (з 0) удару ланцюга: кожен перескок слабший у falloff раз. */
export function chainDamage(damage, i) {
  return damage * BALANCE.weapons.lightning.falloff ** i;
}

/**
 * Горіння вогняного жезла від удару damage: { dps, durationMs, stacks } + що відкрито (spread, explode).
 * Контент-18: stacks — 1 або stackMax з stackAt; dps ×bossBurnMul на босі з bossBurnAt (bossMul — для Enemy, що не знає
 * про прокачку; isBoss — коли відомо одразу).
 */
export function burnStats(damage, upgrades = 0, isBoss = false) {
  const F = BALANCE.weapons.fire;
  const A = U.fire;
  const bossMul = upgrades >= A.bossBurnAt ? A.bossBurnMul : 1;
  return {
    dps: damage * F.burnMul * (1 + A.burnStep * upgrades) * (isBoss ? bossMul : 1),
    durationMs: F.burnMs + A.burnMsStep * upgrades,
    spread: upgrades >= A.spreadAt,
    explode: upgrades >= A.explodeAt,
    stacks: upgrades >= A.stackAt ? A.stackMax : 1,
    bossMul,
  };
}

/** Контент-18: чи n-й постріл (з 1) вогняного жезла — куля, що вибухає. */
export function fireBall(upgrades, n) {
  return upgrades >= U.fire.ballAt && n % U.fire.ballEvery === 0;
}

/** Горіння, перекинуте на сусіда: слабше в spreadMul раз (правка 2026-11-18 — додаткові цілі слабші за основну). */
export function spreadBurn(burn) {
  return { ...burn, dps: burn.dps * U.fire.spreadMul };
}

/** Шкода бумеранга i-му (з 0) ворогу за прохід: перший ×1, решта ×pierceMul. */
export function pierceDamage(damage, i) {
  return i === 0 ? damage : damage * BALANCE.weapons.boomerang.pierceMul;
}

/** Бумеранг на рівні upgrades: дальність (зі стелею), кількість і щит. */
export function boomerangStats(upgrades = 0) {
  const B = BALANCE.weapons.boomerang;
  const A = U.boomerang;
  return {
    rangePx: Math.min(B.rangePx * A.rangeStep ** upgrades, A.rangeMaxPx),
    count: upgrades >= A.tripleAt ? 3 : upgrades >= A.twinAt ? 2 : 1,
    shield: upgrades >= A.shieldAt,
    // контент-18: тривалість щита й множник шкоди зворотного шляху
    shieldMs: upgrades >= A.longShieldAt ? A.shieldMs * A.longShieldMul : A.shieldMs,
    backMul: upgrades >= A.backAt ? A.backMul : 1,
  };
}

/**
 * Крок бумеранга на dt мс. state { x, y, angle, travelled, back }: туди — по прямій під angle, доки не пролетить
 * rangePx; назад — прямо на home (слизак там, де він зараз: гравець стрибає, бумеранг доганяє). Повертає новий стан
 * з done: true, коли долетів до home (ближче catchPx).
 */
export function stepBoomerang(state, dt, speed, rangePx, home, catchPx = 24, seek = null) {
  const step = (speed * dt) / 1000;
  if (!state.back) {
    const travelled = Math.min(state.travelled + step, rangePx);
    const d = travelled - state.travelled;
    // фідбек-11: «бумеранг не влучає» — туди доворачує на ціль (seek), не більше turnRadPerSec
    const angle = seek ? turnToward(state.angle, Math.atan2(seek.y - state.y, seek.x - state.x), (BALANCE.weapons.boomerang.turnRadPerSec * dt) / 1000) : state.angle;
    const next = { ...state, angle, x: state.x + Math.cos(angle) * d, y: state.y + Math.sin(angle) * d, travelled };
    return { ...next, back: travelled >= rangePx, done: false };
  }
  const dx = home.x - state.x;
  const dy = home.y - state.y;
  const len = Math.hypot(dx, dy);
  if (len <= Math.max(step, catchPx)) return { ...state, x: home.x, y: home.y, done: true };
  return { ...state, x: state.x + (dx / len) * step, y: state.y + (dy / len) * step, done: false };
}

/** Кут from, повернутий до to не більше ніж на maxRad (найкоротшим шляхом). */
export function turnToward(from, to, maxRad) {
  const diff = Math.atan2(Math.sin(to - from), Math.cos(to - from));
  return from + Math.max(-maxRad, Math.min(maxRad, diff));
}

/**
 * Фідбек-10: ціль бумеранга — найближчий живий ворог не далі rangePx (раніше брався найближчий узагалі,
 * і бумеранг, не долетівши, повертався). null — кидати нема в кого.
 */
export function boomerangTarget(origin, targets, rangePx) {
  let best = null;
  let bestD = rangePx * rangePx;
  for (const t of targets) {
    if (!t || t.active === false || t.invulnerable) continue;
    const d = (t.x - origin.x) ** 2 + (t.y - origin.y) ** 2;
    if (d <= bestD) { best = t; bestD = d; }
  }
  return best;
}

/** Чи рикошетять дробинки на цьому рівні дробовика. */
export function shotgunRicochet(upgrades = 0) {
  return upgrades >= U.shotgun.ricochetAt;
}

/**
 * Цілі, які зачіпає коло радіуса r навколо center. sizeOf(t) — «радіус» самої цілі:
 * великий бос потрапляє під удар краєм тіла, а не лише центром.
 */
export function inRadius(center, targets, r, sizeOf = () => 0) {
  return targets.filter((t) => {
    const reach = r + sizeOf(t);
    return (t.x - center.x) ** 2 + (t.y - center.y) ** 2 <= reach * reach;
  });
}

/** Кути куль дробовика (радіани): у ціль і дві під ±spreadDeg; з прокачки extraAt — ще дві під ±extraDeg. */
export function shotgunAngles(aim, upgrades = 0) {
  const d = (BALANCE.weapons.shotgun.spreadDeg * Math.PI) / 180;
  const out = [aim, aim + d, aim - d];
  if (upgrades >= U.shotgun.extraAt) {
    const e = (U.shotgun.extraDeg * Math.PI) / 180;
    out.push(aim + e, aim - e);
  }
  return out;
}

export function createFireState() {
  return { cooldownMs: 0, burstLeft: 0 };
}

/**
 * Крок таймера атаки. hasTarget — чи є в кого бити (для сокири — хтось у радіусі).
 * Повертає { state, fire }. Без цілі не атакуємо, але й не втрачаємо готовність:
 * атака — щойно ціль з'явиться. Черга чакри не губиться, якщо ціль на мить зникла.
 */
export function stepFire(state, dt, { main, fireIntervalMs, hasTarget, upgrades = 0 }) {
  const cooldownMs = Math.max(state.cooldownMs - dt, 0);
  if (cooldownMs > 0 || !hasTarget) return { state: { ...state, cooldownMs }, fire: false };
  const up = upgradeIntervalMul(main, upgrades);
  if (main === 'chakra') {
    const c = BALANCE.weapons.chakra;
    const burstLeft = (state.burstLeft > 0 ? state.burstLeft : chakraBurst(upgrades)) - 1;
    const next = burstLeft > 0 ? c.burstGapMs : capped(fireIntervalMs * c.reloadMul * chakraReloadMul(upgrades), up);
    return { state: { cooldownMs: next, burstLeft }, fire: true };
  }
  const mul = BALANCE.weapons[main]?.intervalMul ?? 1; // сокира й етап 14
  return { state: { cooldownMs: capped(fireIntervalMs * mul, up), burstLeft: 0 }, fire: true };
}
