// Чиста логіка унікальних карток Колі (етап 9, §9.4) і бонусу Кроків за боса без трофеїв (§0). Без Phaser.
import { BALANCE } from '../config/balance.js';

// Трофеї-5: нові — config/balanceLootKolya.js, game/loot/KolyaLootFx.js, systems/loot/kolya.js
export const KOLYA_LOOT_IDS = ['larva', 'iamkolya', 'shell', 'spear', 'hatch'];

/** Шкода плювка личинки: стала (фідбек-14: без росту від «Урону», рішення користувача). */
export function larvaDamage() {
  return BALANCE.kolyaLoot.larva.damage;
}

/**
 * §0: усі унікальні картки боса вже взяті (offered порожній) — бос дає ще lootStepsBonus від своїх Кроків.
 * Повертає скільки Кроків додати.
 */
export function lootStepsBonus(bossSteps, offered) {
  return offered.length ? 0 : Math.round(bossSteps * BALANCE.lootStepsBonus);
}

// ---------- Трофеї-5: «Голодний Коля» (id shell), «Бамбуковий спис», «Виводок» ----------

/** Чи це ворожий СНАРЯД (куля, стріла, плювок, лід, цукерка): позначку isEnemyShot ставить GameScene в overlap зі снарядами. Дотик, шипи, лава, рядкові джерела — ні. */
export function isEnemyShot(src) {
  return Boolean(src && typeof src === 'object' && src.isEnemyShot);
}

// частини атак босів — не моби: вагон потяга Шкодька, аура ведмедя
const NOT_PREY = new Set(['wagon', 'bearAura']);

/**
 * Патч 2026-12-21: «Голодний Коля» (id shell, було «Мушля Колі») — що з'їсти замість удару по гравцю:
 * 'shot' — ворожий снаряд, 'mob' — живий звичайний ворог (дотик), null — не їсть (бос, шипи, лава, атаки босів).
 */
export function hungryPrey(src) {
  if (isEnemyShot(src)) return 'shot';
  if (src && typeof src === 'object' && typeof src.takeHit === 'function' && !src.isBoss && !NOT_PREY.has(src.type) && src.active !== false && src.hp > 0) return 'mob';
  return null;
}

/** «Голодний Коля» заряджений? state — null (ще не поглинала) або { readyAt }. */
export function shellReady(state, nowMs) {
  return !state || nowMs >= state.readyAt;
}

/** «Голодний Коля» з'їв удар: розряджається на rechargeMs. */
export function shellAbsorb(_state, nowMs, rechargeMs) {
  return { readyAt: nowMs + rechargeMs };
}

/** Кого пробиває спис: живі видимі вороги ВИЩЕ за гравця, чий центр у смузі widthPx (повна ширина) навколо його x. Кожен один раз. */
export function spearVictims(player, enemies, widthPx) {
  const half = widthPx / 2;
  const seen = new Set();
  const out = [];
  for (const e of enemies) {
    if (seen.has(e) || !e.active || e.hp <= 0) continue;
    if (e.y < player.y && Math.abs(e.x - player.x) <= half) {
      seen.add(e);
      out.push(e);
    }
  }
  return out;
}

/** Чи вилуплюється личинка з цієї смерті: не бос і випав шанс (rng — rand). */
export function hatchRolls(ev, rng, chance) {
  return !ev.isBoss && rng() < chance;
}

/** Ліміт: живих личинок виводку має бути менше за maxAlive — так ланцюг смертей не вибухає. */
export function hatchAllowed(alive, maxAlive) {
  return alive < maxAlive;
}

/** Найближчий живий ворог до точки смерті (сам загиблий — exclude — не береться); null, якщо нікого. */
export function hatchTarget(from, enemies, exclude) {
  let best = null;
  let bestD = Infinity;
  for (const e of enemies) {
    if (e === exclude || !e.active || e.hp <= 0) continue;
    const d = Math.hypot(e.x - from.x, e.y - from.y);
    if (d < bestD) {
      bestD = d;
      best = e;
    }
  }
  return best;
}
