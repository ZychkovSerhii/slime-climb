// Трофеї-5: унікальні картки Плаксія (до того бос був без трофеїв). Чиста логіка без Phaser.
// Числа — config/balanceLootPlaksiy.js, ефекти — game/loot/PlaksiyLootFx.js, тексти — systems/loot/plaksiy.js.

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

/** «Милосердя»: чи добити ворога після влучання. K — BALANCE.plaksiyLoot.mercy; без maxHp (деякі частини боса) — ні. */
export function mercyFinishes(enemy, K) {
  if (!enemy || enemy.active === false || enemy.invulnerable || !(enemy.hp > 0) || !(enemy.maxHp > 0)) return false;
  return enemy.hp / enemy.maxHp < (enemy.isBoss ? K.bossHpFrac : K.hpFrac);
}

/** «Хусточка»: діє на останньому житті; чорний кожух — це ще одне життя, тоді вона спить. */
export function hankyActive(lives, armorOn) {
  return lives === 1 && !armorOn;
}
