import { BALANCE } from '../config/balance.js';
import { frameOf } from '../art/sprites/index.js';
import { fxRand } from '../systems/Rng.js';

const HIT_MS = BALANCE.zombie.strike.hitMs;
const FALL_MS = 130; // рука влітає в кадр в останні мс попередження — тінь до того така сама, як була
const LEAVE_MS = 220; // після удару тягнеться назад угору (уже не б'є)
const FALL_PX = 420;
const SCALE = 2.6; // спрайт 96×160 → 250×416: трохи більше за смугу удару (wPx × hPx)
const DUST = 0xb9a987;
const CRACK = 0x0b1610;

/**
 * Рука Мерця-Велетня (лише вигляд; шкоду рахує ZombieBoss за strikeZone): падає згори долонею на стіну, розплющується,
 * летять пил і тріщини, потім піднімається. Великий палець — у бік коридору. Сама себе прибирає.
 */
export default class ZombieHand {
  constructor(scene, zone, hitAt) {
    this.scene = scene;
    this.zone = zone;
    this.hitAt = hitAt;
    this.landed = false;
    // долоня має накрити слизака, що сидить на стіні, тож центр руки ближче до стіни, ніж центр смуги
    this.x = zone.side === 'left' ? zone.x + zone.w * 0.32 : zone.x + zone.w * 0.68;
    this.y = zone.y + zone.h / 2 - 30;
    this.cracks = scene.add.graphics().setDepth(4);
    this.img = scene.add.image(this.x, -1000, 'zombieHand', frameOf('zombieHand', 'air')).setDepth(6).setFlipX(zone.side === 'left').setVisible(false);
  }

  /** Крок; false — рука вже пішла, об'єкт прибрано. */
  update(now) {
    const t = now - this.hitAt;
    if (t < -FALL_MS) return true;
    if (t >= HIT_MS + LEAVE_MS) {
      this.destroy();
      return false;
    }
    this.img.setVisible(true);
    if (t < 0) {
      const k = 1 + t / FALL_MS; // 0 → 1
      this.img.setPosition(this.x, this.y - FALL_PX * (1 - k * k)).setScale(SCALE * (1.12 - 0.12 * k)).setAlpha(Math.min(k * 3, 1));
      return true;
    }
    if (!this.landed) this.land();
    if (t < HIT_MS) {
      // розплющилась об стіну й пружинить назад
      const k = Math.max(1 - t / 140, 0);
      this.img.setPosition(this.x, this.y + 14 * k).setScale(SCALE * (1 + 0.12 * k), SCALE * (1 - 0.1 * k)).setAlpha(1);
      return true;
    }
    const k = (t - HIT_MS) / LEAVE_MS;
    this.img.setFrame(frameOf('zombieHand', 'air')).setPosition(this.x, this.y - FALL_PX * 0.6 * k * k).setScale(SCALE).setAlpha(1 - k);
    this.cracks.setAlpha(1 - k);
    return true;
  }

  /** Мить удару: розчепірені пальці, тріщини з-під долоні, пил в обидва боки (косметика — fxRand). */
  land() {
    this.landed = true;
    this.img.setFrame(frameOf('zombieHand', 'slam'));
    const scene = this.scene;
    const cy = this.y + 40;
    for (let i = 0; i < 9; i++) {
      let [x, y, a] = [this.x, cy, (i / 9) * Math.PI * 2 + fxRand() * 0.4];
      this.cracks.lineStyle(5, CRACK, 0.75).beginPath().moveTo(x, y);
      for (let k = 0; k < 4; k++) {
        a += (fxRand() - 0.5) * 0.9;
        x += Math.cos(a) * (38 + fxRand() * 16);
        y += Math.sin(a) * (38 + fxRand() * 16);
        this.cracks.lineTo(x, y);
      }
      this.cracks.strokePath();
    }
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const puff = scene.add.circle(this.x + Math.cos(a) * 80, cy + Math.sin(a) * 100, 9 + fxRand() * 9, DUST, 0.65).setDepth(5);
      scene.tweens.add({ targets: puff, x: puff.x + Math.cos(a) * 70, y: puff.y + Math.sin(a) * 60 - 20, scale: 1.9, alpha: 0, duration: 380 + fxRand() * 160, ease: 'Quad.easeOut', onComplete: () => puff.destroy() });
    }
  }

  destroy() {
    this.img?.destroy();
    this.cracks?.destroy();
    this.img = null;
    this.cracks = null;
  }
}
