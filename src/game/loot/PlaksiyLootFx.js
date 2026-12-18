// Трофеї-5: ефекти нових карток Плаксія (tearfall, crown, mercy, pity, hanky). Хуки — game/loot/LootPart.js; числа — config/balanceLootPlaksiy.js.
import { BALANCE } from '../../config/balance.js';
import Projectile from '../../entities/Projectile.js';
import { sfx } from '../../systems/Audio.js';
import { crownAngles, hankyActive, mercyFinishes, tearTargets } from '../../systems/PlaksiyLoot.js';
import { fxRand, rand } from '../../systems/Rng.js';
import { stepTicker } from '../../systems/ShkodkoLoot.js';
import LootPart from './LootPart.js';

const TEAR_TINT = 0x7ec8ff; // дружні сльози — блакитні (ворожі кулі Плаксія — вогняні)
const CROWN_TINT = 0xffb347;
const TEAR_SKY_PX = 20; // сльози стартують трохи над краєм екрана (снаряд живе до offscreenMarginPx)

export default class PlaksiyLootFx extends LootPart {
  constructor(scene) {
    super(scene);
    this.tearTick = null;
    this.crownTick = null;
    this.crownCasts = 0;
    this.mercyBusy = false; // добивання не викликає саме себе
  }

  step() {
    const K = BALANCE.plaksiyLoot;
    const now = this.scene.nowMs;
    if (this.has('tearfall')) {
      const r = stepTicker(this.tearTick, now, K.tearfall.everyMs);
      this.tearTick = r.state;
      if (r.count) this.tearfall();
    }
    if (this.has('crown')) {
      const r = stepTicker(this.crownTick, now, K.crown.everyMs);
      this.crownTick = r.state;
      if (r.count) this.crown();
    }
  }

  /** «Сльозопад»: сльози падають згори на видимих ворогів (бос першим), кожна — снаряд src 'tears'. */
  tearfall() {
    const K = BALANCE.plaksiyLoot.tearfall;
    const targets = tearTargets(this.scene.visibleEnemies(), K.count, rand);
    if (!targets.length) return;
    targets.forEach((t, i) => {
      const from = { x: t.x + (fxRand() - 0.5) * 16, y: -TEAR_SKY_PX - i * 12 }; // косметика: розкид і «черга» падіння
      const tear = this.scene.loot.lootShot(from, K.damage, K.speed, 'slimeSpit', { src: 'tears', tint: TEAR_TINT, target: t });
      if (tear) tear.homing = { target: t, degPerSec: 540, stopPx: 24 }; // рецензія: рухома ціль інакше часто ухиляється
    });
    sfx('spit');
  }

  /** «Корона Плаксія»: кільце вогняних куль від слизака; щоразу кільце повернуте на півкроку, щоб не бити в ті самі щілини. */
  crown() {
    const s = this.scene;
    const K = BALANCE.plaksiyLoot.crown;
    const p = s.player;
    const offset = (this.crownCasts % 2) * (Math.PI / K.count);
    this.crownCasts += 1;
    for (const a of crownAngles(K.count, offset)) {
      const shot = new Projectile(s, p.x, p.y, 'hellBall', { damage: K.damage, fx: null, src: 'crown' }).setScale(0.7).setTint(CROWN_TINT);
      s.playerProjectiles.add(shot);
      shot.launch(p.x + Math.cos(a), p.y + Math.sin(a), K.speed);
    }
    sfx('fireball');
  }

  /** «Милосердя»: влучання лишило ворогові мало HP — добиваємо (src 'mercy' сам не запускає добивання). */
  onEnemyHit(enemy, src, nowMs) {
    if (!this.has('mercy') || src === 'mercy' || this.mercyBusy) return;
    if (!mercyFinishes(enemy, BALANCE.plaksiyLoot.mercy)) return;
    this.mercyBusy = true;
    try {
      enemy.takeHit(enemy.hp, null, nowMs, 'mercy');
    } finally {
      this.mercyBusy = false;
    }
  }

  /** «Плаксива вдячність»: увесь досвід × xpMul. */
  xpMul(_from) {
    return this.has('pity') ? BALANCE.plaksiyLoot.pity.xpMul : 1;
  }

  /** «Хусточка»: на останньому житті (без кожуха) уся шкода гравця × damageMul. */
  damageMul(_enemy, _damage, _src) {
    if (!this.has('hanky')) return 1;
    return hankyActive(this.scene.health.lives, this.scene.armor?.on) ? BALANCE.plaksiyLoot.hanky.damageMul : 1;
  }
}
