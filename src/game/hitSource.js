// Хто вдарив слизака (спільне для гри й бота балансу).
// hitName — назва справжнього джерела, яке передав hurtPlayer (фідбек-14 етап 1): рядок або об'єкт гри.
// hitSource — запасний варіант, коли джерела немає: тип найближчого до гравця об'єкта з груп небезпек.

// Phaser сам ставить type кожному об'єкту ('Image', 'Sprite'…) — це не назва ворога
const PHASER_TYPES = new Set(['Image', 'Sprite', 'Container', 'Graphics', 'Rectangle', 'Arc', 'Text']);
// павучиха — єдиний бос з type 'boss' (на ньому тримаються очки й HP, тож type не міняємо): в ударах — її id
const HIT_OF = { boss: 'spider' };

/** Назва джерела удару: рядок — як є; об'єкт — власний type, інакше ключ текстури; нічого — null. */
export function hitName(src) {
  if (src == null) return null;
  if (typeof src === 'string') return src || null;
  if (typeof src.type === 'string' && src.type && !PHASER_TYPES.has(src.type)) return HIT_OF[src.type] ?? src.type;
  return src.texture?.key ?? null;
}

export function hitSource(scene) {
  const p = scene.player;
  let src = '?';
  let best = Infinity;
  for (const grp of [scene.hazards, scene.enemies, scene.enemyProjectiles, scene.bombs]) {
    for (const o of grp?.getChildren?.() ?? []) {
      const d = Math.hypot(o.x - p.x, o.y - p.y);
      if (d < best) {
        best = d;
        src = grp === scene.hazards ? hitName(o) ?? 'spike' : grp === scene.bombs ? 'bomb' : hitName(o) ?? '?';
      }
    }
  }
  return src;
}
