// Трофеї-5: ефекти нових карток Колі (shell, spear, hatch). Хуки — game/loot/LootPart.js; числа — config/balanceLootKolya.js.
import LootPart from './LootPart.js';
import { BALANCE } from '../../config/balance.js';
import { isEnemyShot, shellAbsorb, shellReady } from '../../systems/KolyaLoot.js';


export default class KolyaLootFx extends LootPart {
  constructor(scene) {
    super(scene);
    this.shellState = null; // null — заряджена; { readyAt } — перезаряджається
    this.shellRing = null;
  }

  onLoot(id) {
    if (id === 'shell') this.shellState = null; // щойно взята — одразу заряджена
  }

  step() {
    this.stepShell();
  }

  // ---------- «Мушля Колі» ----------

  /** Індикатор: коло біля слизака видно, лише коли мушля заряджена. */
  stepShell() {
    const s = this.scene;
    if (!this.has('shell')) return;
    const ready = shellReady(this.shellState, s.nowMs);
    if (!this.shellRing) {
      this.shellRing = s.add.circle(0, 0, 9, 0xf7e3c2, 0.9).setStrokeStyle(2, 0xd98fa0, 1);
    }
    const p = s.player;
    this.shellRing.setPosition(p.x + (p.side === 'left' ? -18 : 18), p.y - 24).setDepth(p.depth + 1).setVisible(ready);
  }

  blockHit(src) {
    if (!this.has('shell') || !isEnemyShot(src)) return false;
    const s = this.scene;
    if (!shellReady(this.shellState, s.nowMs)) return false;
    this.shellState = shellAbsorb(this.shellState, s.nowMs, BALANCE.kolyaLoot.shell.rechargeMs);
    // снаряд уже знищено в overlap (GameScene); лишається спалах і напис
    const p = s.player;
    const flash = s.add.circle(p.x, p.y, 30, 0xf7e3c2, 0.5).setStrokeStyle(3, 0xd98fa0, 0.9).setDepth(p.depth + 1);
    s.tweens.add({ targets: flash, alpha: 0, scale: 1.6, duration: 350, onComplete: () => flash.destroy() });
    s.floatText('Мушля!', '#f7c8d4');
    return true;
  }
}
