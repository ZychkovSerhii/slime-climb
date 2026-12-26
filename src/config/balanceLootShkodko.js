// Трофеї-5: нові картки Шкодька (до sack і iam у balance.js). Частина BALANCE.shkodkoLoot — читай через BALANCE.
// Усі числа — [Claude], оцінка без плейтесту на людині.
export const SHKODKO_LOOT_NEW = {
  // «Ельф-підмайстер»: помічник кидає цукерку в найближчого ворога раз на everyMs на damage (стала, як личинка);
  // цукерка відскакує ще в одного ворога в межах bouncePx на damage × bounceMul
  elfHelper: { everyMs: 1800, damage: 6, speed: 650, bouncePx: 160, bounceMul: 0.5 },
  // «Стрічка-пастка»: втратив життя (чи кожух) — bombs своїх бомб-подарунків у найближчих ворогів, не частіше cdMs,
  // і xpShare рівня досвіду за кожне втрачене життя (патч 2026-12-26)
  ribbon: { bombs: 4, cdMs: 8000, xpShare: 0.1 },
  // «Дзвіночок»: подарунки падають частіше (інтервал × giftEveryMul), кожен дає ще extraSteps Шагів і xpShare рівня досвіду
  bell: { giftEveryMul: 0.75, extraSteps: 1, xpShare: 0.1 }, // патч 2026-12-21: ще +xpShare рівня досвіду за кожен подарунок
};
