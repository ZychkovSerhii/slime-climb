import * as Phaser from 'phaser';
import { BALANCE } from '../config/balance.js';
import { lavaPulse } from '../systems/Hell.js';
import { animKey } from '../art/sprites/index.js';
import { rand } from '../systems/Rng.js';

const L = BALANCE.hell.lava;
const H = BALANCE.spikeHeight;

/**
 * Лава, що пульсує (біом 6): замість шипа, на внутрішньому краї стіни, їде зі світом (група hazards).
 * Малюнок виступає на visualPx (вище за шип, ТЗ), а хітбокс — квадрат шипа spikeHeight біля стіни: правила проміжків
 * SpikePlanner лишаються чесними. Пульсує лише сяйво позаду (окреме зображення), тож хітбокс не «дихає».
 * burns — дотик підпалює слизака (лише вигляд, HellDirector.burn).
 */
export default class LavaPulse extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, side, y) {
    const x = side === 'left' ? BALANCE.wallWidth + L.visualPx / 2 : scene.scale.width - BALANCE.wallWidth - L.visualPx / 2;
    super(scene, x, y, 'lavaPulse');
    this.side = side;
    this.burns = true;
    this.type = 'hellLava';
    scene.add.existing(this);
    this.setDisplaySize(L.visualPx, H);
    if (side === 'right') this.setFlipX(true);
    this.play(animKey('lavaPulse', 'bubble'));
    this.phase = rand() * Math.PI * 2;
    this.glow = scene.add.image(x, y, 'lavaPulse').setAlpha(0.35).setTint(0xff5a1a).setFlipX(side === 'right').setDepth(this.depth - 0.01);
    this.fitBody();
  }

  /** Хітбокс — квадрат spikeHeight від стіни (у координатах текстури, до масштабу). */
  fitBody() {
    if (!this.body) return;
    const sx = this.scaleX;
    const w = H / sx;
    this.body.setSize(w, this.height, false);
    this.body.setOffset(this.side === 'left' ? 0 : this.width - w, 0);
  }

  preUpdate(time, delta) {
    super.preUpdate(time, delta);
    if (!this.glow) return;
    const k = lavaPulse(this.scene.nowMs ?? time, this.phase);
    // сяйво росте від стіни: зсув центру на половину приросту
    const grow = (k - 1) * L.visualPx * 0.5;
    const dir = this.side === 'left' ? 1 : -1;
    this.glow.setPosition(this.x + dir * grow, this.y).setDisplaySize(L.visualPx * k, H * k).setAlpha(0.2 + 0.3 * (k - L.pulseMin) / (L.pulseMax - L.pulseMin));
  }

  /** Перед босом лава плавно зникає (fadeOut вимикає preUpdate) — сяйво ховаємо одразу, щоб не висіло на місці. */
  setActive(on) {
    this.glow?.setVisible(on);
    return super.setActive(on);
  }

  destroy(fromScene) {
    this.glow?.destroy();
    this.glow = null;
    super.destroy(fromScene);
  }
}
