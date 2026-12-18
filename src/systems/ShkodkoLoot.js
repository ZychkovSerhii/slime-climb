import { BALANCE } from '../config/balance.js';
import { availableCards, CARD_IDS } from './Progression.js';

// Чиста логіка унікальних карток Шкодька (етап 6c). Без Phaser.
// Картки — ті самі 'loot:<id>', що в павучихи, і лежать у progression.relics.

const K = BALANCE.shkodkoLoot;

// Трофеї-5: по 5 карток на боса (нові — config/balanceLootShkodko.js, game/loot/ShkodkoLootFx.js, systems/loot/shkodko.js)
export const SHKODKO_LOOT_IDS = ['sack', 'iam', 'elfHelper', 'ribbon', 'bell'];

/** Трансформації: діє остання взята ('form' — павук, 'iam' — Шкодько, 'iamkolya' — Коля, 'iamkazan' — Казан) або null. */
export const FORM_IDS = ['form', 'iam', 'iamkolya', 'iamkazan'];
export function activeForm(relics) {
  for (let i = relics.length - 1; i >= 0; i--) if (FORM_IDS.includes(relics[i])) return relics[i];
  return null;
}

/** Скін трансформації або null (тоді — куплений скін). */
export function formSkin(relics) {
  const f = activeForm(relics);
  return { form: 'slimeSpider', iam: 'slimeShkodko', iamkolya: 'slimeKolya', iamkazan: 'slimeKazan' }[f] ?? null;
}

/**
 * Скільки разів спрацював таймер на кроці: state { nextAt } (null — ще не стартував).
 * Перший раз — через everyMs від старту. Повертає { state, count }.
 */
export function stepTicker(state, nowMs, everyMs) {
  if (!state) return { state: { nextAt: nowMs + everyMs }, count: 0 };
  let { nextAt } = state;
  let count = 0;
  while (nowMs >= nextAt) {
    nextAt += everyMs;
    count += 1;
  }
  return { state: count ? { nextAt } : state, count };
}

/** Що випало з мішка: 'bombs' | 'xp' | 'steps' | 'skill' (за вагами K.sack.weights). */
export function rollSack(rng, weights = K.sack.weights) {
  const entries = Object.entries(weights);
  const total = entries.reduce((a, [, w]) => a + w, 0);
  let r = rng() * total;
  for (const [id, w] of entries) {
    if (r < w) return id;
    r -= w;
  }
  return entries[entries.length - 1][0];
}

/** Картка-навичка для прокачки з мішка: вже взята, не зброя, ще не на максимумі. null — нема. */
export function sackSkillCard(p, rng) {
  const open = availableCards(p);
  const pool = CARD_IDS.filter((id) => (p.picks[id] ?? 0) > 0 && open.includes(id));
  if (!pool.length) return null;
  return pool[Math.min(Math.floor(rng() * pool.length), pool.length - 1)];
}

/** Фідбек-17: короткий напис над слизаком — «Мішок: Сюрикени 3» (count — скільки разів картку взято вже з цим разом). */
export function sackSkillText(title, count) {
  const base = String(title).replace(/\s*\+?\d+(\s*★)?\s*$/u, '').trim(); // у назві картки вже може бути номер наступної прокачки
  return `Мішок: ${base} ${count}`;
}

/** До n різних найближчих до гравця цілей для своїх бомб (targets — [{x, y}]). */
export function bombTargets(player, targets, n) {
  const d = (t) => Math.hypot(t.x - player.x, t.y - player.y);
  return [...targets].sort((a, b) => d(a) - d(b)).slice(0, n);
}

/** Шкода своєї бомби: база + те, що дали картки «Урон». */
export function friendlyBombDamage(weaponDamage, base = K.bomb.damage) {
  return base + (weaponDamage - BALANCE.projectileDamage);
}

/** Хто з цілей у радіусі вибуху. */
export function blastVictims(bomb, targets, radius = K.bomb.radiusPx) {
  return targets.filter((t) => Math.hypot(t.x - bomb.x, t.y - bomb.y) <= radius);
}

// ---------- Трофеї-5: чиста логіка нових карток ----------

/** «Ельф-підмайстер»: найближчий ІНШИЙ живий ворог у межах bouncePx від цілі hit; null — відскакувати нікуди. */
export function elfBounceTarget(hit, enemies, bouncePx = K.elfHelper.bouncePx) {
  let best = null;
  let bestD = Infinity;
  for (const t of enemies) {
    if (t === hit || !t.active || !(t.hp > 0)) continue;
    const d = Math.hypot(t.x - hit.x, t.y - hit.y);
    if (d <= bouncePx && d < bestD) {
      bestD = d;
      best = t;
    }
  }
  return best;
}

/** «Стрічка-пастка»: чи минув кулдаун від останнього спрацювання (lastAt — null, якщо ще не було). */
export function ribbonReady(lastAt, nowMs, cdMs = K.ribbon.cdMs) {
  return lastAt === null || nowMs - lastAt >= cdMs;
}

/** «Дзвіночок»: множник інтервалу подарунків (1 — картки немає). */
export function bellGiftMul(relics) {
  return relics.includes('bell') ? K.bell.giftEveryMul : 1;
}

/** «Дзвіночок»: скільки Шагів додає кожен підібраний подарунок. */
export function bellExtraSteps(relics) {
  return relics.includes('bell') ? K.bell.extraSteps : 0;
}
