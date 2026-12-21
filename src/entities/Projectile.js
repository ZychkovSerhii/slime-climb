import * as Phaser from 'phaser';
import { BALANCE } from '../config/balance.js';
import { steer } from '../systems/Weapons.js';

/**
 * Снаряд: летить по прямій у точку цілі на момент пострілу.
 * Рухається відносно екрана (не їде зі світом), знищується за межами екрана.
 */
export default class Projectile extends Phaser.Physics.Arcade.Image {
  /** fx — ефекти влучання для ворога (systems/Skills.hitEffects) або null. */
  /** bounceMul (етап 14, рикошет дробовика) — раз відскочити від стіни з шкодою ×bounceMul; null — без рикошету. */
  /** homing (фідбек-10, чакра) — { target, degPerSec, stopPx }: доворачує на живу ціль, ближче stopPx — по прямій. */
  /** pierce (фідбек-10, хвиля сокири) — не зникає від влучання, кожного ворога б'є раз (hitSet). */
  /** close (контент-18, дробовик) — { shooter, upgrades }: множник шкоди за відстанню від стрільця в момент влучання. */
  /** spin — повертати текстуру за напрямком польоту. src — хто стріляв (статистика шкоди, Enemy.takeHit). */
  constructor(scene, x, y, texture, { damage = 0, fx = null, bounceMul = null, homing = null, pierce = false, spin = false, close = null, src = null } = {}) {
    super(scene, x, y, texture);
    scene.add.existing(this);
    this.src = src;
    this.close = close; // контент-18: { shooter, upgrades } — дробовик упритул
    this.damage = damage;
    this.fx = fx;
    this.bounceMul = bounceMul;
    this.homing = homing;
    this.pierce = pierce;
    this.hitSet = pierce ? new Set() : null;
    this.spinToVelocity = spin;
    this.scrollsWithWorld = false;
  }

  /** Запуск у точку (tx, ty). Викликати після додавання у фізичну групу. */
  launch(tx, ty, speed, hitboxMul = 1) {
    if (hitboxMul !== 1) {
      // коло хітбокса більше за текстуру, з центром там само
      const r = (Math.min(this.width, this.height) / 2) * hitboxMul;
      this.body.setCircle(r, this.width / 2 - r, this.height / 2 - r);
    }
    const angle = Phaser.Math.Angle.Between(this.x, this.y, tx, ty);
    this.scene.physics.velocityFromRotation(angle, speed, this.body.velocity);
    return this;
  }

  preUpdate(time, delta) {
    const m = BALANCE.offscreenMarginPx;
    const { width, height } = this.scene.scale;
    const h = this.homing;
    if (h && this.body) {
      const t = h.target;
      if (!t?.active || t.hp <= 0) this.homing = null;
      else {
        const dx = t.x - this.x;
        const dy = t.y - this.y;
        if (dx * dx + dy * dy <= h.stopPx * h.stopPx) this.homing = null;
        else {
          const v = steer(this.body.velocity.x, this.body.velocity.y, dx, dy, (h.degPerSec * Math.PI * delta) / 180000);
          this.body.velocity.set(v.vx, v.vy);
        }
      }
    }
    if (this.spinToVelocity && this.body) this.rotation = Math.atan2(this.body.velocity.y, this.body.velocity.x);
    if (this.bounceMul !== null && this.body) {
      const v = this.body.velocity;
      const left = this.x <= BALANCE.wallWidth && v.x < 0;
      const right = this.x >= width - BALANCE.wallWidth && v.x > 0;
      if (left || right) {
        v.x = -v.x;
        this.damage *= this.bounceMul;
        this.bounceMul = null;
        this.setAlpha(0.7); // рикошет видно: блідіший
      }
    }
    if (this.x < -m || this.x > width + m || this.y < -m || this.y > height + m) this.destroy();
  }
}
