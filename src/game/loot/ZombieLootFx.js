// Трофеї-5: ефекти нових карток Мерця-Велетня (secondHeart, rot, stench, boneArmor). Хуки — game/loot/LootPart.js; числа — config/balanceLootZombie.js.
import { BALANCE } from '../../config/balance.js';
import LootPart from './LootPart.js';
import { heal } from '../../systems/Health.js';
import { maxLivesFor } from '../../systems/Skills.js';
import { stepTicker } from '../../systems/Ticker.js';
import { boneArmorBonus, canRevive, reviveHealth, rotMul, rotUntilFor, stenchDamage, stenchTargets } from '../../systems/ZombieLoot.js';
import { L } from '../../i18n/index.js';

export default class ZombieLootFx extends LootPart {
  constructor(scene) {
    super(scene);
    this.heartBiome = null; // «Останній шанс» — biomeIdx, де вже спрацював (раз за біом)
    this.stenchTick = null; // «Сморід»: таймер (stepTicker)
    this.stenchAura = null; // «Сморід»: коло довкола слизака
  }

  /** «Кістяний панцир»: нове серце понад стелю і одразу +heal. Далі GameScene.applyPicked враховує бонус через boneArmorBonus. */
  onLoot(id) {
    if (id !== 'boneArmor') return;
    const sc = this.scene;
    sc.maxLives = maxLivesFor(sc.progression.picks.extraLife, boneArmorBonus(sc.progression.relics));
    sc.health = heal(sc.health, BALANCE.zombieLoot.boneArmor.heal, sc.maxLives);
  }

  /** «Останній шанс»: смертельний удар лишає 1 життя і щит (sfx/блимання робить hurtPlayer далі). Раз за біом. */
  revive() {
    const sc = this.scene;
    if (!canRevive(this.has('secondHeart'), this.heartBiome, sc.biomeIdx)) return false;
    this.heartBiome = sc.biomeIdx;
    sc.health = reviveHealth(sc.health, sc.nowMs);
    sc.showShield?.(BALANCE.zombieLoot.secondHeart.invulnMs);
    sc.events.emit('hud:banner', { text: L('Останній шанс!', 'Last chance!'), ms: 1300 });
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
    const sc = this.scene;
    const K = BALANCE.zombieLoot.stench;
    if (!this.stenchAura) {
      this.stenchAura = sc.add.circle(sc.player.x, sc.player.y, K.radiusPx, 0x6bbf3a, 0.1).setStrokeStyle(2, 0x8bd44a, 0.3);
      sc.tweens.add({ targets: this.stenchAura, alpha: { from: 1, to: 0.55 }, duration: 700, yoyo: true, repeat: -1 });
    }
    this.stenchAura.setPosition(sc.player.x, sc.player.y).setDepth(sc.player.depth - 1);
    const r = stepTicker(this.stenchTick, sc.nowMs, K.tickMs);
    this.stenchTick = r.state;
    if (!r.count) return;
    for (const t of stenchTargets(sc.visibleEnemies(), sc.player.x, sc.player.y, K.radiusPx)) {
      if (t.active && t.hp > 0) t.takeHit(stenchDamage(t.isBoss), null, sc.nowMs, 'stench'); // урок 6: перевірка перед кожним ударом
    }
  }
}
