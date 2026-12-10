// Струмінь саламандри (лава). Чиста функція без Phaser: її тестує vitest, сторінка вантажить через Vite.
//
// З фідбеку-9 струмінь вертикальний: стовп уздовж стіни саламандри від неї до низу екрана (Lava.columnDanger). Він б'є
// слизака, що стоїть на ЇЇ стіні; друга стіна вільна (SpawnDirector ще й знімає з неї шипи). Бот до 2026-12-10 бачив
// стару смугу через увесь коридор на висоті e.beamY (поля в грі вже немає → висота гравця): обидві стіни «під ударом»,
// виходу немає. Сегменти лави 2026-12-10: 51 удар саламандри, усі `trapped`, рішення `panic` з n=0; чакра гине 3 з 3.

/** Запас вікна, с: кадр гри й крок прогнозу. [Claude] */
const PAD = 0.1;

/**
 * Загроза від однієї саламандри або null. player — сцена.player (baseY, wallX); now — мс гри;
 * cfg — BALANCE.enemies.salamander (landGraceMs: видих чекає, поки гравець простоїть на стіні). from/to — секунди від now.
 */
export function salamanderThreat(e, player, now, cfg) {
  if (!['emerge', 'warn', 'breath', 'gap'].includes(e.state)) return null;
  const left = Math.max(e.nextAt - now, 0) / 1000;
  const from = e.state === 'breath' ? 0 : e.state === 'emerge' ? left + e.tl.warnMs / 1000 : left;
  const rest = e.state === 'emerge' ? e.tl.breaths : e.breathsLeft;
  // видих може запізнитися на пільгу приземлення — вікно тягнемо на неї
  const to = from + (e.tl.breathMs * rest + e.tl.gapMs * Math.max(rest - 1, 0) + cfg.landGraceMs) / 1000 + PAD;
  return { x: player.wallX(e.side), y: player.baseY, displayWidth: 20, displayHeight: 2000, active: true, type: 'beam',
    scrollsWithWorld: false, from, to, src: e, hitAs: 'salamander' };
}
