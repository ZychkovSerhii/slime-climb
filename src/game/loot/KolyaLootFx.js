// Трофеї-5: ефекти нових карток Колі (shell, spear, hatch). Хуки — game/loot/LootPart.js; числа — config/balanceLootKolya.js.
import LootPart from './LootPart.js';
import { BALANCE } from '../../config/balance.js';
import { stepTicker } from '../../systems/ShkodkoLoot.js';
import { hatchAllowed, hatchRolls, hatchTarget, isEnemyShot, shellAbsorb, shellReady, spearVictims } from '../../systems/KolyaLoot.js';
import { rand } from '../../systems/Rng.js';

const SPEAR_COLOR = 0x9ccf4a;
const HATCH_TINT = 0xd9e87a;

export default class KolyaLootFx extends LootPart {
  constructor(scene) {
    super(scene);
    this.shellState = null; // null — заряджена; { readyAt } — перезаряджається
    this.shellRing = null;
    this.spearTick = null;
  }

  onLoot(id) {
    if (id === 'shell') this.shellState = null; // щойно взята — одразу заряджена
  }

  step() {
    this.stepShell();
    this.stepSpear();
  }

  // ---------- «Мушля Колі» ----------

  /** Індикатор: коло біля слизака видно, лише коли мушля заряджена. */
  stepShell() {
    const scene = this.scene;
    if (!this.has('shell')) return;
    const ready = shellReady(this.shellState, scene.nowMs);
    if (!this.shellRing) {
      this.shellRing = scene.add.circle(0, 0, 9, 0xf7e3c2, 0.9).setStrokeStyle(2, 0xd98fa0, 1);
    }
    const p = scene.player;
    this.shellRing.setPosition(p.x + (p.side === 'left' ? -18 : 18), p.y - 24).setDepth(p.depth + 1).setVisible(ready);
  }

  blockHit(src) {
    if (!this.has('shell') || !isEnemyShot(src)) return false;
    const scene = this.scene;
    if (!shellReady(this.shellState, scene.nowMs)) return false;
    this.shellState = shellAbsorb(this.shellState, scene.nowMs, BALANCE.kolyaLoot.shell.rechargeMs);
    // залп: інші снаряди того ж кадру не знімають життя одразу після поглинання
    scene.health = { ...scene.health, invulnerableUntil: Math.max(scene.health.invulnerableUntil, scene.nowMs + BALANCE.kolyaLoot.shell.shellInvulnMs) };
    // снаряд уже знищено в overlap (GameScene); лишається спалах і напис
    const p = scene.player;
    const flash = scene.add.circle(p.x, p.y, 30, 0xf7e3c2, 0.5).setStrokeStyle(3, 0xd98fa0, 0.9).setDepth(p.depth + 1);
    scene.tweens.add({ targets: flash, alpha: 0, scale: 1.6, duration: 350, onComplete: () => flash.destroy() });
    scene.floatText('Мушля!', '#f7c8d4');
    return true;
  }

  // ---------- «Бамбуковий спис» ----------

  stepSpear() {
    if (!this.has('spear')) return;
    const scene = this.scene;
    const C = BALANCE.kolyaLoot.spear;
    const r = stepTicker(this.spearTick, scene.nowMs, C.everyMs);
    this.spearTick = r.state;
    if (!r.count) return;
    const p = scene.player;
    // миттєвий проліт: усі живі вороги вище в смузі отримують удар, кожен раз
    for (const e of spearVictims(p, scene.visibleEnemies(), C.widthPx)) {
      if (e.active && e.hp > 0) e.takeHit(C.damage, null, scene.nowMs, 'spear');
    }
    // візуальний спис летить угору зі speed
    const spear = scene.add.rectangle(p.x, p.y - 40, 8, 90, SPEAR_COLOR).setStrokeStyle(2, 0x4d7a1e).setDepth(p.depth + 1);
    scene.tweens.add({ targets: spear, y: -60, duration: ((p.y + 100) / C.speed) * 1000, onComplete: () => spear.destroy() });
  }

  // ---------- «Виводок» ----------

  /** Живі личинки виводку: снаряди гравця з src 'hatch'. */
  hatchAlive() {
    return this.scene.playerProjectiles.getChildren().filter((o) => o.active && o.src === 'hatch').length;
  }

  onEnemyKilled(ev) {
    if (!this.has('hatch')) return;
    const H = BALANCE.kolyaLoot.hatch;
    // прислужників окремо не відсікаємо: ліміт живих личинок тримає ланцюг (рішення Claude)
    if (!hatchRolls(ev, rand, H.chance) || !hatchAllowed(this.hatchAlive(), H.maxAlive)) return;
    const scene = this.scene;
    const target = hatchTarget(ev, scene.visibleEnemies(), ev.obj);
    if (!target) return;
    const larva = scene.loot.lootShot({ x: ev.x, y: ev.y }, H.damage, H.speed, 'larva', { src: 'hatch', tint: HATCH_TINT, target });
    if (larva) larva.setScale(0.5);
  }
}
