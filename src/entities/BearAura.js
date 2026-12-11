import { BALANCE } from '../config/balance.js';
import Enemy from './Enemy.js';
import { biomeInLoop, bossPartHp } from '../systems/Cycle.js';


/**
 * Аура ричання білого ведмедя (етап 10, §10.2): коло з власним HP (aura.hp × множник біому; з 2-го кола — частка ведмедя) довкола ведмедя.
 * Поки ціла, ведмідь невразливий — кулі б'ють у неї. Дотик сповільнює гравця (onTouch → GameScene.roarPlayer), не шкодить.
 * Зникає, коли розбита або через aura.ms. Тіло — коло radiusPx; спрайт-носій невидимий, коло малює Graphics.
 */
export default class BearAura extends Enemy {
  constructor(scene, bear) {
    super(scene, bear.x, bear.y, 'traitStar', 'bearAura');
    this.bear = bear;
    const A = bear.cfg?.aura ?? BALANCE.bearBoss.aura; // фідбек-13: у Вулканічного ведмедя своя аура
    this.A = A;
    // фідбек-17: HP аури — та сама частка від ведмедя, що й на 1-му колі (ведмідь з 2-го кола — за таблицею)
    this.hp = bossPartHp(A.hp * BALANCE.scaling.biomeHpMul ** biomeInLoop(this.biomeIdx), scene.loop ?? 0, bear.cfg?.hp ?? BALANCE.bearBoss.hp, bear.type);
    this.maxHp = this.hp;
    this.scrollsWithWorld = false;
    this.harmless = true;
    this.bossMinion = true;
    this.setAlpha(0);
    this.until = scene.nowMs + A.ms;
    this.ring = scene.add.graphics().setDepth(this.depth + 1);
  }

  spawned() {
    const r = this.A.radiusPx;
    this.body.setCircle(r, this.width / 2 - r, this.height / 2 - r);
    this.body.setVelocity(0, 0);
  }

  /** Дотик гравця: сповільнення, як колишнє ричання. */
  onTouch() {
    this.scene.roarPlayer();
  }

  /** Зірочка посилених аурі не потрібна; HP аури в смузі боса не показуємо. */
  preUpdate(time, delta) {
    super.preUpdate(time, delta);
    if (!this.body) return;
    if (!this.bear.active || this.scene.nowMs >= this.until) {
      this.destroy();
      return;
    }
    this.setPosition(this.bear.x, this.bear.y);
    this.body.setVelocity(0, 0);
    const k = Math.max(this.hp, 0) / this.maxHp;
    const { color = 0xcfe8ff, radiusPx } = this.A;
    this.ring.clear();
    this.ring.fillStyle(color, 0.08 + 0.12 * k).fillCircle(this.x, this.y, radiusPx);
    this.ring.lineStyle(4, color, 0.3 + 0.5 * k).strokeCircle(this.x, this.y, radiusPx);
  }

  destroy(fromScene) {
    this.ring?.destroy();
    this.ring = null;
    const bear = this.bear;
    super.destroy(fromScene);
    bear?.onAuraGone?.();
  }
}
