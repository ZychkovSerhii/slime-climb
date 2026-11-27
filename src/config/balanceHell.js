// Баланс біому 6 «Пекло» і порталу і боса Плаксія. Дизайн — docs/superpowers/specs/2026-11-27-hell-design.md.
// Частина BALANCE: balance.js підключає це як BALANCE.enemies.<моб>, BALANCE.hell і BALANCE.portal. Читай завжди через BALANCE.
// Числа з ТЗ позначені «ТЗ», решта — [Claude] (відкриті питання ТЗ, закриті розумними числами; легко міняються тут).

export const HELL_ENEMIES = {
  // Свинорил-мрець: групою 1–4 згори по стіні, де гравця немає, спокійно йде вниз (speed, ТЗ 200).
  // Будь-яка шкода → лють: вереск і ривок rageSpeed (ТЗ «+500» = 200 + 500 [Claude]) до висоти гравця й далі за екран
  // (не паркується навпроти — інакше та стіна була б зайнята, а на своїй ідуть лавові пульси).
  // Меч [Claude]: коли гравець на ТІЙ САМІЙ стіні й ближче reachPx по висоті — замах windupMs (блимає), удар, якщо ще поруч.
  pigZombie: { hp: 30, xp: 4, points: 40, speed: 200, rageSpeed: 700, groupMin: 1, groupMax: 4, gapPx: 70,
    reachPx: 95, windupMs: 380, cdMs: 1100, gruntMs: 2600 },
  // Вогняний дух: летить згори (speed, ТЗ 500) у точку у верхній частині екрана, спалахує flareMs, стоїть standMs (ТЗ 1 с)
  // і випускає volley куль (ТЗ 3) з паузою volleyGapMs у точку гравця; далі reloadMs летить у нову точку. За lifeMs іде вгору.
  // Стріляє, лише коли вище за гравця на minAbovePx (як лучник). Куля: −1 життя і підпал (лише вигляд, як на лаві).
  fireSpirit: { hp: 30, xp: 5, points: 50, speed: 500, minYFrac: 0.12, maxYFrac: 0.34, flareMs: 500, standMs: 1000, volley: 3,
    volleyGapMs: 300, reloadMs: 2600, ballSpeed: 340, minAbovePx: 180, lifeMs: 15000, maxAlive: 2, scale: 1.3, ballScale: 1.5 },
};

// ---- Біом 6 «Пекло» (після Мерця-Велетня, через портал). Без Санти, подарунків, крапель; шип → лава, що пульсує.
// Наприкінці — бос Плаксій (PLAKSIY.afterSec після входу), далі печера наступного кола.
export const HELL = {
  from: { pigZombie: 3, fireSpirit: 9 },
  spawnBaseMs: { pigZombie: 9000, fireSpirit: 12500 },
  // лава на стіні замість шипа (ТЗ: «трохи вища за шип»): малюнок виступає на visualPx, хітбокс — як у шипа (spikeHeight),
  // щоб правила проміжків між шипами лишились чесними. Пульс: масштаб від pulseMin до pulseMax за pulseMs.
  lava: { visualPx: 50, pulseMs: 900, pulseMin: 0.85, pulseMax: 1.08 },
  // підпал (ТЗ): лише вигляд — слизак у полум'ї burnMs, екран червонішає screenAlpha і гасне; знімається одне життя
  burn: { burnMs: 1500, screenAlpha: 0.3, screenMs: 700, color: 0xd0200a },
  transitionMs: 1500,
};

// ---- Портал у пекло (ТЗ): через afterSec після смерті Мерця-Велетня згори виїжджає рамка посеред проходу (їде зі світом).
// Торкнувся в стрибку — білий спалах flashMs і пекло. Пролетів повз (зник унизу) — через againSec з'являється новий [Claude].
export const PORTAL = { afterSec: 5, againSec: 3, flashMs: 700, scale: 1.5, bodyW: 60, bodyH: 150 };

// ---- Бос 6 «Плаксій» (пекло; ТЗ — HP, швидкість, крик на 55%; рішення користувача 2026-11-28 — крик 15 с зі сталактитами;
// решта — [Claude]). Розміри — під HD-слизака (48 px на екрані): ТЗ «~4×4 слизаки» = куб 192 px. Частки HP — від maxHp.
export const PLAKSIY = {
  name: 'Плаксій',
  scale: 2, // спрайт 96×128 (cell 2) → 192×256: куб 192×192 + щупальця знизу
  bodyW: 160, bodyH: 160, // хітбокс — лише куб (щупальця не б'ють і не ловлять кулі)
  afterSec: 180, // після входу в пекло (як durationSec у PR 1)
  hp: 800, // ТЗ
  xp: 160,
  points: 3500,
  // рух [Claude]: ТЗ «600» писалось під слизака 12 px — коридор 600 px для куба 192 px. Тож 600 — швидкість РИВКА вбік:
  // стоїть dwellMs, ривок у нову точку в межах ±rangePx від центру (не ближче minMovePx до старої), знову стоїть.
  speed: 600,
  dash: { dwellMs: 1100, rangePx: 150, minMovePx: 90 },
  hoverAbovePx: 260, // низ щупалець на стільки вище за гравця (найвища дуга стрибка — 176 px)
  // атака (ТЗ: між пострілами плаче, перед пострілом різко кричить) [Claude]: стоїть, warnMs червоні очі й крик —
  // велика вогняна куля в точку гравця (підпалює, як лава). Під час замаху не рухається — видно, звідки летить.
  shot: { everyMs: 2600, warnMs: 650, speed: 380, scale: 2, hitboxMul: 0.8 },
  phases: { scream: 0.55 },
  // крик (ТЗ + рішення користувача): screamMs невразливий, усе трясеться, на гравця падають сталактити й каміння.
  // [Claude]: кожні everyMs — тріщина на стелі над стіною warnMs, потім камінь падає fallSpeed. 0,7 — над стіною гравця.
  // На обидві стіни разом не падає ніколи: серія до streak каменів над однією стіною, далі чекає, поки обидві вільні.
  scream: { ms: 15000, everyMs: 750, warnMs: 650, fallSpeed: 950, ownWallChance: 0.7, passPx: 90, streak: 2 },
  rage: { shotMul: 0.65, speedMul: 1.2 }, // після крику [Claude]
  enhanced: { followMs: 450 }, // з 2-го кола (+1 атака): друга куля через followMs у нову точку гравця
  debugAtSec: 6, // ?plaksiy=1
};

// досягнення за Плаксія (частина BALANCE.meta.achievements)
export const PLAKSIY_ACHIEVEMENTS = [
  { id: 'plaksiy1', stat: 'plaksiy', count: 1, reward: 350, title: 'Вбивство Плаксія', caption: 'Сльози висохли. Від жару.' },
  { id: 'plaksiy5', stat: 'plaksiy', count: 5, reward: 800, title: '5 разів вбити Плаксія', caption: 'Він знову плаче. Тепер — від тебе.' },
];
