// Трофеї-5: ефекти нових карток шкодька (elfHelper, ribbon, bell). Хуки — game/loot/LootPart.js; числа — config/balanceLootShkodko.js.
import { BALANCE } from '../../config/balance.js';
import { animKey } from '../../art/sprites/index.js';
import { L } from '../../i18n/index.js';
import { xpToNext } from '../../systems/Progression.js';
import { elfBounceTarget, ribbonReady, ribbonXp } from '../../systems/ShkodkoLoot.js';
import { stepTicker } from '../../systems/Ticker.js';
import LootPart from './LootPart.js';

const ELF_TINT = 0x9be86a; // друг, а не ворог: зелений ельф, менший за ворожого
const CANDY_TINT = 0xb4ff8a;

export default class ShkodkoLootFx extends LootPart {
  constructor(scene) {
    super(scene);
    this.elf = null; // «Ельф-підмайстер»: спрайт-помічник біля слизака
    this.elfTick = null;
    this.elfBouncing = false; // відскок сам б'є з src 'elf' — не даємо йому відскочити вдруге
    this.ribbonAt = null; // коли востаннє спрацювала «Стрічка-пастка»
  }

  onLoot(id) {
    const scene = this.scene;
    if (id === 'elfHelper' && !this.elf) {
      this.elf = scene.add.sprite(scene.player.x, scene.player.y, 'elf', 'elf').setScale(0.5).setTint(ELF_TINT).setDepth(scene.player.depth + 1);
      this.elf.play(animKey('elf', 'run'));
    }
  }

  step() {
    const scene = this.scene;
    if (this.elf && this.has('elfHelper')) {
      const p = scene.player;
      const E = BALANCE.shkodkoLoot.elfHelper;
      this.elf.setPosition(p.x + (p.side === 'left' ? 30 : -30), p.y - 20).setFlipX(p.side !== 'left');
      const r = stepTicker(this.elfTick, scene.nowMs, E.everyMs);
      this.elfTick = r.state;
      // цукерка летить у найближчого ворога; відскок — в onEnemyHit
      if (r.count) scene.loot.lootShot(this.elf, E.damage, E.speed, 'candy', { src: 'elf', tint: CANDY_TINT });
    }
  }

  onEnemyHit(enemy, src, nowMs) {
    if (src !== 'elf' || this.elfBouncing || !this.has('elfHelper')) return;
    const E = BALANCE.shkodkoLoot.elfHelper;
    const next = elfBounceTarget(enemy, this.scene.visibleEnemies(), E.bouncePx);
    if (!next) return;
    this.elfBouncing = true;
    try {
      next.takeHit(E.damage * E.bounceMul, null, nowMs, 'elf'); // миттєвий удар по сусіду
    } finally {
      this.elfBouncing = false; // виняток у takeHit не вимикає відскок назавжди
    }
    this.flash(enemy, next);
  }

  /** Косметика відскоку: цукерка-слід між двома ворогами. */
  flash(a, b) {
    const scene = this.scene;
    const line = scene.add.line(0, 0, a.x, a.y, b.x, b.y, 0xff7a8a, 0.9).setOrigin(0, 0).setLineWidth(3).setDepth(scene.player.depth + 1);
    scene.tweens.add({ targets: line, alpha: 0, duration: 220, onComplete: () => line.destroy() });
  }

  onHurt(_src) {
    if (!this.has('ribbon')) return;
    const scene = this.scene;
    const R = BALANCE.shkodkoLoot.ribbon;
    // бомби в найближчих; цілей немає — кулдаун не витрачається
    if (ribbonReady(this.ribbonAt, scene.nowMs, R.cdMs) && scene.loot.throwFriendlyBombs(R.bombs)) this.ribbonAt = scene.nowMs;
    const xp = ribbonXp(xpToNext(scene.progression.level));
    scene.floatText(L(`+${xp} досвіду`, `+${xp} XP`), '#b4e06a');
    scene.gainXp(xp, false, 'loot'); // останнім: новий рівень ставить гру на паузу
  }
}
