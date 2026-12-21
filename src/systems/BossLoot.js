// Трофеї-5: реєстр унікальних карток босів — по 5 на кожного боса з трофеями (сторож tests/bossLoot5.test.js).
// Міні-боси (ведмеді) трофеїв не мають. Чиста логіка без Phaser.
import { BALANCE } from '../config/balance.js';
import { LOOT_IDS } from './Skills.js';
import { SHKODKO_LOOT_IDS } from './ShkodkoLoot.js';
import { KOLYA_LOOT_IDS } from './KolyaLoot.js';
import { KAZAN_LOOT_IDS } from './KazanLoot.js';
import { ZOMBIE_LOOT_IDS } from './ZombieLoot.js';
import { PLAKSIY_LOOT_IDS } from './PlaksiyLoot.js';

export const BOSS_LOOT_IDS = {
  spider: LOOT_IDS,
  shkodko: SHKODKO_LOOT_IDS,
  kolya: KOLYA_LOOT_IDS,
  kazan: KAZAN_LOOT_IDS,
  zombie: ZOMBIE_LOOT_IDS,
  plaksiy: PLAKSIY_LOOT_IDS,
};

/** Скільки карток боса пропонують за раз (BALANCE.<boss>Loot.offer). */
export function lootOffer(boss) {
  const cfg = { spider: 'bossLoot', shkodko: 'shkodkoLoot', kolya: 'kolyaLoot', kazan: 'kazanLoot', zombie: 'zombieLoot', plaksiy: 'plaksiyLoot' }[boss];
  return BALANCE[cfg].offer;
}

/** Ім'я боса для довідника (у павучихи — BALANCE.boss). */
export function lootBossName(boss) {
  return (boss === 'spider' ? BALANCE.boss : BALANCE[boss]).name;
}
