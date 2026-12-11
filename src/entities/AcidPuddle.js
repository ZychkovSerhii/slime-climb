import * as Phaser from 'phaser';
import { BALANCE } from '../config/balance.js';
import { inRadius, puddleAdvance, puddleTickDamage, puddleTickReady } from '../systems/Weapons.js';

const TEX_W = 48; // ширина текстури acidPuddle (px)

/**
 * Контент-18: калюжа кислоти на стіні. Їде зі світом вниз, живе puddleMs; раз на puddleTickMs шкодить усім видимим ворогам
 * у puddlePx (боси слабше). Зі stickyAt вороги в калюжі повільніші (Enemy.acidSlow). step(dt, targets) → false, коли зникла.
 * Шкода тіку — Weapons.puddleTickDamage; цілі дає AcidWeapon (visibleEnemies — урок 6).
 */
export default class AcidPuddle extends Phaser.GameObjects.Image {
  constructor(scene, x, y, { damage, sticky, src }) {
    super(scene, x, y, 'acidPuddle');
    scene.add.existing(this);
    const A = BALANCE.weaponUpgrades.acid;
    this.damage = damage;
    this.sticky = sticky;
    this.src = src;
    this.radius = A.puddlePx;
    this.ageMs = 0;
    this.ticksDone = 0;
    this.setDepth(3).setScale((A.puddlePx * 2) / TEX_W).setAlpha(0.85);
  }

  step(dt, targets, dy) {
    const A = BALANCE.weaponUpgrades.acid;
    const scene = this.scene;
    const adv = puddleAdvance(this.ageMs, this.ticksDone, dt, A.puddleMs, A.puddleTickMs);
    this.ageMs = adv.ageMs;
    this.ticksDone = adv.ticksDone;
    this.y += dy;
    this.setAlpha(0.85 * Math.min(1, (A.puddleMs - this.ageMs) / 400 + 0.15)); // гасне в кінці
    const inside = inRadius(this, targets, this.radius);
    if (this.sticky) {
      for (const t of inside) t.acidSlow(A.stickySlow, A.stickyBossSlow, scene.nowMs + 200);
    }
    if (adv.tick) {
      for (const t of inside) {
        // acidTickAt — спільне для всіх калюж: перекриті калюжі не складають шкоду (одне вікно puddleTickMs на ворога)
        if (!t.active || t.hp <= 0 || !puddleTickReady(t.acidTickAt, scene.nowMs, A.puddleTickMs)) continue;
        t.acidTickAt = scene.nowMs;
        t.takeHit(puddleTickDamage(this.damage, t.isBoss), null, scene.nowMs, this.src);
      }
    }
    if (adv.expired || this.y > scene.scale.height + BALANCE.offscreenMarginPx) {
      this.destroy();
      return false;
    }
    return true;
  }
}
