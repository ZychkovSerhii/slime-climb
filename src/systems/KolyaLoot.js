// Чиста логіка унікальних карток Колі (етап 9, §9.4) і бонусу Шагів за боса без трофеїв (§0). Без Phaser.
import { BALANCE } from '../config/balance.js';

// Трофеї-5: нові — config/balanceLootKolya.js, game/loot/KolyaLootFx.js, systems/loot/kolya.js
export const KOLYA_LOOT_IDS = ['larva', 'iamkolya', 'shell', 'spear', 'hatch'];

/** Шкода плювка личинки: стала (фідбек-14: без росту від «Урону», рішення користувача). */
export function larvaDamage() {
  return BALANCE.kolyaLoot.larva.damage;
}

/**
 * §0: усі унікальні картки боса вже взяті (offered порожній) — бос дає ще lootStepsBonus від своїх Шагів.
 * Повертає скільки Шагів додати.
 */
export function lootStepsBonus(bossSteps, offered) {
  return offered.length ? 0 : Math.round(bossSteps * BALANCE.lootStepsBonus);
}
