import { BALANCE } from '../config/balance.js';
import { starBig, starBounces, starBurn, starNext } from '../systems/StarWeapon.js';
import { sfx } from '../systems/Audio.js';
import Projectile from '../entities/Projectile.js';

const SPIN_DEG = 1080; // обертів у польоті — 3 за секунду
const BIG_SCALE = 2.6;
const VENOM_TINT = 0x9cff3a; // як VENOM_SHOT_TINT у Combat
const HOMING = { degPerSec: 900, stopPx: 24 }; // відскок доворачує на ціль, інакше рухомі вороги втікають

/** Вигляд сюрикена: з fireAt — вогняний. */
export const starTexture = (upgrades) => (starBurn(upgrades) ? 'starFire' : 'starShuriken');

/** Патч 2026-12-25: зброя «Сюрикен» — кидок (toss) і відскоки (bounce, кличе Combat.bindHits після влучання). */
export default class StarWeapon {
  constructor(scene, combat) {
    this.scene = scene;
    this.combat = combat;
    this.shots = 0;
  }

  toss(origin, angle, damage, upgrades, fx, view) {
    const scene = this.scene;
    const U = BALANCE.weaponUpgrades.star;
    const big = starBig(upgrades, ++this.shots);
    const burn = starBurn(upgrades);
    const star = new Projectile(scene, origin.x, origin.y, starTexture(upgrades), {
      damage: big ? damage * U.bigMul : damage, fx: burn ? { ...fx, burn } : fx, pierce: big, src: view ? 'star' : 'clones',
    });
    // великий летить крізь усіх і не відскакує
    if (!big) star.star = { bounces: starBounces(upgrades), seen: new Set() };
    star.setScale(big ? BIG_SCALE : 1.2);
    if (scene.progression.relics.includes('venom')) star.setTint(VENOM_TINT);
    scene.playerProjectiles.add(star);
    star.launch(origin.x + Math.cos(angle) * 100, origin.y + Math.sin(angle) * 100, BALANCE.projectileSpeed, BALANCE.projectileHitboxMul);
    star.body.setAngularVelocity(SPIN_DEG);
    if (view) sfx(big ? 'whoosh' : 'shoot');
  }

  /** Влучив у hit: летить у наступного з −50% шкоди. false — відскакувати нікуди, снаряд пора знищити. */
  bounce(star, hit) {
    const st = star.star;
    st.seen.add(hit);
    if (st.bounces <= 0) return false;
    const next = starNext(star, this.combat.visibleEnemies(), st.seen);
    if (!next) return false;
    st.bounces -= 1;
    star.damage *= BALANCE.weapons.star.bounceMul;
    star.homing = { ...HOMING, target: next };
    this.scene.physics.velocityFromRotation(Math.atan2(next.y - star.y, next.x - star.x), BALANCE.projectileSpeed, star.body.velocity);
    return true;
  }
}
