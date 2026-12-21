// Трофеї-5: ефекти нових карток Плаксія (tearfall, crown, mercy, pity, hanky). Хуки — game/loot/LootPart.js; числа — config/balanceLootPlaksiy.js.
import { BALANCE } from '../../config/balance.js';
import Projectile from '../../entities/Projectile.js';
import { sfx } from '../../systems/Audio.js';
import { crownAngles, hankyActive, mercyMul, tearTargets } from '../../systems/PlaksiyLoot.js';
import { fxRand, rand } from '../../systems/Rng.js';
import { stepTicker } from '../../systems/Ticker.js';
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
    this.pityTear = null; // патч 2026-12-21: сльоза біля ока на скіні («Плаксива вдячність»)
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
    if (this.has('pity')) this.stepPityTear();
  }

  /**
   * Патч 2026-12-21: «Плаксива вдячність» — на скіні сльоза біля ока. Іде за слизаком; око — з боку, куди він дивиться
   * (від стіни). Зсув — K.pity.tear (px у масштабі слизака); прозора, коли слизак невидимий (потяг, невидимість).
   */
  stepPityTear() {
    const scene = this.scene;
    const p = scene.player;
    const T = BALANCE.plaksiyLoot.pity.tear;
    if (!this.pityTear) {
      const g = scene.add.graphics();
      g.fillStyle(0x7ec8ff, 1).fillCircle(0, 2, 3).fillTriangle(-3, 2, 3, 2, 0, -4);
      g.fillStyle(0xffffff, 0.9).fillRect(-1, 0, 1, 2);
      this.pityTear = g;
    }
    const dir = p.flipX ? -1 : 1;
    const k = p.scaleX || 1;
    this.pityTear.setPosition(p.x + dir * T.dx * k, p.y + T.dy * k).setScale(k).setDepth(p.depth + 0.5).setAlpha(p.alpha).setVisible(p.visible);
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
    const scene = this.scene;
    const K = BALANCE.plaksiyLoot.crown;
    const p = scene.player;
    const offset = (this.crownCasts % 2) * (Math.PI / K.count);
    this.crownCasts += 1;
    for (const a of crownAngles(K.count, offset)) {
      const shot = new Projectile(scene, p.x, p.y, 'hellBall', { damage: K.damage, fx: null, src: 'crown' }).setScale(0.7).setTint(CROWN_TINT);
      scene.playerProjectiles.add(shot);
      shot.launch(p.x + Math.cos(a), p.y + Math.sin(a), K.speed);
    }
    sfx('fireball');
  }

  /** «Плаксива вдячність»: увесь досвід × xpMul. */
  xpMul(_from) {
    return this.has('pity') ? BALANCE.plaksiyLoot.pity.xpMul : 1;
  }

  /**
   * «Хусточка»: на останньому житті (без кожуха) уся шкода гравця × damageMul. «Милосердя»: удар, після якого лишилось би
   * менше порога, множиться так, щоб убити (без повторного takeHit). Статистика: такий удар зараховується зброї, що вдарила.
   */
  damageMul(enemy, damage, _src) {
    const hanky = this.has('hanky') && hankyActive(this.scene.health.lives, this.scene.armor?.on) ? BALANCE.plaksiyLoot.hanky.damageMul : 1;
    return this.has('mercy') ? mercyMul(enemy, damage, hanky, BALANCE.plaksiyLoot.mercy) : hanky;
  }
}
