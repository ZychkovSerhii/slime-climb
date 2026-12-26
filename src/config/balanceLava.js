// Баланс біому 4 «Лавові надра» і боса «Пан Казан» з його трофеями (етап 11, §11.2–11.4). Міні-бос лави — balanceLavaBear.js.
// Частина BALANCE: balance.js підключає це як BALANCE.lava, BALANCE.kazan і BALANCE.kazanLoot. Читай завжди через BALANCE.

// ---- Біом 4 «Лавові надра» (етап 11, §11.2). Спавн ×0,9 від бамбука; подарунків і Санти немає.
// Фідбек-14 етап 4: «лава легка» — вороги на 15% частіше (×0,85 інтервалу) [Claude].
export const LAVA_DENSER = 0.85;
const denser = (ms) => Math.round(ms * LAVA_DENSER);
export const LAVA = {
  from: { spark: 3, bat: 8, salamander: 10, snowball: 20 },
  spawnBaseMs: { spark: denser(Math.round(Math.round(9700 * 0.9) * 0.9)), bat: denser(Math.round(Math.round(8750 * 0.9) * 0.9)),
    salamander: denser(Math.round(Math.round(13750 * 0.9) * 0.9)), snowball: denser(Math.round(16000 * 0.81)) }, // фідбек-11: як зимова ×0,81 — [Claude]
  // фідбек-11: лавова куля — снігова куля з лавовим скіном (спрайт lavaBall), HP 45 (× біом); не разом із краплею й саламандрою
  ball: { name: 'Лавова куля', sprite: 'lavaBall', hp: 45 },
  // фідбек-9: «надрова» миша (спрайт batLava), швидкість +75 (було 359 × 1,15 ≈ 413 → 488), HP 20 (було 2)
  bat: { name: 'Надрова летюча миша', sprite: 'batLava', hp: 20, speed: 488 },
  // лавова крапля (перешкода): набухає swellMs на верхньому краю стіни, потім стікає вниз зі швидкістю speed; займає стіну
  drop: { everyMs: 5500, /* фідбек-14 етап 4: було 7000 [Claude] */ jitter: 0.3, swellMs: 800, speed: 330, firstMs: 6000 },
  // іскри на фоні (як сніг): лише фон, вимикаються в меню
  embers: { count: 22, speedMin: 18, speedMax: 45, alpha: 0.5 },
  transitionMs: 1500,
};

// ---- Бос 4 «Пан Казан» (етап 11, §11.3). Частки HP — від maxHp (з множником кола). Числа фаз — припущення, крутимо за плейтестом.
export const KAZAN = {
  name: 'Пан Казан',
  scale: 1.6,
  afterSec: 180, // через стільки секунд після початку лави (= смерті Колі)
  hp: 800, // фідбек-11: було 1000; фідбек-9: було 300 (фідбек-8: 230)
  xp: 120,
  points: 2500,
  y: 430, // висить у верхній половині: вище — дробовик і кулі здебільшого мазали (бот: 12% влучань на y=290)
  swayPx: 70,
  swayMs: 3200,
  phases: { boil: 0.7, rage: 0.35 },
  pour: { warnMs: 800, pourMs: 1500, puddleMs: 2000, widthPx: 66 /* фідбек-17: було 44 (+50%) */ }, // калюжа — лише з кола enhancedFromLoop (+1 атака)
  p1: { pourEveryMs: 4500, spitEveryMs: 1800, fan: 1 },
  boil: { bubbles: 4, idleMs: 6000 },
  p2: { pourEveryMs: 4000, spitEveryMs: 1500, fan: 3, lidEveryMs: 5000 }, // між виливаннями ~1,7 с на магму й кришку
  lid: { warnMs: 700, flightMs: 1600, returnDyPx: 240 }, // туди й назад за flightMs; назад — на returnDyPx вище
  rage: { shakeMs: 1000, pourMs: 1500, gapMs: 900, spitEveryMs: 1500, fan: 5 },
  magma: { speed: 300, spreadDeg: 14 },
  // магма й кришка — лише між виливаннями: жодна стіна не жевріє й не в лаві dodgeWindowMs (бот: інакше удар без виходу)
  dodgeWindowMs: 1600,
  debugAtSec: 6, // ?kazan=1
};

// Унікальні картки Казана (етап 11, §11.4). Вибір 1 з 2. Числа — припущення.
export const KAZAN_LOOT = {
  offer: 2,
  // «Черпачок»: кружляє довкола, раз на everyMs хлюпає в найближчого ворога на damage + бонус «Урону»
  ladle: { everyMs: 2000, damage: 11, /* фідбек-14: було 1,5 с і 2 + «Урон»; росту від «Урону» немає */ speed: 600, orbitPx: 46, orbitMs: 1800 },
  // «Я КАЗАН»: раз за рівень замість втрати життя — invulnMs невразливості і кільце лави radiusPx на damage
  iam: { invulnMs: 6000, /* патч 2026-12-26: було 2000 */ radiusPx: 120, damage: 10 },
};
