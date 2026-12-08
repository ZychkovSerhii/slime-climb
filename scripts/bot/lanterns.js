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
// і вибух у своєму вікні часу. Далекий ліхтарик (A/B з нуля 2026-12-08: 4 удари ignored — бот стрибав через коридор і влітав
// у ліхтарик посередині) — рухома перешкода лише на час стрибка: далі він доверне, а гравця, що стоїть, не досягне ближче armPx.
// Ліхтарик, що ще летить, бот прогнозує й далі: якщо стояти, він стане на armPx з боку підльоту і вибухне через blinkMs
// (бамбук seed 1–3: без цього бот чекав, ліхтарик зависав над ним — стояти вибух, стрибати крізь тіло).

/** Ближче — нерухоме тіло, далі — політ (lanternFlight). За стрибок (0,38 с) ліхтарик пролітає ~150 px. [Claude] */
export const LANTERN_NEAR_PX = 200;

/** Скільки секунд бот вважає політ далекого ліхтарика лінійним: стрибок 0,38 с + кадр. [Claude] */
export const LANTERN_FLIGHT_S = 0.4;

/** Запас вікна вибуху з кожного боку, с: кадр гри й крок прогнозу (0,05 с). [Claude] */
const BLAST_PAD = 0.05;

/** Те саме для вибуху, що буде після зупинки: час прильоту неточний (ліхтарик доворачує, прискорюється). [Claude] */
const SOON_PAD = 0.1;

/**
 * Загрози бота від одного ліхтарика: нерухоме тіло (ближче за near), політ (далі, ще не зайнявся), вибух (зайнявся),
 * а для того, що ще летить, — де він стане, якщо стояти (lanternStop), і вибух там (lanternSoon).
 * margin — запас прогнозу бота (MARGIN у installBot): тіло зменшено на нього, бо ліхтарик точного розміру прогноз не помиляє.
 * now — мс гри; cfg — BALANCE.enemies.lantern (blinkMs, armPx); from/to — секунди від now.
 */
export function lanternThreats(lantern, player, now, cfg, margin, near = LANTERN_NEAR_PX) {
  const out = [];
  const common = { active: true, scrollsWithWorld: false, src: lantern, hitAs: 'lantern' };
  const size = { displayWidth: Math.max(lantern.displayWidth - 2 * margin, 1), displayHeight: Math.max(lantern.displayHeight - 2 * margin, 1) };
  const dist = Math.hypot(lantern.x - player.x, lantern.y - player.y);
  if (dist < near) {
    out.push({ ...common, ...size, x: lantern.x, y: lantern.y, type: 'lanternBody' });
  } else if (lantern.armedAt == null && lantern.body) {
    const { x: vx, y: vy } = lantern.body.velocity;
    const speed = Math.hypot(vx, vy);
    // вікно не довше, ніж ліхтарик летить до armPx від гравця, що стоїть: там він зупиниться, тож «стояти» лишається безпечним
    if (speed > 1) out.push({ ...common, ...size, x: lantern.x, y: lantern.y, type: 'lanternFlight', body: { velocity: { x: vx, y: vy } },
      from: 0, to: Math.min(LANTERN_FLIGHT_S, (dist - cfg.armPx) / speed) });
  }
  if (lantern.armedAt == null && lantern.body) {
    const { x: vx, y: vy } = lantern.body.velocity;
    const speed = Math.hypot(vx, vy);
    if (speed > 1 && dist > 0) {
      const ta = Math.max(dist - cfg.armPx, 0) / speed;
      const k = Math.min(cfg.armPx / dist, 1);
      const x = player.x + (lantern.x - player.x) * k;
      const y = player.y + (lantern.y - player.y) * k;
      const at = ta + cfg.blinkMs / 1000;
      out.push({ ...common, ...size, x, y, type: 'lanternStop', from: ta, to: Infinity });
      out.push({ ...common, x, y, type: 'lanternSoon', displayWidth: lantern.radius * 2, displayHeight: lantern.radius * 2,
        from: at - SOON_PAD, to: at + SOON_PAD });
    }
  }
  if (lantern.armedAt != null) {
    const at = (lantern.armedAt + cfg.blinkMs - now) / 1000;
    out.push({ ...common, x: lantern.x, y: lantern.y, type: 'lanternBlast', displayWidth: lantern.radius * 2, displayHeight: lantern.radius * 2,
      from: at - BLAST_PAD, to: at + BLAST_PAD });
  }
  return out;
}

/** На скільки частин ділити крок прогнозу стрибка для нерухомого тіла. 0,05 с / 4 ≈ 18 px шляху — менше за ліхтарик. [Claude] */
const PATH_SUB = 4;

/**
 * Чи стрибок зачепить нерухоме тіло ліхтарика (lanternBody) між кроками прогнозу.
 * Прогноз стрибка (search у installBot) міряє раз на 0,05 с: це ~70 px шляху, більше за ліхтарик разом зі слизаком.
 * Ліхтарик, що висить над ботом, удар потрапляв між кроками (A/B 2026-12-08: 8 ударів inJump на k 0,04–0,06).
 * Тіло не рухається, тож час тут не потрібен. arc(f) → [x, y] — точка стрибка на частці f; hits(o, x, y) — як hitsAt при t = 0.
 */
export function lanternOnJumpPath(list, arc, steps, hits) {
  const still = list.filter((o) => o.type === 'lanternBody');
  if (!still.length) return false;
  const n = steps * PATH_SUB;
  for (let q = 0; q <= n; q++) {
    const [x, y] = arc(q / n);
    if (still.some((o) => hits(o, x, y))) return true;
  }
  return false;
}
