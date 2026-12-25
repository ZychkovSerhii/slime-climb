import * as Phaser from 'phaser';
import { BALANCE } from '../config/balance.js';
import Enemy from './Enemy.js';
import { animKey } from '../art/sprites/index.js';
import { rand } from '../systems/Rng.js';
import { santaDrop, santaDropCount } from '../systems/SantaGifts.js';
import Gift from './Gift.js';

const CFG = BALANCE.enemies.santa;

/**
 * Санта (зима, рідкісний): пролітає поперек екрана на висоті y, гравця не б'є (harmless).
 * Дорогою кидає 2–5 подарунків (патч 2026-12-25): вони їдуть униз зі світом, як звичайні.
 * Вилетів за бічний край — з'являється з іншого (wraps разів), далі зникає. Збити — Кроки й рівень.
 */
export default class Santa extends Enemy {
  constructor(scene) {
    const { width } = scene.scale;
    const tex = scene.textures.getFrame('santa');
    const fromLeft = rand() < 0.5;
    super(scene, fromLeft ? -tex.width / 2 : width + tex.width / 2, CFG.y, 'santa', 'santa');
    this.scrollsWithWorld = false;
    this.harmless = true;
    this.vx = fromLeft ? 1 : -1;
    this.setFlipX(!fromLeft);
    this.play(animKey('santa', 'fly'));
    this.dropsLeft = santaDropCount(rand);
    this.nextDropAt = scene.nowMs + CFG.drops.firstMs;
  }

  preUpdate(time, delta) {
    super.preUpdate(time, delta);
    if (!this.body) return;
    this.body.setVelocity(this.vx * CFG.speed * this.speedMul(this.scene.nowMs), 0);
    if (this.wrapEdges('x')) this.stepDrops();
  }

  /** Подарунок падає лише над коридором між стінами — інакше його не дістати. */
  stepDrops() {
    const scene = this.scene;
    if (this.dropsLeft <= 0 || scene.nowMs < this.nextDropAt) return;
    const pad = BALANCE.wallWidth + 60;
    if (this.x < pad || this.x > scene.scale.width - pad) return;
    this.dropsLeft -= 1;
    this.nextDropAt = scene.nowMs + CFG.drops.everyMs;
    const gift = new Gift(scene, this.x, this.y + this.displayHeight / 2);
    gift.santa = santaDrop(rand);
    scene.pickups.add(gift);
  }
}
