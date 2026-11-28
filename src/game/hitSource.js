// Хто вдарив слизака: тип найближчого до гравця об'єкта з груп небезпек (спільне для гри й бота балансу).
// Нікого немає — '?'. Логіка 1:1 як була в scripts/bot/installBot.js.
export function hitSource(scene) {
  const p = scene.player;
  let src = '?';
  let best = Infinity;
  for (const grp of [scene.hazards, scene.enemies, scene.enemyProjectiles, scene.bombs]) {
    for (const o of grp?.getChildren?.() ?? []) {
      const d = Math.hypot(o.x - p.x, o.y - p.y);
      if (d < best) {
        best = d;
        src = grp === scene.hazards ? 'spike' : grp === scene.bombs ? 'bomb' : grp === scene.enemyProjectiles ? (o.type || 'plantBullet') : o.type;
      }
    }
  }
  return src;
}
