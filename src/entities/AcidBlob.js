import Projectile from './Projectile.js';

const SCALE = 1.5;
const BIG_SCALE = 2.4;

/**
 * Контент-18: крапля кислоти. Звичайний снаряд гравця (влучання й вихід за екран веде Projectile / Combat.bindHits),
 * плюс acid — що робити при влучанні: { splashPx, puddle, sticky, big, damage }. Бризки й калюжу робить game/AcidWeapon.
 */
export default class AcidBlob extends Projectile {
  constructor(scene, x, y, { damage, fx, src, acid }) {
    super(scene, x, y, 'acidBlob', { damage, fx, src });
    this.acid = acid;
    this.setScale(acid.big ? BIG_SCALE : SCALE);
  }
}
