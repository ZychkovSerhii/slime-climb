/**
 * Чим бот міряє ворога (2026-12-06, sweep після розвороту). Зазвичай — спрайтом (displayWidth/Height): для дрібних
 * мобів це майже хітбокс гри. Але в деяких ворогів хітбокс навмисно менший за картинку. У Мерця він лише тулуб
 * угорі (balanceGrass bodyW 160 × bodyH 190, на hoverAbovePx 230 над гравцем; найвища дуга стрибка — 176 px).
 * Спрайт 288×384 «перекривав» кожен стрибок, і бот розвертався просто під удар руки: zombieStrike 0 → 15 за 3 бої.
 */
const BODY_HITBOX = new Set(['zombie']);

/** Прямокутник загрози: центр і повний розмір. */
export function hitbox(o) {
  if (BODY_HITBOX.has(o.type) && o.body) return { x: o.body.center.x, y: o.body.center.y, w: o.body.width, h: o.body.height };
  return { x: o.x, y: o.y, w: o.displayWidth || 40, h: o.displayHeight || 40 };
}
