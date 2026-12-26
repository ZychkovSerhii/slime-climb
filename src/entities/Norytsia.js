import { BALANCE } from '../config/balance.js';
import { norytsiaBites, norytsiaSpot } from '../systems/Grass.js';
import { animKey, frameOf } from '../art/sprites/index.js';
import { fxRand, rand } from '../systems/Rng.js';
import Enemy from './Enemy.js';

const CFG = BALANCE.enemies.norytsia;
const DUST = 0x7a5530;
const HIDE_MS = 250; // [Claude] контент-18: коротке «пірнання» між виринаннями

/**
 * Нориця (біом 5, контент-18): кріт. Норить на стіні гравця, ВИЩЕ за нього (Grass.norytsiaSpot).
 * Стадії: warn (warnMs — земля тремтить, купка землі, не шкодить і невразлива) → up (upMs — виринає й кусає дотиком,
 * лише тут шкодить: Grass.norytsiaBites) → hide (ховається). Посилена (коло 1+): виринає traits.norytsia.emerges разів
 * (кожен раз — нова нора на тій самій стіні, над гравцем), далі зникає. Нора їде зі світом (scrollsWithWorld), спавн вище за гравця розрахований так, щоб у стадії up вона була на його висоті.
 */
export default class Norytsia extends Enemy {
  constructor(scene) {
    const tex = scene.textures.getFrame('norytsia');
    super(scene, 0, 0, 'norytsia', 'norytsia');
    this.norytsia = true;
    this.scrollsWithWorld = true; // нора їде зі світом: так вона доходить до висоти гравця
    this.setScale(CFG.scale);
    this.halfW = (tex.width * CFG.scale) / 2;
    this.emergesLeft = this.trait?.emerges ?? 1;
    this.stage = 'hide';
    this.stageAt = scene.nowMs;
    this.nextDustAt = 0;
    this.dig(); // перша нора одразу
  }

  spawned() {
    this.body.setVelocity(0, 0);
  }

  /** Нова нора: стіна гравця, вище за нього; стадія warn. */
  dig() {
    const scene = this.scene;
    const p = scene.player;
    const spot = norytsiaSpot(p.y, p.side, rand, scene.currentScroll);
    this.side = spot.side;
    this.setPosition(this.homeX(), spot.y);
    this.setFlipX(spot.side === 'right');
    this.anims.stop();
    this.setFrame(frameOf('norytsia', 'dig'));
    this.invulnerable = true; // купка землі — не ціль
    this.harmless = true;
    this.setStage('warn');
  }

  /** X біля стіни; рахуємо щоразу, тож зміна розміру вікна (relayout) його не збиває. */
  homeX() {
    const w = this.scene.scale.width;
    return this.side === 'left' ? BALANCE.wallWidth + this.halfW : w - BALANCE.wallWidth - this.halfW;
  }

  setStage(stage) {
    this.stage = stage;
    this.stageAt = this.scene.nowMs;
  }

  preUpdate(time, delta) {
    super.preUpdate(time, delta);
    if (!this.body || !this.active) return;
    const scene = this.scene;
    const now = scene.nowMs;
    const p = scene.player;
    const since = now - this.stageAt;
    this.body.setVelocity(0, 0);
    if (this.stage === 'warn') {
      this.shake(now);
      if (since >= CFG.warnMs) this.emerge();
    } else if (this.stage === 'up') {
      // шкодить лише тут, лише на своїй стіні й не в стрибку
      const same = p.side === this.side && !p.isJumping;
      this.harmless = !norytsiaBites(this.stage, same, p.y - this.y);
      if (since >= CFG.upMs) this.retreat();
    } else if (since >= HIDE_MS) {
      if (this.emergesLeft > 0) this.dig();
      else this.destroy();
    }
  }

  /** Земля тремтить: купка здригається, летять грудки (косметика — fxRand). */
  shake(now) {
    this.x = this.homeX() + (fxRand() - 0.5) * 6;
    if (now < this.nextDustAt) return;
    this.nextDustAt = now + 90;
    const scene = this.scene;
    const clod = scene.add.circle(this.x + (fxRand() - 0.5) * 24, this.y - 6, 3 + fxRand() * 2, DUST, 0.9).setDepth(this.depth + 1);
    scene.tweens.add({ targets: clod, y: clod.y - 20 - fxRand() * 16, alpha: 0, duration: 380, onComplete: () => clod.destroy() });
  }

  emerge() {
    this.emergesLeft -= 1;
    this.x = this.homeX();
    this.invulnerable = false;
    this.play(animKey('norytsia', 'up'));
    this.setStage('up');
  }

  retreat() {
    this.harmless = true;
    this.invulnerable = true;
    this.anims.stop();
    this.setFrame(frameOf('norytsia', 'dig'));
    this.setStage('hide');
  }
}
