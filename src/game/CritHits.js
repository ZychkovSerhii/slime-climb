import { critStats, isCrit } from '../systems/Crit.js';
import { rand } from '../systems/Rng.js';

const FX_MS = 260;
const FX_GAP_MS = 60; // черга чакри чи дробовик не малюють десяток спалахів за кадр

/**
 * Критичні удари гравця (патч 2026-12-25). damage() кличе кожне ПРЯМЕ влучання (зброя, капелюхи, кільце сюрикенів)
 * перед takeHit: так стелі фаз босів обмежують і крит. Горіння, отрута, калюжі, бризки й вибухи не критують.
 */
export default class CritHits {
  constructor(scene) {
    this.scene = scene;
    this.lastFx = -Infinity;
  }

  /** Шкода удару по target: damage або damage × множник криту. marked — ворог з міткою кислоти. */
  damage(target, damage, marked = false) {
    const picks = this.scene.progression.picks.crit ?? 0;
    if (!isCrit(picks, marked, rand)) return damage;
    this.flash(target);
    return damage * critStats(picks).mul;
  }

  flash(target) {
    const scene = this.scene;
    if (scene.nowMs - this.lastFx < FX_GAP_MS) return;
    this.lastFx = scene.nowMs;
    const star = scene.add.image(target.x, target.y, 'critStar').setDepth(31).setScale(1.4);
    scene.tweens.add({ targets: star, scale: 3, alpha: 0, angle: 40, duration: FX_MS, onComplete: () => star.destroy() });
  }
}
