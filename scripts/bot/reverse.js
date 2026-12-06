/**
 * Розворот у польоті (2026-12-06, розбір шипів): людина тапає в польоті, коли бачить, що сяде на шип, і слизак
 * летить назад на свою стіну (`Player.press` → `reverseJump`, один раз за стрибок). Розворот іде тим самим шляхом:
 * прогрес k спадає з тією ж швидкістю, дуга та сама (`jumpPosition`).
 *
 * Тут — лише траєкторії як ряди прогресу f (0 — стіна from, 1 — стіна to) з кроком прогнозу бота: fs[i] — де слизак
 * буде через i кроків. Чи вони безпечні, вирішує прогноз у installBot.js. J — кроків на весь стрибок.
 */

/** Решта польоту з прогресу k0: dir = 1 — уперед на іншу стіну (land 'to'), −1 — назад на свою (land 'from'). */
export function flightPath(k0, dir, J) {
  const fs = [];
  for (let i = 0; ; i++) {
    const f = Math.min(Math.max(k0 + (dir * i) / J, 0), 1);
    fs.push(+f.toFixed(6));
    if (f === 0 || f === 1) break;
  }
  return { fs, land: dir > 0 ? 'to' : 'from' };
}

/** Стрибок зі стіни зараз і розворот на кроці r (0 < r < J): слизак сідає на свою стіну через 2r кроків. */
export function reversePlanPath(r, J) {
  const fs = [];
  for (let i = 0; i <= 2 * r; i++) fs.push(+((i <= r ? i : 2 * r - i) / J).toFixed(6));
  return { fs, land: 'from' };
}
