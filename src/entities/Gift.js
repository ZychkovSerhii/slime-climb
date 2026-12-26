import * as Phaser from 'phaser';
import { BALANCE } from '../config/balance.js';

/**
 * Подарунок: їде разом зі світом посеред коридору; дотик слизака — бонус (група pickups). cfg — giftConfig біому
 * (спрайт і ваги бонусу; фідбек-14 етап 3); без cfg — зимовий (подарунковий дощ Шкодька).
 */
export default class Gift extends Phaser.Physics.Arcade.Image {
  constructor(scene, x, y, cfg = null) {
    super(scene, x, y, cfg?.sprite ?? 'gift');
    this.weights = cfg?.weights ?? null;
    this.xpRange = cfg?.xpRange; // патч 2026-12-26: зимовий подарунок — випадкова частка рівня
    scene.add.existing(this);
    this.setScale(BALANCE.giftScale);
    this.scrollsWithWorld = true;
    // ледь гойдається, щоб око чіплялось
    scene.tweens.add({ targets: this, angle: { from: -8, to: 8 }, duration: 600, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  }
}
