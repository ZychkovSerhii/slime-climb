import * as Phaser from 'phaser';
import { fitScale } from '../systems/BossIntro.js';
import { deathLines } from '../systems/KillerName.js';
import { textStyle } from './ui.js';

const HOLD_MS = 1200; // [Claude] встигнути прочитати ім'я, але не гальмувати «ще раз»
const VEIL = 0.5;
const BLINK_MS = 110;
const TEXT_Y = 0.36; // частка висоти: вище слизака
const NEAR_PX = 170; // убивця за написом — напис переїжджає вгору

/**
 * Пауза смерті (огляд 2026-12-22): гра завмерла (game/endRun), убивця блимає білим поверх затемнення, напис
 * «Тебе вбив: …», через HOLD_MS — GAME OVER. Годинник свій, бо таймери й твіни сцени Game стоять.
 * data: { name, killer: { x, y, key, frame, scaleX, scaleY, rotation, flipX, flipY } | null, next — дані для GameOver }.
 */
export default class DeathScene extends Phaser.Scene {
  constructor() {
    super('Death');
  }

  create({ name, killer, next }) {
    const { width, height } = this.scale;
    this.next = next;
    this.finished = false;
    this.openedAt = this.game.loop.time;
    const veil = this.add.rectangle(0, 0, width, height, 0x000000).setOrigin(0).setAlpha(0);
    this.tweens.add({ targets: veil, alpha: VEIL, duration: 150 });
    if (killer) this.showKiller(killer);

    const y = height * (killer && Math.abs(killer.y - height * TEXT_Y) < NEAR_PX ? 0.16 : TEXT_Y);
    const lines = deathLines(name);
    const line = (dy, text, size, color) => {
      const t = this.add.text(width / 2, y + dy, text, { ...textStyle(size, color), stroke: '#000000', strokeThickness: 8 }).setOrigin(0.5);
      const fit = fitScale(t.width, width * 0.9);
      this.tweens.add({ targets: t.setScale(fit * 0.7), scale: fit, duration: 180, ease: 'Back.easeOut' });
    };
    line(-34, lines.label, 44, '#ffffff');
    if (lines.name) line(34, lines.name, 64, '#ff8a7a');
  }

  /** Реальний час, як у BossIntroScene: таймер сцени при низькому fps розтягнув би паузу в кілька разів. */
  update(time) {
    if (time - this.openedAt >= HOLD_MS) this.finish();
  }

  /** Копія вбивці поверх затемнення: справжній міг уже зникнути (снаряд, ліхтарик). */
  showKiller(k) {
    const img = this.add.image(k.x, k.y, k.key, k.frame).setScale(k.scaleX, k.scaleY).setRotation(k.rotation).setFlip(k.flipX, k.flipY);
    let white = false;
    this.time.addEvent({
      delay: BLINK_MS, repeat: 5, callback: () => {
        white = !white;
        if (white) img.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);
        else img.clearTint().setTintMode(Phaser.TintModes.MULTIPLY);
      },
    });
    const ring = this.add.circle(k.x, k.y, Math.min(Math.max(img.displayWidth, img.displayHeight) * 0.75, 170)).setStrokeStyle(5, 0xffffff, 0.9).setScale(1.8);
    this.tweens.add({ targets: ring, scale: 1, duration: 260, ease: 'Cubic.easeOut' });
  }

  /** GAME OVER: сам через HOLD_MS або одразу, якщо застосунок згорнули (PauseController.openOverlay). */
  finish() {
    if (this.finished) return;
    this.finished = true;
    this.anims.resumeAll(); // спільні для всієї гри; завмерли в endRun
    for (const key of ['Hud', 'Game']) this.scene.stop(key);
    this.scene.start('GameOver', this.next);
  }
}
