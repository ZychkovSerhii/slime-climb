// Баланс біому 6 «Пекло» і порталу (PR 1 з 2; бос Плаксій — PR 2). Дизайн — docs/superpowers/specs/2026-11-27-hell-design.md.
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
// durationSec [Claude, лише PR 1]: поки немає Плаксія, пекло триває стільки й веде в печеру наступного кола.
export const HELL = {
  from: { pigZombie: 3, fireSpirit: 9 },
  spawnBaseMs: { pigZombie: 9000, fireSpirit: 12500 },
  durationSec: 180,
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
