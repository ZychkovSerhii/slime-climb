// Трофеї-5: нові картки Колі (до larva й iamkolya у balance.js). Частина BALANCE.kolyaLoot — читай через BALANCE.
// Усі числа — [Claude].
export const KOLYA_LOOT_NEW = {
  // «Мушля Колі»: заряджається rechargeMs, поглинає один ворожий снаряд (кулю, стрілу, плювок — не дотик, не шипи, не лаву)
  // shellInvulnMs: невразливість після поглинання, щоб інший снаряд того ж залпу не зняв життя одразу
  shell: { rechargeMs: 20000, shellInvulnMs: 300 },
  // «Бамбуковий спис»: раз на everyMs летить угору від тебе, пробиває всіх у смузі widthPx на damage
  spear: { everyMs: 6000, damage: 10, speed: 1400, widthPx: 40 },
  // «Виводок»: звичайний ворог (не бос) гине — з імовірністю chance вилуплюється личинка, летить у найближчого
  // ворога й кусає раз на damage; живих не більше maxAlive
  hatch: { chance: 0.25, damage: 5, speed: 600, maxAlive: 3 },
};
