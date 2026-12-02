// Який відтінок сповільнення показати ворогу. Без Phaser.
// Лише справжнє сповільнення від влучання: множник швидкості кола й складності («Легко» ×0,9) не рахується,
// інакше на «Легко» всі вороги постійно сині (баг до 2026-11-28).

/**
 * 'root' | 'poison' | 'ice' | true (синій) | false (без відтінку сповільнення).
 * Отрута (фідбек-15) — зелений поверх криги: кірку льоду Enemy малює окремо за iceUntil.
 */
export function slowLook({ now, rootUntil, iceUntil, slowUntil, slowFactor, poisonUntil = 0 }) {
  if (now < rootUntil) return 'root';
  if (now < poisonUntil) return 'poison';
  if (now < iceUntil) return 'ice';
  return now < slowUntil && slowFactor < 1;
}
