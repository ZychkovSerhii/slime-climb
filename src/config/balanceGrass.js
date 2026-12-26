// Баланс біому 5 «Трав'яні пагорби» і боса «Мрець-Велетень» (дизайн — docs/superpowers/specs/2026-11-21-grass-biome-design.md).
// Частина BALANCE: balance.js підключає це як BALANCE.enemies.<моб>, BALANCE.grass і BALANCE.zombie. Читай завжди через BALANCE.
// Числа з ТЗ позначені «ТЗ», решта — [Claude] (рішення без відповіді користувача, легко міняються тут).

export const GRASS_ENEMIES = {
  // ---- Трав'яні пагорби (біом 5, docs/superpowers/specs/2026-11-21-grass-biome-design.md). HP і швидкості — ТЗ, решта — [Claude].
  // Волохань: згори вниз по стіні без гравця; на lungeYFrac висоти екрана блимає windupMs і стрибає в точку гравця.
  // Промахнувся й вилетів живим — returns разів з'являється згори на іншій стіні й стрибає знову.
  hairySpider: { hp: 30, xp: 4, points: 40, speed: 359, lungeSpeed: 560, lungeYFrac: 0.55, windupMs: 400, returns: 1, scale: 1.3 },
  // Лучник у каптурі: ходить по стіні без гравця у верхній половині (minYFrac…maxYFrac), стріла раз на fireMs, перед нею
  // блимає windupMs; стріляє, лише коли вище за гравця на minAbovePx (як квітка — від стріли рятує стрибок). За lifeMs іде вгору.
  archer: { scale: 1.2, /* патч 2026-12-26b: +20% (у списку було і 15%, і 20% — взято пізніший рядок) */ hp: 25, xp: 4, points: 40, speed: 240, fireMs: 3000, /* фідбек-14: було 2000 */ firstShotMs: 700, windupMs: 300, arrowSpeed: 330,
    minYFrac: 0.1, maxYFrac: 0.42, minAbovePx: 200, lifeMs: 11000 },
  // Лучник верхи на Волохані: hp разом; після spiderHp шкоди павук гине, лучник лишається з рештою HP (рішення користувача)
  rider: { hp: 60, spiderHp: 30, xp: 8, points: 80 },
  // Пшикач (вибуховик): згори по стіні гравця до нього; за fusePx «пш-ш» fuseMs (повзе далі на creepSpeed) і вибух.
  // Ближче contactPx (тіла майже торкаються) — мінус contactDamage життів, у radiusPx — мінус 1. Убитий до вибуху — без вибуху.
  puffball: { hp: 60, // фідбек-17: було 40 (фідбек-10: 20)
    xp: 3, points: 30, speed: 550, /* фідбек-14: було 420 */ fusePx: 150, fuseMs: 900, creepSpeed: 110, radiusPx: 110, contactPx: 56, contactDamage: 3 },
  // Нориця (контент-18, низька загроза) [Claude]: кріт норить на стіні гравця, ВИЩЕ за нього на aboveMinPx…aboveMaxPx.
  // warnMs — тремтить земля (купка землі, не шкодить), upMs — виринає й кусає дотиком (лише на цій стадії), далі ховається. Один на екрані.
  norytsia: { scale: 1.2, /* патч 2026-12-26b: +20% */ hp: 22, xp: 4, points: 40, warnMs: 600, upMs: 1200, aboveMinPx: 120, aboveMaxPx: 640, aboveJitter: 0.3, maxAlive: 1, biteReachPx: 70 }, // [Claude] контент-18: нора їде зі світом, above ≈ scroll×(warn+up/2) ±15%
  // Малий мрець (Мрець-Велетень на 65%): згори на гравця; ближче homingStopPx перестає доворачувати
  zombieMini: { hp: 45, // фідбек-10: було 20
    xp: 2, points: 20, speed: 200, homingStopPx: 170 },
};

// ---- Біом 5 «Трав'яні пагорби» (після Казана). Спавн ×0,9 від лави [Claude]; Пшикач і вершник — не більше одного на екрані.
// day/night [Claude]: сонце йде зліва направо dayMs, далі місяць і ніч до кінця біому (без світанку); ніч — темний шар alpha
// над фоном і стінами, але ПІД ворогами, кулями й кущами (загрози видно). fadeMs — перехід у ніч.
export const GRASS = {
  from: { hairySpider: 3, archer: 8, puffball: 12, rider: 30, norytsia: 20 }, // [Claude] контент-18: нориця з 20-ї с; вершник — з 30-ї с (ТЗ)
  spawnBaseMs: { hairySpider: 7070, archer: 10020, puffball: 11000, rider: 14000, norytsia: 13000 }, // [Claude] контент-18
  night: { dayMs: 90000, fadeMs: 5000, alpha: 0.35, color: 0x0a1030 },
  transitionMs: 1500,
};

// ---- Бос 5 «Мрець-Велетень» (біом 5; ТЗ — HP, швидкості, фази; решта — [Claude]). Частки HP — від maxHp.
export const ZOMBIE = {
  name: 'Мрець-Велетень',
  scale: 3, // спрайт 96×128 → 288×384 (≈3 павучихи завширшки, 4 заввишки)
  bodyW: 160, bodyH: 190, // хітбокс — лише тулуб угорі: інакше він перекрив би прохід
  afterSec: 180, // через стільки секунд після початку трави (= смерті Казана)
  hp: 1200, // ТЗ 700; фідбек-11: 1500; фідбек-11: 1200
  xp: 140,
  points: 3000,
  speed: 120, // ТЗ: повільно; гойдається вбік на speed px/с у межах ±swayPx
  swayPx: 80,
  hoverAbovePx: 230, // низ тулуба на стільки вище за гравця (найвища дуга стрибка — 176 px)
  phases: { summon: 0.65, hen: 0.4 },
  strike: { everyMs: 2800, warnMs: 700, hitMs: 260, wPx: 240, hPx: 400 }, // смуга на стіні гравця: ×3 ширша й ×4 довша за удар павучихи
  summon: { count: 10, perWave: 2, gapMs: 600 },
  flesh: { chance: 0.4, tempChance: 0.9, tempMs: 15000 }, // гнила плоть з малого мерця (ТЗ)
  hen: { hp: 230, speed: 700, dodgePx: 90, dodgeNearPx: 120, dodgeCdMs: 1200, swayPx: 150 },
  after: { speedMul: 2, strikeMul: 1.65 }, // курка загинула (лють): 240 і удари в 1,65 раза частіше (патч 2026-12-26b: +10%; ТЗ — 1,5)
  debugAtSec: 6, // ?zombie=1
};

// Фідбек-13: унікальна картка Мерця-Велетня «Армія мерців» (одна; невзята лишається на наступне коло).
// Кнопка «МЕРЦІ»: раз на forms.cdMs (60 с) — count малих мерців, що йдуть на ворогів і б'ють damage раз на hitMs.
// Гинуть від hits ударів будь-чого (дотик ворога раз на retaliateMs, ворожа куля); боси — з одного удару.
// Загиблий мрець лишає гнилу плоть (як малі мерці боса). Решта — [Claude].
export const ZOMBIE_LOOT = {
  offer: 2, // трофеї-5: 5 карток, вибір 2 (було 1 з 1)
  army: { count: 5, hits: 2, damage: 10, hitMs: 700, retaliateMs: 1000, speed: 300, hitPx: 22, scale: 0.3, lifeMs: 60000 },
};
