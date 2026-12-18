// Трофеї-5: нові картки Шкодька (до sack і iam у balance.js). Частина BALANCE.shkodkoLoot — читай через BALANCE.
// Усі числа — [Claude], оцінка без плейтесту на людині.
export const SHKODKO_LOOT_NEW = {
  // «Ельф-підмайстер»: помічник кидає цукерку в найближчого ворога раз на everyMs на damage (стала, як личинка);
  // цукерка відскакує ще в одного ворога в межах bouncePx на damage × bounceMul
  elfHelper: { everyMs: 1800, damage: 6, speed: 650, bouncePx: 160, bounceMul: 0.5 },
  // «Стрічка-пастка»: втратив життя (чи кожух) — bombs своїх бомб-подарунків у найближчих ворогів, не частіше cdMs
  ribbon: { bombs: 4, cdMs: 8000 },
  // «Дзвіночок»: подарунки падають частіше (інтервал × giftEveryMul) і кожен дає ще extraSteps Шагів
  bell: { giftEveryMul: 0.75, extraSteps: 1 },
};
