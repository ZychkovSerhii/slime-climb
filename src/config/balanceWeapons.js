// Зброя й її прокачка. Винесено з balance.js (контент-18): своя тема й стеля довжини.
// Зброя з прогресом (етап 4a). Кроки 2/3/2 (специфікація: 3/5/3) — інакше до боса вкачувалась хіба одна зброя.
// Повністю вкачана зброя стає основною й замінює попередню.
// damageMul множить поточну шкоду пострілу (база + бонус карток «Урон»).
export const WEAPONS = {
  // ближній бій: розмах по колу радіусом radiusFrac ширини екрана; б'є лише коли хтось у радіусі
  // intervalMul — [рішення] у специфікації частоти немає: розмах у 1,5 раза рідше за постріл
  // triggerFrac — [рішення] розмах, коли ціль ближче за цю частку радіуса: б'є по всьому радіусу,
  // тож зграя рою потрапляє під удар майже вся, а не лише передній павучок
  // етап 10: сокира відкривається за 1 прокачку (було 2)
  axe: { name: 'Сокира Рагнара', steps: 1, damageMul: 4, radiusFrac: 1 / 3, triggerFrac: 0.55, intervalMul: 1.5, swingMs: 240 },
  // черга з burst пострілів через burstGapMs, потім перезарядка ×reloadMul; стрибки швидші
  chakra: { name: 'Ворота чакри', steps: 3, // фідбек-8: було 3; фідбек-17: було 2 — знову 3
    burst: 5 /* фідбек-12: було 8; +1 за кожні burstEvery прокачок до burstMax */, burstGapMs: 70, reloadMul: 2, jumpSpeedMul: 1.3 }, // фідбек-10: стрибки +30% (було +50%)
  // 3 кулі: у ціль і дві під ±spreadDeg від неї
  // фідбек-6: «занадто імбовий» — кожна куля ×1 (було ×1,25)
  shotgun: { name: 'Дробовик Хулігана', steps: 2, damageMul: 1, spreadDeg: 25 },
  // Етап 14 (рішення користувача: три окремі зброї, поведінка міняється з рівнем). Числа — припущення.
  // Оцінка шкоди/с на базовій шкоді d: дробовик по босу ~3d (усі 3 кулі), вогонь ~3d по босу (горіння),
  // блискавка ~1,8d по натовпу з 3 і ~0,75d по одному (після правки 2026-11-18 по одному ~0,83d),
  // бумеранг ~1,1d на кожного ворога на лінії (після правки: ~1,4d по першому, ~1d по решті).
  // Блискавка — проти натовпу: миттєвий розряд у ціль і перескоки на targets ворогів до chainPx, кожен ×falloff.
  // Правка 2026-11-18 (користувач): основна ціль ×1, як у дробовика; перескоки слабші (falloff 0,7 — по натовпу з 3
  // сумарно ~2,19 удару, як було з ×0,9 і 0,8).
  // фідбек-10: rangePx — перша ціль не далі від слизака (було «будь-хто на екрані», бив ще невидимих угорі)
  lightning: { name: 'Жезл блискавки', steps: 2, damageMul: 1, intervalMul: 1.1, /* фідбек-14: було 1,2 */ targets: 3, chainPx: 240, falloff: 0.7, rangePx: 820 },
  // Вогонь — проти товстих і босів: слабкий прямий удар, ворог горить burnMs (шкода раз на 1 с = удар × burnMul).
  // Правка 2026-11-18: прямий удар ×1 (було ×0,6); burnMul 1,5 (було 2,5) — горіння за секунду те саме (0,6 × 2,5).
  fire: { name: 'Вогняний жезл', steps: 2, damageMul: 1, intervalMul: 1, /* фідбек-14: було 1,1 */ burnMul: 1.5, burnMs: 3000 },
  // Бумеранг — пробиває все на лінії: летить rangePx і назад до слизака, кожного ворога б'є раз туди й раз назад.
  // Правка 2026-11-18: перший ворог за прохід (туди / назад) ×1 (було всі ×0,8), решта на лінії — ×pierceMul.
  // фідбек-8: відкривається за 1 прокачку (було 2), дальність +5% (було 380)
  // фідбек-11: дальність +10% (було 399); фідбек-11: 600 — не діставав протилежної стіни (~550 px), рішення користувача
  boomerang: { name: 'Бумеранг', steps: 1, damageMul: 1, pierceMul: 0.7, intervalMul: 1.68, /* патч 2026-12-21: у 1,2 раза рідше (було 1,4) */ rangePx: 600, speed: 700, hitPx: 26,
    turnRadPerSec: 9 }, // фідбек-11: туди доворачує на ціль — раніше часто пролітав повз
  // контент-18: Кислотний плювач — площа: крапля шкодить і сусідам (splashPx, ×splashMul), з прокачкою лишає калюжу на стіні.
  // Ніша — натовп поруч; не сильніша за чакру (спец. шкода по одному гірша: intervalMul 1,3, бризки ×0,5). [Claude]
  acid: { name: 'Кислотний плювач', steps: 2, damageMul: 1, intervalMul: 1, /* патч 2026-12-21: «як у стандартної» (було 1,3) */ speed: 572, /* як projectileSpeed (було 620) */ splashPx: 70, splashMul: 0.5,
    markEvery: 3 }, // патч 2026-12-25: кожна markEvery-та атака мітить ворога, наступне влучання по ньому — крит (systems/Crit.js)
  // патч 2026-12-25: Сюрикен (id star) — темп стартового пострілу; влучив — летить у нового ворога до bouncePx з ×bounceMul шкоди.
  star: { name: 'Сюрикен', steps: 2, damageMul: 1, intervalMul: 1, bounces: 1, bounceMul: 0.5, bouncePx: 340 }, // [Claude] steps, bouncePx
};

// Прокачка основної зброї (фідбек-2). Коли зброя стала основною, інші зброї більше не пропонуються,
// 3-тя картка вікна рівня — прокачка основної, до max разів. Кожна прокачка: +damageAdd шкоди за удар/кулю.
// [рішення] max 5 для всіх (у фідбеку рубіж 5 названо лише для сокири); швидкість — множник інтервалу атаки.
// Етап 10 (§10.6, рішення користувача): прокачка без межі для всієї зброї; стелі — радіус сокири radiusMaxFrac ширини
// екрана й інтервал атаки minFireIntervalMs, далі росте лише шкода. tiers — з яких прокачок новий вигляд сокири.
// Патч 2026-12-26b: critAt — з цієї прокачки зброя сама критує: шанс critChance на +critBonus шкоди (як у скіла «Критичний удар»).
export const WEAPON_UPGRADES = {
  max: Infinity,
  damageAdd: 0.35,
  // сокира: радіус ×radiusStep і інтервал ×intervalStep за прокачку; на miniAxeAt — міні-сокира-помічниця,
  // слабша за шляпу (1 шкоди раз на restMs)
  axe: { damageAdd: 0.6, // фідбек-10: було 0,5 (фідбек-8), ще раніше спільні 0,35
    radiusStep: 1.05, radiusMaxFrac: 0.5, tiers: [0, 3, 6, 9, 12], intervalStep: 0.92, miniAxeAt: 5, miniAxe: { damage: 4, perLevel: 0.35, restMs: 1600, speed: 800 } /* фідбек-13: було 1, +0,35 за прокачку після miniAxeAt */,
    // фідбек-10 (вибір користувача): з waveAt кожен waveEvery-й розмах пускає хвилю в найближчого ворога поза радіусом
    // (шкода ×waveMul розмаху, летить waveSpeed, пробиває всіх на лінії); з bloodAt кожні bloodKills вбивств сокирою — +1 життя,
    // не частіше bloodCdMs (з повними життями лічильник чекає)
    // патч 2026-12-26b: хвиля з 8-ї, кожен 4-й розмах (було 9-ї, 3-й); кровожерність з 10-ї раз на 35 с (було 12-ї, 60 с);
    // друга міні-сокира з 12-ї (було 15-ї); з 14-ї — крит
    waveAt: 8, waveEvery: 4, waveMul: 0.5, waveSpeed: 900, bloodAt: 10, bloodKills: 10, bloodCdMs: 35000,
    // контент-18: з heavyAt кожен heavyEvery-й розмах важкий (×heavyMul); з twinMiniAt — друга міні-сокира
    heavyAt: 3, heavyEvery: 4, heavyMul: 1.5, twinMiniAt: 12, critAt: 14, critChance: 0.07, critBonus: 1.5 }, // [Claude] контент-18
  // дробовик: +5% швидкості атаки; на extraAt — ще 2 кулі під ±extraDeg («нижче» від бічних).
  // фідбек-6 (нерф): своя damageAdd на кулю (куль 3–5, тож спільні +0,35 давали до +1,75 за прокачку),
  // швидкість +5% (було +8%), додаткові кулі з 6-ї прокачки (було з 3-ї)
  // етап 14: з ricochetAt дробинки раз відскакують від стіни, рикошет — ×ricochetMul шкоди (менше за пряме влучання)
  shotgun: { speedStep: 1.05, extraAt: 5, extraDeg: 50, damageAdd: 0.35, // патч 2026-12-26: +0,35 (було 0,3), кулі з 5-ї (було 6), рикошет з 8-ї (було 10)
    ricochetAt: 8, ricochetMul: 0.5,
    // контент-18: упритул (ближче closePx) ×closeMul; з igniteAt кожна igniteEvery-та дробина підпалює (горіння ×igniteMul);
    // з doubleAt кожен doubleEvery-й постріл — дуплет (повтор через doubleGapMs)
    closeAt: 3, closePx: 160, closeMul: 1.3, igniteAt: 11, igniteEvery: 3, igniteMul: 0.5, doubleAt: 14, doubleEvery: 5, doubleGapMs: 120, critAt: 14, critChance: 0.07, critBonus: 1.4 }, // [Claude] контент-18
  // етап 14 (припущення): блискавка +1 перескок на moreAt; з stunAt вражені застигають на stunMs (боси — ні);
  // з blastAt у кінці ланцюга вибух радіусом blastPx на ×blastMul шкоди
  // фідбек-10: «вражені застигають» з 5-ї прокачки прибрано (вороги не долітали — імба); замість — «Перевантаження»
  // (вибір користувача): з overloadAt кожен overloadEvery-й розряд б'є ×overloadMul по всьому ланцюгу (≈+20% шкоди/с)
  lightning: { speedStep: 1.04, damageAdd: 0.25, moreAt: [3, 6], overloadAt: 5, overloadEvery: 5, overloadMul: 2, blastAt: 9, blastPx: 110, blastMul: 0.6,
      // контент-18: «Громовідвід» — коли ланцюг із однієї цілі, другий удар у ту саму ціль ×rodMul
      rodAt: 12, rodMul: 0.8, // [Claude] контент-18
      // патч 2026-12-26b [Claude]: «Кульова блискавка» — кожен ballEvery-й розряд лишає кулю на ballMs, вона раз на ballTickMs
      // б'є найближчого до ballPx на ×ballMul шкоди розряду. 4 удари × 0,35 на 6 розрядів ≈ +10–13% шкоди/с, як крит інших зброй
      ballAt: 14, ballEvery: 6, ballMs: 1800, ballTickMs: 450, ballMul: 0.35, ballPx: 260 },
  // вогонь: горіння сильніше на burnStep і довше на burnMsStep за прокачку; з spreadAt раз на тик вогонь
  // перекидається на найближчого ворога до spreadPx; з explodeAt ворог, що згорів, вибухає (explodePx, ×explodeMul тику)
  // правка 2026-11-18: перекинутий вогонь горить слабше — ×spreadMul від джерела (і далі по ланцюгу)
  fire: { speedStep: 1.05, /* патч 2026-12-25: +5% (було +4%) */ damageAdd: 0.35, burnStep: 0.1, /* патч 2026-12-26: було 0,3 і 0,08 */ burnMsStep: 250, spreadAt: 4, spreadPx: 130, spreadMul: 0.6, explodeAt: 8, explodePx: 110, explodeMul: 2,
    // контент-18: з stackAt горіння стакується до stackMax; з ballAt кожен ballEvery-й постріл — куля, що вибухає при влучанні
    // (радіус ballPx, ×ballMul удару); з bossBurnAt горіння на босі ×bossBurnMul
    stackAt: 6, stackMax: 2, ballAt: 11, ballEvery: 4, ballPx: 90, ballMul: 1, bossBurnAt: 14, bossBurnMul: 1.5, critAt: 14, critChance: 0.07, critBonus: 1.5 }, // [Claude] контент-18
  // бумеранг: далі на rangeStep за прокачку (до rangeMaxPx); з twinAt — два під ±twinDeg; з shieldAt, повернувшись,
  // крутиться над слизаком shieldMs радіусом shieldPx і б'є кожного не частіше shieldCdMs
  boomerang: { speedStep: 1.04, damageAdd: 0.3, // фідбек-10: було 0,25
    rangeStep: 1.04, rangeMaxPx: 700 /* фідбек-11: було 560 */, twinAt: 4, twinDeg: 14, shieldAt: 8, shieldMs: 1500, shieldPx: 64, shieldCdMs: 400,
    // контент-18: зворотний шлях б'є ×backMul з backAt; з tripleAt — третій (0° і ±twinDeg); з longShieldAt щит триває ×longShieldMul
    backAt: 6, backMul: 1.3, tripleAt: 11, tripleDeg: 14, longShieldAt: 14, longShieldMul: 2 }, // [Claude] контент-18
  // кислота: бризки ростуть на splashStep за прокачку (до splashMaxPx); з puddleAt крапля лишає калюжу
  // (puddleMs, раз на puddleTickMs шкода ×puddleDpsMul за секунду, боси ×puddleBossMul, радіус puddlePx); з twinAt — дві краплі
  // під ±twinDeg; з stickyAt у калюжі ворог повільніший (stickySlow, бос — stickyBossSlow); з bigAt кожна bigEvery-а — велика (×bigMul)
  acid: { damageAdd: 0.3, speedStep: 1.04, splashStep: 1.04, splashMaxPx: 120,
    // патч 2026-12-21: з poisonAt крапля труїть (замість «бризки ширші»): −poison.slow швидкості і poison.dps шкоди/с на poison.durationMs;
    // кожна прокачка після poisonAt — ще −slowStep і +dpsStep (сповільнення не більше slowMax) [Claude: slowMax]
    poisonAt: 2, poison: { slow: 0.15, slowStep: 0.01, slowMax: 0.4, dps: 1, dpsStep: 0.25, durationMs: 2000 },
    puddleAt: 5, puddleMs: 2000, puddleDpsMul: 0.6,
    puddleBossMul: 0.5, puddlePx: 60, puddleTickMs: 500, twinAt: 8, twinDeg: 12, stickyAt: 11, stickySlow: 0.8, stickyBossSlow: 0.95, bigAt: 14, bigEvery: 4, bigMul: 2 }, // [Claude] контент-18
  // сюрикен (числа Сергія): з bouncesAt — до bounces відскоків; з bigAt кожна bigEvery-та атака — великий (×bigMul, крізь ворогів);
  // з fireAt — вогняні (burnDps шкоди/с на burnMs); з masterAt — великий кожна masterBigEvery-та атака й до masterBounces відскоків
  star: { damageAdd: 0.35, /* патч 2026-12-26: було 0,3 */ speedStep: 1.06, bouncesAt: 3, bounces: 3, bigAt: 5, bigEvery: 6, bigMul: 3, fireAt: 8, burnDps: 4, burnMs: 3000,
    masterAt: 10, masterBigEvery: 5, masterBounces: 4, critAt: 12, critChance: 0.07, critBonus: 1.4 },
  // ворота чакри: +4% швидкості атаки (фідбек-14: було +10%) і +1 постріл у черзі кожні burstEvery прокачок (до burstMax) — фідбек-12, слово користувача (було: на 3-й прокачці +4)
  // фідбек-10 (вибір користувача): з homingAt кулі черги доворачують на ціль до homingDegPerSec°/с; ближче homingStopPx — по прямій
  chakra: { speedStep: 1.04, burstEvery: 2 /* фідбек-17: було +1 за кожну */, burstMax: 10 /* фідбек-17: було 15 */, homingAt: 5, homingDegPerSec: 200, homingStopPx: 60,
      // контент-18: з splitAt кожна splitEvery-а куля при влучанні розколюється на дві (±splitDeg, ×splitMul) до найближчих живих;
      // з parryAt кулі збивають ворожі снаряди; з pierceAt остання куля черги пробиває; з breathAt перезарядка черги ×breathMul
      splitAt: 3, splitEvery: 5, splitMul: 0.4, splitDeg: 20, parryAt: 8, pierceAt: 11, breathAt: 14, breathMul: 0.9 }, // [Claude] контент-18
};
