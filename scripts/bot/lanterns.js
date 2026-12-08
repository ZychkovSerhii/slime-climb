// Ліхтарик-дух бамбука (етап «ліхтарі», 2026-12-08). Чисті функції без Phaser: їх тестує vitest, сторінка вантажить через Vite.
//
// Ліхтарик летить за гравцем (390 px/с), за armPx (60) зупиняється, блимає blinkMs (450) і вибухає квадратом 2×radius.
// Ухилитися можна лише після того, як він зайнявся: до того стрибок марний — ліхтарик повертає за гравцем (фідбек-8:
// «блимання коротше, щоб стрибок рятував»). Бот до цього (A/B 2026-12-08: 4 з 10 смертей; бамбук seed 1–3: 23 удари,
// усі — бот стоїть, рішення panic) робив навпаки:
// - ліхтарик, що летить, прогнозував лінійно, як кулю, і тікав від нього за 1,3–1,9 с — ліхтарик доворачував;
// - вибух, що зайнявся, бачив як квадрат, що б'є одразу й назавжди: бот уже всередині, тож і стояти, і стрибати
//   здавалось ударом на кроці 0, хоча стрибок саме тоді рятує;
// - сам ліхтарик за 60 px (дотику в грі немає) з запасом прогнозу MARGIN «торкався» бота — знову удар на кроці 0.
// Тепер ліхтарик — нерухома перешкода точного розміру (лише на шляху стрибка, бо стояти поруч безпечно: він сам зупиниться)
// і вибух у своєму вікні часу.

/** Далі за цю відстань ліхтарик бот не враховує зовсім. За стрибок (0,38 с) ліхтарик пролітає ~150 px. [Claude] */
export const LANTERN_NEAR_PX = 200;

/** Запас вікна вибуху з кожного боку, с: кадр гри й крок прогнозу (0,05 с). [Claude] */
const BLAST_PAD = 0.05;

/**
 * Загрози бота від одного ліхтарика: нерухоме тіло (якщо ближче за near) і вибух (якщо зайнявся).
 * margin — запас прогнозу бота (MARGIN у installBot): тіло зменшено на нього, бо нерухомий ліхтарик прогноз не помиляє.
 * now — мс гри, blinkMs — BALANCE.enemies.lantern.blinkMs; from/to вибуху — секунди від now.
 */
export function lanternThreats(lantern, player, now, blinkMs, margin, near = LANTERN_NEAR_PX) {
  const out = [];
  const common = { active: true, scrollsWithWorld: false, src: lantern, hitAs: 'lantern' };
  if (Math.hypot(lantern.x - player.x, lantern.y - player.y) < near) {
    out.push({ ...common, x: lantern.x, y: lantern.y, type: 'lanternBody',
      displayWidth: Math.max(lantern.displayWidth - 2 * margin, 1), displayHeight: Math.max(lantern.displayHeight - 2 * margin, 1) });
  }
  if (lantern.armedAt != null) {
    const at = (lantern.armedAt + blinkMs - now) / 1000;
    out.push({ ...common, x: lantern.x, y: lantern.y, type: 'lanternBlast', displayWidth: lantern.radius * 2, displayHeight: lantern.radius * 2,
      from: at - BLAST_PAD, to: at + BLAST_PAD });
  }
  return out;
}
