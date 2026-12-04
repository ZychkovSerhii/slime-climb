import { BALANCE } from '../config/balance.js';
import { animKey } from '../art/sprites/index.js';
import { pickNearest } from '../systems/Targeting.js';
import { armyHitCost, retaliates } from '../systems/ZombieLoot.js';
import { sfx } from '../systems/Audio.js';

const A = BALANCE.zombieLoot.army;
const TINT = 0xa8ff9a; // свої мерці — зеленкуваті, щоб не плутати з ворожими
const BULLET_PX = 20;

/**
 * Малий мрець «Армії мерців» (фідбек-13): іде до найближчого видимого ворога і б'є його damage раз на hitMs.
 * Має hits «життів»: ворог, якого він б'є, відповідає раз на retaliateMs (перший удар — через retaliateMs після торкання);
 * ворожа куля знімає 1; бос — усі одразу. Загинув від удару — гнила плоть (SpawnDirector.dropFlesh, без шансу).
 * Без цілей тримається біля слизака; за lifeMs розсипається (без плоті). Не фізичне тіло — все за відстанями, як рій павучків.
 * step(dt, targets) → false, коли мерця вже немає.
 */
export default class AllyDead {
  constructor(scene, x, y, i) {
    this.scene = scene;
    this.i = i;
    this.hits = A.hits;
    this.until = scene.nowMs + A.lifeMs;
    this.sprite = scene.add.sprite(x, y, 'zombie').setScale(A.scale).setTint(TINT).setDepth(scene.player.depth + 1);
    this.sprite.play(animKey('zombie', 'walk'));
    this.target = null;
    this.nextHitAt = 0;
    this.hurtAt = Infinity;
  }

  step(dt, targets) {
    const scene = this.scene;
    const sp = this.sprite;
    const now = scene.nowMs;
    if (now >= this.until) return this.die(false);
    for (const b of scene.enemyProjectiles.getChildren()) {
      if (b.active && Math.hypot(b.x - sp.x, b.y - sp.y) < BULLET_PX) {
        b.destroy();
        // кулі боса (поки йде бій) — атака боса: мрець гине одразу
        if (this.hurt(scene.bossActive ? A.hits : 1)) return false;
      }
    }
    if (!this.target?.active || this.target.hp <= 0 || this.target.invulnerable) {
      this.target = targets.length ? pickNearest(sp, targets) : null;
      this.hurtAt = Infinity;
    }
    let tx;
    let ty;
    if (this.target) {
      tx = this.target.x;
      ty = this.target.y;
    } else {
      const a = now / 700 + (this.i * Math.PI * 2) / A.count;
      tx = scene.player.x + Math.cos(a) * 70;
      ty = scene.player.y + Math.sin(a) * 45;
    }
    const dx = tx - sp.x;
    const dy = ty - sp.y;
    const d = Math.hypot(dx, dy);
    if (this.target) {
      const reach = A.hitPx + Math.min(this.target.displayWidth, this.target.displayHeight) / 2;
      if (d <= reach) {
        if (this.hurtAt === Infinity) this.hurtAt = now + A.retaliateMs; // щойно дійшов: першим б'є мрець
        if (now >= this.nextHitAt) {
          this.nextHitAt = now + A.hitMs;
          sfx('bite');
          const t = this.target;
          t.takeHit(A.damage, null, now, 'necro');
          if (!t.active || t.hp <= 0) return true;
        }
        if (retaliates(this.target, now, this.hurtAt)) {
          this.hurtAt = now + A.retaliateMs;
          if (this.hurt(armyHitCost(this.target))) return false;
        }
        return true;
      }
    }
    if (d > 0.5) {
      const k = Math.min((A.speed * dt) / 1000, d) / d;
      sp.setPosition(sp.x + dx * k, sp.y + dy * k);
      sp.setFlipX(dx < 0);
    }
    return true;
  }

  /** Удар по мерцю: true — загинув (плоть уже впала). */
  hurt(n) {
    this.hits -= n;
    if (this.hits > 0) {
      const sp = this.sprite;
      sp.setAlpha(0.35); // блимнув від удару
      this.scene.time.delayedCall(120, () => sp.active && sp.setAlpha(1));
      return false;
    }
    this.die(true);
    return true;
  }

  die(killed) {
    const s = this.scene;
    const { x, y } = this.sprite;
    if (killed) {
      const poof = s.add.circle(x, y, 12, TINT, 0.6).setDepth(this.sprite.depth);
      s.tweens.add({ targets: poof, alpha: 0, scale: 1.8, duration: 220, onComplete: () => poof.destroy() });
      s.spawner.dropFlesh(x, y, true);
    }
    this.sprite.destroy();
    return false;
  }

  destroy() {
    this.sprite.destroy();
  }
}
