import { BALANCE } from '../config/balance.js';
import { availableCards, CARD_IDS } from './Progression.js';
import { L } from '../i18n/index.js';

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

export { stepTicker } from './Ticker.js'; // перенесено в нейтральний модуль (рецензія M7); ре-експорт для старих імпортів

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
  return L(`Мішок: ${base} ${count}`, `Sack: ${base} ${count}`);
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

/** Патч 2026-12-26, «Стрічка-пастка»: досвід за втрачене життя — xpShare рівня (need — досвід до рівня). */
export function ribbonXp(need) {
  return Math.max(1, Math.round(need * K.ribbon.xpShare));
}

/** «Дзвіночок»: множник інтервалу подарунків (1 — картки немає). */
export function bellGiftMul(relics) {
  return relics.includes('bell') ? K.bell.giftEveryMul : 1;
}

/** «Дзвіночок»: скільки Шагів додає кожен підібраний подарунок. */
export function bellExtraSteps(relics) {
  return relics.includes('bell') ? K.bell.extraSteps : 0;
}

/** Патч 2026-12-21, «Дзвіночок»: досвід, що додає кожен підібраний подарунок — xpShare рівня (need — досвід до рівня). */
export function bellXp(relics, need) {
  return relics.includes('bell') ? Math.max(1, Math.round(need * K.bell.xpShare)) : 0;
}
