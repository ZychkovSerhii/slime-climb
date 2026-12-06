/**
 * Потяг-змійка Шкодька (етап 4 бота, 2026-12-05): коли стіна гравця небезпечна через пірнання.
 *
 * Людина бачить пірнання заздалегідь: свисток і блимаюча стрілка на тій стіні, щойно паровоз ближче за warnPx шляху
 * до низу (Train.warn / upcomingDive), а далі — сам потяг, доки хвіст не пройде. Бот вагонів «у русі» не бачить:
 * Train ставить їх через body.reset щокадру, швидкість тіла нульова, і лінійний прогноз помічав вагон, лише коли той
 * уже вдаряв (бот 3–4 удари потяга за бій, люди — 0).
 *
 * Пірнання: униз уздовж стіни до bottomD (висота гравця), вбік horiz px, угору паралельною смугою. Стіна небезпечна,
 * поки будь-яка частина потяга [headD − length, headD] на відрізку [bottomD − near, bottomD + horiz + near].
 * Повертає [{ side, from, to }] у секундах від зараз (from < 0 — уже небезпечно).
 */
export function trainDiveWindows({ dives, headD, length, speed, near, horiz, warnPx }) {
  const out = [];
  for (const d of dives) {
    const enter = d.bottomD - near;
    const leave = d.bottomD + horiz + near;
    if (headD <= d.startD - warnPx) continue; // стрілки ще немає
    if (headD - length >= leave) continue; // хвіст уже пройшов
    out.push({ side: d.side, from: (enter - headD) / speed, to: (leave - (headD - length)) / speed });
  }
  return out;
}
