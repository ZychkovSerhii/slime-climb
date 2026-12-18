// Трофеї-5: унікальні картки Плаксія (до того бос був без трофеїв). BALANCE.plaksiyLoot — читай через BALANCE.
// Вибір 2 з ще не взятих, як у решти босів. Усі числа — [Claude].
export const PLAKSIY_LOOT = {
  offer: 2,
  // «Сльозопад»: раз на everyMs count сліз падають згори на видимих ворогів (бос — першим), damage кожна
  tearfall: { everyMs: 6000, count: 5, damage: 5, speed: 900 },
  // «Корона Плаксія»: раз на everyMs кільце з count вогняних куль від тебе, damage кожна
  crown: { everyMs: 9000, count: 8, damage: 5, speed: 650 },
  // «Милосердя»: твоє влучання лишило звичайному ворогу < hpFrac HP — добиває; босу — < bossHpFrac
  mercy: { hpFrac: 0.15, bossHpFrac: 0.04 },
  // «Плаксива вдячність»: увесь досвід × xpMul
  pity: { xpMul: 1.15 },
  // «Хусточка»: на останньому житті вся твоя шкода × damageMul
  hanky: { damageMul: 1.25 },
};
