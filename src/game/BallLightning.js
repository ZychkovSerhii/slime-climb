import { BALANCE } from '../config/balance.js';
import { stepTicker } from '../systems/Ticker.js';
import { inRadius } from '../systems/Weapons.js';
import { pickNearest } from '../systems/Targeting.js';
import { sfx } from '../systems/Audio.js';
import { fxRand } from '../systems/Rng.js';
import LightningBolt from '../entities/LightningBolt.js';

const A = BALANCE.weaponUpgrades.lightning;
const CORE = 0xffffff;
const GLOW = 0x6fa4c8;

/**
 * «Кульова блискавка» (жезл з ballAt, патч 2026-12-26b): куля лишається там, де закінчився розряд, ballMs висить на місці
 * й раз на ballTickMs б'є найближчого ворога до ballPx. Не критує й не накладає ефектів — лише добиває те, що поруч.
 */
export default class BallLightning {
  /** combat — звідки брати видимих ворогів; damage — шкода одного удару кулі. */
  constructor(scene, combat, { x, y }, damage) {
    this.scene = scene;
    this.combat = combat;
    this.damage = damage;
    this.pos = { x, y };
    this.until = scene.nowMs + A.ballMs;
    this.tick = stepTicker(null, scene.nowMs, A.ballTickMs).state;
    this.g = scene.add.graphics().setDepth(29).setPosition(x, y);
  }

  /** Крок; false — згасла. */
  step() {
    const now = this.scene.nowMs;
    // удар раніше за згасання: останній тик припадає рівно на кінець ballMs
    const r = stepTicker(this.tick, Math.min(now, this.until), A.ballTickMs);
    this.tick = r.state;
    for (let i = 0; i < r.count; i++) this.zap();
    if (now >= this.until) {
      this.destroy();
      return false;
    }
    this.draw(now);
    return true;
  }

  zap() {
    const scene = this.scene;
    const near = inRadius(this.pos, this.combat.visibleEnemies(), A.ballPx);
    if (!near.length) return;
    const target = pickNearest(this.pos, near);
    new LightningBolt(scene, [this.pos, { x: target.x, y: target.y }]);
    sfx('zap');
    target.takeHit(this.damage, null, scene.nowMs, 'lightning');
  }

  /** Ядро, що пульсує, і три дуги, що щокадру стрибають (косметика — fxRand). */
  draw(now) {
    const g = this.g.clear();
    const left = Math.min((this.until - now) / 250, 1); // під кінець стискається
    const r = (13 + 2.5 * Math.sin(now / 60)) * left;
    g.fillStyle(GLOW, 0.25).fillCircle(0, 0, r * 2.1);
    g.fillStyle(GLOW, 0.7).fillCircle(0, 0, r * 1.25);
    g.fillStyle(CORE, 0.95).fillCircle(0, 0, r * 0.75);
    for (let i = 0; i < 3; i++) {
      const a = fxRand() * Math.PI * 2;
      const [c, d] = [Math.cos(a), Math.sin(a)];
      const j = (fxRand() - 0.5) * 12;
      g.lineStyle(2, CORE, 0.9).beginPath().moveTo(c * r, d * r).lineTo(c * r * 1.7 - d * j, d * r * 1.7 + c * j).lineTo(c * r * 2.4, d * r * 2.4).strokePath();
    }
  }

  destroy() {
    this.g?.destroy();
    this.g = null;
  }
}
