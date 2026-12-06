/**
 * Подарунковий дощ Шкодька (етап 4 бота, 2026-12-05): чи зловить стрибок, почутий зараз, хоч один подарунок.
 *
 * Людина бачить подарунки, що летять зі Шкодька, і стрибає через коридор так, щоб перетнути їхній шлях. Подарунок падає
 * рівно (vx, vy сталі) і лягає в середні 60% коридору на висоті гравця, тож зі стіни його не взяти, лише в стрибку.
 * Бот подарунків не бачив зовсім: дощ — 0/6, і Шкодько щоразу лікувався на +25% HP і ставав на 10% сильнішим.
 *
 * Стрибок: x лінійно від fromX до toX за jumpT с, y = baseY − arcPx·sin(πk) (Jump.jumpPosition без утримання).
 * gifts — [{ x, y, vx, vy, w, h }] (лише ті, що бот уже помітив). Повертає, скільки подарунків торкнеться слизак.
 */
export function giftsOnJump({ gifts, fromX, toX, baseY, jumpT, arcPx, halfP, step = 0.01 }) {
  let n = 0;
  for (const g of gifts) {
    for (let t = 0; t <= jumpT + 1e-9; t += step) {
      const k = t / jumpT;
      const px = fromX + (toX - fromX) * k;
      const py = baseY - arcPx * Math.sin(Math.PI * k);
      if (Math.abs(g.x + g.vx * t - px) < g.w / 2 + halfP && Math.abs(g.y + g.vy * t - py) < g.h / 2 + halfP) {
        n += 1;
        break;
      }
    }
  }
  return n;
}
