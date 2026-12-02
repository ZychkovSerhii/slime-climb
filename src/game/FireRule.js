// Фідбек-14 етап 3: правило «один снаряд у гравця». Звичайний ворог-стрілець перед пострілом питає mayShoot:
// якщо чужий снаряд уже летить у слизака й долетить за BALANCE.enemyFire.incomingMs — постріл чекає holdMs.
// Чиста частина — systems/Targeting.projectileIncoming. Снаряд знає стрільця через поле owner.
import { BALANCE } from '../config/balance.js';
import { projectileIncoming } from '../systems/Targeting.js';

/** Чи можна стрільцю shooter стріляти зараз (немає чужого снаряда, що от-от влучить у гравця). */
export function mayShoot(scene, shooter) {
  const F = BALANCE.enemyFire;
  const list = [];
  for (const p of scene.enemyProjectiles.getChildren()) {
    if (!p.active || !p.body) continue;
    list.push({ x: p.x, y: p.y, vx: p.body.velocity.x, vy: p.body.velocity.y, owner: p.owner ?? null });
  }
  return !projectileIncoming(list, scene.player, { withinMs: F.incomingMs, hitPx: F.hitPx, except: shooter });
}
