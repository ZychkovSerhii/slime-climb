// Фідбек-13: унікальна картка Мерця-Велетня «Армія мерців». Чиста логіка без Phaser. Картка — 'loot:necro'.
import { BALANCE } from '../config/balance.js';

const A = BALANCE.zombieLoot.army;

// Трофеї-5: нові — config/balanceLootZombie.js, game/loot/ZombieLootFx.js, systems/loot/zombie.js
export const ZOMBIE_LOOT_IDS = ['necro', 'secondHeart', 'rot', 'stench', 'boneArmor'];

/** Скільки ударів забирає атака: бос (і його частини) — усі одразу, решта — 1. */
export function armyHitCost(attacker) {
  return attacker?.isBoss ? A.hits : 1;
}

/** Чи час ворогу, якого б'є мрець, ударити у відповідь: не нешкідливий і минуло retaliateMs від торкання / свого удару. */
export function retaliates(enemy, nowMs, hurtAt) {
  return !enemy.harmless && nowMs >= hurtAt;
}
