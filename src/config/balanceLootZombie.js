// Трофеї-5: нові картки Мерця-Велетня (до army у balanceGrass.js). Частина BALANCE.zombieLoot — читай через BALANCE.
// Усі числа — [Claude].
export const ZOMBIE_LOOT_NEW = {
  // «Друге серце»: раз за забіг смертельний удар лишає 1 життя і invulnMs невразливості (не менше BALANCE.invulnerableMs)
  secondHeart: { invulnMs: 5000 }, // рецензія: удар і так дає BALANCE.invulnerableMs (5 с), тож 3 с не діяли б — текст показує 5
  // «Гниль»: твоє влучання — ворог durationMs отримує всю шкоду × mul (бос × bossMul); не складається
  rot: { durationMs: 3000, mul: 1.12, bossMul: 1.06 },
  // «Сморід»: аура radiusPx довкола тебе, раз на tickMs damage кожному (бос × bossMul)
  stench: { radiusPx: 95, tickMs: 500, damage: 1.5, bossMul: 0.5 },
  // «Кістяний панцир»: +maxLives до максимуму життів понад стелю карток «Додаткове життя» і одразу +heal
  boneArmor: { maxLives: 1, heal: 1 },
};
