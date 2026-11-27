// Який відтінок сповільнення показати ворогу. Без Phaser.
// Лише справжнє сповільнення від влучання: множник швидкості кола й складності («Легко» ×0,9) не рахується,
// інакше на «Легко» всі вороги постійно сині (баг до 2026-11-28).

/** 'root' | 'ice' | true (синій) | false (без відтінку сповільнення). */
export function slowLook({ now, rootUntil, iceUntil, slowUntil, slowFactor }) {
  if (now < rootUntil) return 'root';
  if (now < iceUntil) return 'ice';
  return now < slowUntil && slowFactor < 1;
}
