import { mayShoot } from '../game/FireRule.js';
import { BALANCE } from '../config/balance.js';
import Enemy from './Enemy.js';
import PlantBullet from './PlantBullet.js';
import { animKey } from '../art/sprites/index.js';
import { plantMayFire } from '../systems/Targeting.js';

const CFG = BALANCE.enemies.plant;
const WINDUP_TINT = 0xfff07a;

/**
 * Рослина: сидить на стіні, їде разом зі світом і стріляє кулею в гравця.
 * Фідбек-2:
 * - стріляє лише коли на екрані і вище за гравця на minAbovePx — траєкторія крута, від кулі рятує стрибок
 *   (раніше квітка на рівні гравця з протилежної стіни стріляла горизонтально — стрибок летів прямо в кулю);
 * - перед пострілом windupMs блимає жовтим (попередження);
 * - таймер іде лише на екрані: перший постріл — firstShotMs після появи, далі раз на fireMs.
 */
export default class Plant extends Enemy {
  /** y — центр на стіні (за замовчуванням над верхнім краєм екрана). */
  constructor(scene, side, y) {
    const { width } = scene.scale;
    const tex = scene.textures.getFrame('plant');
    const x = side === 'left' ? BALANCE.wallWidth + tex.width / 2 : width - BALANCE.wallWidth - tex.width / 2;
    super(scene, x, y ?? -tex.height / 2, 'plant', 'plant');
    this.side = side;
    this.scrollsWithWorld = true;
    if (side === 'right') this.setFlipX(true);
    this.nextFireAt = null; // заведеться, коли квітка з'явиться на екрані
    this.windupAt = null;
  }

  preUpdate(time, delta) {
    super.preUpdate(time, delta);
    if (!this.body) return;
    const scene = this.scene;
    const now = scene.nowMs; // час гри стоїть на паузі — квітка не «накопичує» постріли
    const mul = Math.max(this.speedMul(now), 0.25); // приклеєна павутиною — не «замерзає» назавжди
    const may = this.isOnScreen() && plantMayFire(this.y, scene.player.y);
    if (!may) {
      if (this.windupAt !== null) this.cancelWindup();
      if (this.nextFireAt !== null) this.nextFireAt = Math.max(this.nextFireAt, now + CFG.firstShotMs / mul);
      return;
    }
    if (this.nextFireAt === null) this.nextFireAt = now + CFG.firstShotMs / mul;
    if (this.windupAt === null) {
      if (now < this.nextFireAt - CFG.windupMs) return;
      this.windupAt = now;
      this.setTint(WINDUP_TINT);
      this.windupTween = scene.tweens.add({ targets: this, scaleX: 1.15, scaleY: 0.9, duration: CFG.windupMs / 2, yoyo: true });
      return;
    }
    if (now < this.nextFireAt) return;
    if (!mayShoot(scene, this)) {
      this.nextFireAt = now + BALANCE.enemyFire.holdMs; // фідбек-14 етап 3: чужий снаряд уже летить у гравця
      return;
    }
    this.cancelWindup();
    this.nextFireAt = now + CFG.fireMs / mul;
    this.play(animKey('plant', 'shoot'));
    this.chain(animKey('plant', 'idle'));
    // посилена (коло 1+, етап 10): віяло з fan куль через spreadDeg
    const fan = this.trait?.fan ?? 1;
    const spread = ((this.trait?.spreadDeg ?? 0) * Math.PI) / 180;
    const aim = Math.atan2(scene.player.y - this.y, scene.player.x - this.x);
    for (let i = 0; i < fan; i++) {
      const a = aim + (i - (fan - 1) / 2) * spread;
      const bullet = new PlantBullet(scene, this.x, this.y);
      bullet.owner = this;
      scene.enemyProjectiles.add(bullet);
      bullet.launch(this.x + Math.cos(a) * 100, this.y + Math.sin(a) * 100, CFG.bulletSpeed);
    }
  }

  cancelWindup() {
    this.windupAt = null;
    this.windupTween?.stop();
    this.setScale(1);
    this.tintedSlow = undefined; // відтінок перерахує Enemy
    this.clearTint();
  }
}
