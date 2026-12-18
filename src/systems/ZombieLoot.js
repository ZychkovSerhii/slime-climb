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

// ---------- Трофеї-5: нові картки ----------
const NK = () => BALANCE.zombieLoot;

/** «Друге серце»: чи можна ожити — картка взята і ще не використана в цьому забігу. */
export function canRevive(hasCard, used) {
  return hasCard && !used;
}

/** «Друге серце»: стан здоров'я після оживання — 1 життя й невразливість від nowMs (не коротша за наявну). */
export function reviveHealth(h, nowMs) {
  return { ...h, lives: 1, invulnerableUntil: Math.max(h.invulnerableUntil ?? 0, nowMs + NK().secondHeart.invulnMs) };
}

/** «Гниль»: до якого часу ворог гниє після влучання в nowMs. */
export function rotUntilFor(nowMs) {
  return nowMs + NK().rot.durationMs;
}

/** «Гниль»: множник шкоди по ворогу, що гниє до rotUntil (не складається; бос — менший). */
export function rotMul(rotUntil, nowMs, isBoss) {
  if (!(rotUntil > nowMs)) return 1;
  return isBoss ? NK().rot.bossMul : NK().rot.mul;
}

/** «Сморід»: живі вороги в радіусі radius від (x, y). */
export function stenchTargets(enemies, x, y, radius) {
  return enemies.filter((t) => t.active && t.hp > 0 && Math.hypot(t.x - x, t.y - y) <= radius);
}

/** «Сморід»: шкода за тік (бос — × bossMul). */
export function stenchDamage(isBoss) {
  const cfg = NK().stench;
  return isBoss ? cfg.damage * cfg.bossMul : cfg.damage;
}

/** «Кістяний панцир»: бонус до максимуму життів понад стелю «Додаткового життя». */
export function boneArmorBonus(relics) {
  return relics.includes('boneArmor') ? NK().boneArmor.maxLives : 0;
}
