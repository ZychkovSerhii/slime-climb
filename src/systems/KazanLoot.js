// Чиста логіка унікальних карток Казана (етап 11, §11.4). Без Phaser. Картки — 'loot:<id>' у progression.relics.
import { BALANCE } from '../config/balance.js';

const L = BALANCE.kazanLoot;

// Трофеї-5: нові — config/balanceLootKazan.js, game/loot/KazanLootFx.js, systems/loot/kazan.js
export const KAZAN_LOOT_IDS = ['ladle', 'iamkazan', 'steam', 'ember', 'borscht'];

/** «Я КАЗАН»: кільце лави замість втрати життя — раз за рівень. state { usedAtLevel } або null. */
export function canBoil(state, level) {
  return !state || state.usedAtLevel !== level;
}

export function useBoil(state, level) {
  return { usedAtLevel: level };
}

/** Шкода краплі «Черпачка»: стала (фідбек-14: без росту від «Урону», рішення користувача). */
export function ladleDamage() {
  return L.ladle.damage;
}

/** Кого б'є кільце лави «Я КАЗАН»: цілі в радіусі radiusPx від гравця. */
export function ringVictims(player, targets, radius = L.iam.radiusPx) {
  return targets.filter((t) => Math.hypot(t.x - player.x, t.y - player.y) <= radius);
}
