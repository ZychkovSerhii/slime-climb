// Трофеї-5: ефекти нових карток Мерця-Велетня (secondHeart, rot, stench, boneArmor). Хуки — game/loot/LootPart.js; числа — config/balanceLootZombie.js.
import { BALANCE } from '../../config/balance.js';
import LootPart from './LootPart.js';
import { heal } from '../../systems/Health.js';
import { maxLivesFor } from '../../systems/Skills.js';
import { stepTicker } from '../../systems/ShkodkoLoot.js';
import { boneArmorBonus, canRevive, reviveHealth, rotMul, rotUntilFor, stenchDamage, stenchTargets } from '../../systems/ZombieLoot.js';

export default class ZombieLootFx extends LootPart {
  constructor(scene) {
    super(scene);
    this.heartUsed = false; // «Друге серце» — раз за забіг
    this.stenchTick = null; // «Сморід»: таймер (stepTicker)
    this.stenchAura = null; // «Сморід»: коло довкола слизака
  }

  /** «Кістяний панцир»: нове серце понад стелю і одразу +heal. Далі GameScene.applyPicked враховує бонус через boneArmorBonus. */
  onLoot(id) {
    if (id !== 'boneArmor') return;
    const s = this.scene;
    s.maxLives = maxLivesFor(s.progression.picks.extraLife, boneArmorBonus(s.progression.relics));
    s.health = heal(s.health, BALANCE.zombieLoot.boneArmor.heal, s.maxLives);
  }

  /** «Друге серце»: смертельний удар лишає 1 життя і невразливість (sfx/блимання робить hurtPlayer далі). */
  revive() {
    if (!canRevive(this.has('secondHeart'), this.heartUsed)) return false;
    this.heartUsed = true;
    const s = this.scene;
    s.health = reviveHealth(s.health, s.nowMs);
    s.events.emit('hud:banner', { text: 'Друге серце!', ms: 1300 });
    return true;
  }

  /** «Гниль»: влучання ставить на ворога таймер гнилі (свій rotUntil; не плутати з отрутою venom). */
  onEnemyHit(enemy, _src, nowMs) {
    if (this.has('rot')) enemy.rotUntil = rotUntilFor(nowMs);
  }

  /** «Гниль»: гнилий ворог отримує більше шкоди; один множник, не складається. */
  damageMul(enemy) {
    return this.has('rot') ? rotMul(enemy.rotUntil, this.scene.nowMs, enemy.isBoss) : 1;
  }

  /** «Сморід»: аура рухається зі слизаком, раз на tickMs б'є всіх живих видимих у радіусі. */
  step() {
    if (!this.has('stench')) return;
    const s = this.scene;
    const K = BALANCE.zombieLoot.stench;
    if (!this.stenchAura) {
      this.stenchAura = s.add.circle(s.player.x, s.player.y, K.radiusPx, 0x6bbf3a, 0.1).setStrokeStyle(2, 0x8bd44a, 0.3);
      s.tweens.add({ targets: this.stenchAura, alpha: { from: 1, to: 0.55 }, duration: 700, yoyo: true, repeat: -1 });
    }
    this.stenchAura.setPosition(s.player.x, s.player.y).setDepth(s.player.depth - 1);
    const r = stepTicker(this.stenchTick, s.nowMs, K.tickMs);
    this.stenchTick = r.state;
    if (!r.count) return;
    for (const t of stenchTargets(s.visibleEnemies(), s.player.x, s.player.y, K.radiusPx)) {
      if (t.active && t.hp > 0) t.takeHit(stenchDamage(t.isBoss), null, s.nowMs, 'stench'); // урок 6: перевірка перед кожним ударом
    }
  }
}
