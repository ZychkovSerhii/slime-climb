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

// ---------- Трофеї-5 ----------

const live = (t) => t.active && t.hp > 0;

/** «Пара з казана»: живі цілі (і бос) у radiusPx від гравця. */
export function steamVictims(player, targets, radius = BALANCE.kazanLoot.steam.radiusPx) {
  return ringVictims(player, targets.filter(live), radius);
}

/** «Жаринки»: чи бризкає магмою загиблий — лише звичайний ворог і не від самих жаринок (без ланцюга). */
export function emberShouldSplash(ev, busy = false) {
  return !busy && !ev.isBoss && ev.src !== 'ember'; // busy: бризки вже йдуть — вкладені смерті не бризкають
}

/** «Жаринки»: живі цілі (і бос) у radiusPx від місця смерті. */
export function emberVictims(origin, targets, radius = BALANCE.kazanLoot.ember.radiusPx, exclude = null) {
  return ringVictims(origin, targets.filter((t) => live(t) && t !== exclude), radius);
}

/** «Борщ з казана»: життя після лікування (не понад max) і скільки справді додано. */
export function borschtHeal(lives, maxLives, amount = BALANCE.kazanLoot.borscht.heal) {
  const next = Math.min(lives + amount, maxLives);
  return { lives: next, healed: Math.max(0, next - lives) };
}
