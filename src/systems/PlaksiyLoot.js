// Трофеї-5: унікальні картки Плаксія (до того бос був без трофеїв). Чиста логіка без Phaser.
// Числа — config/balanceLootPlaksiy.js, ефекти — game/loot/PlaksiyLootFx.js, тексти — systems/loot/plaksiy.js.
import { BALANCE } from '../config/balance.js';

export const PLAKSIY_LOOT_IDS = ['tearfall', 'crown', 'mercy', 'pity', 'hanky'];

const alive = (e) => Boolean(e) && e.active !== false && e.hp > 0;

/**
 * «Сльозопад»: кого б'ють сльози. Бос (isBoss) — першою ціллю, решта — випадково (rng), без повторів,
 * поки не вичерпались; цілей менше за count — далі по колу. Мертвих пропускає. Чиста функція.
 */
export function tearTargets(enemies, count, rng) {
  const pool = enemies.filter(alive);
  const boss = pool.find((e) => e.isBoss);
  const rest = pool.filter((e) => e !== boss);
  const order = boss ? [boss] : [];
  while (rest.length) order.push(rest.splice(Math.min(Math.floor(rng() * rest.length), rest.length - 1), 1)[0]);
  if (!order.length) return [];
  return Array.from({ length: count }, (_, i) => order[i % order.length]);
}

/** «Корона Плаксія»: кути (рад.) count куль рівномірно по колу, перша — під кутом offset. */
export function crownAngles(count, offset = 0) {
  return Array.from({ length: count }, (_, i) => offset + (i * 2 * Math.PI) / count);
}

/** «Милосердя»: чи добити ворога, якщо після влучання у нього лишиться hpAfter HP. K — BALANCE.plaksiyLoot.mercy; без maxHp (деякі частини боса) — ні. */
export function mercyFinishes(enemy, K, hpAfter = enemy?.hp) {
  if (!enemy || enemy.active === false || enemy.invulnerable || !(enemy.hp > 0) || !(enemy.maxHp > 0) || !(hpAfter > 0)) return false;
  return hpAfter / enemy.maxHp < (enemy.isBoss ? K.bossHpFrac : K.hpFrac);
}

/**
 * Множник шкоди з «Милосердям». damage — уже обрізана «підлогою» фази боса (бос обрізає ДО super.takeHit), baseMul — інші
 * множники цієї картки (хусточка). Якщо після удару лишилось би менше порога — повертає множник, з яким удар гарантовано
 * вбиває (у тому самому takeHit, без повторного входу); інакше baseMul. Бос на «підлозі» фази має ≥ 30% HP, тож поріг 4% фазу не проскакує.
 * Інші множники (гниль) лише збільшують шкоду, тож добивання лишається добиванням.
 */
export function mercyMul(enemy, damage, baseMul, K) {
  if (!(damage > 0) || !mercyFinishes(enemy, K, enemy.hp - damage * baseMul)) return baseMul;
  return Math.max(baseMul, (enemy.hp + 1e-6) / damage); // 1e-6: щоб похибка float не лишила ворога з hp ~ 1e-15
}

/** «Хусточка»: множник шкоди за життями — 1, damageMul на передостанньому, lastMul на останньому (кожух — ще одне життя). */
export function hankyMul(lives, armorOn, K = BALANCE.plaksiyLoot.hanky) {
  if (!hankyActive(lives, armorOn, K.lastLives)) return 1;
  return lives + (armorOn ? 1 : 0) === 1 ? K.lastMul : K.damageMul;
}

/** «Хусточка»: діє на останніх lastLives життях (патч 2026-12-21: 2, було 1); чорний кожух — це ще одне життя. */
export function hankyActive(lives, armorOn, lastLives = BALANCE.plaksiyLoot.hanky.lastLives) {
  return lives >= 1 && lives + (armorOn ? 1 : 0) <= lastLives;
}
