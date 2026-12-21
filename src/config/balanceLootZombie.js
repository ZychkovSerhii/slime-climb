// Трофеї-5: нові картки Мерця-Велетня (до army у balanceGrass.js). Частина BALANCE.zombieLoot — читай через BALANCE.
// Усі числа — [Claude].
export const ZOMBIE_LOOT_NEW = {
  // «Останній шанс» (id secondHeart): раз за біом смертельний удар лишає 1 життя і invulnMs невразливості (не менше BALANCE.invulnerableMs)
  secondHeart: { invulnMs: 8000 }, // патч 2026-12-21: «Останній шанс» — раз за біом, щит 8 с (було «Друге серце», раз за забіг, 5 с)
  // «Гниль»: твоє влучання — ворог durationMs отримує всю шкоду × mul (бос × bossMul); не складається
  rot: { durationMs: 3000, mul: 1.12, bossMul: 1.06 },
  // «Сморід»: аура radiusPx довкола тебе, раз на tickMs damage кожному (бос × bossMul)
  stench: { radiusPx: 95, tickMs: 1000, damage: 8, bossMul: 0.5 }, // патч 2026-12-21: 8 шкоди/с (було 1,5 раз на 0,5 с = 3/с)
  // «Кістяний панцир»: +maxLives до максимуму життів понад стелю карток «Додаткове життя» і одразу +heal
  boneArmor: { maxLives: 1, heal: 1 },
};
