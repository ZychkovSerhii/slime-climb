import * as Phaser from 'phaser';
import { BALANCE } from '../config/balance.js';
import { animKey } from '../art/sprites/index.js';

const P = BALANCE.portal;

/**
 * Портал у пекло (біом 6): рамка посеред проходу, їде зі світом (група HellDirector.portals). Хітбокс — завіса bodyW×bodyH,
 * тож торкаєшся в стрибку через прохід. Фіолетове сяйво позаду пульсує (окреме зображення, хітбокс не міняє).
 */
export default class Portal extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, y) {
    super(scene, scene.scale.width / 2, y, 'portal');
    scene.add.existing(this);
    this.setScale(P.scale).setDepth(-0.5);
    this.play(animKey('portal', 'shimmer'));
    this.glow = scene.add.ellipse(this.x, y, this.displayWidth * 1.6, this.displayHeight * 1.15, 0x9a4ae0, 0.18).setDepth(-0.6);
  }

  /** Після додавання у фізичну групу: хітбокс — лише завіса (у координатах текстури, до масштабу). */
  fitBody() {
    const w = P.bodyW / P.scale;
    const h = P.bodyH / P.scale;
    this.body.setSize(w, h, false);
    this.body.setOffset((this.width - w) / 2, (this.height - h) / 2);
  }

  preUpdate(time, delta) {
    super.preUpdate(time, delta);
    if (!this.glow) return;
    const k = 1 + 0.08 * Math.sin(time / 180);
    this.glow.setPosition(this.x, this.y).setScale(k).setAlpha(0.14 + 0.08 * Math.sin(time / 120));
  }

  destroy(fromScene) {
    this.glow?.destroy();
    this.glow = null;
    super.destroy(fromScene);
  }
}
