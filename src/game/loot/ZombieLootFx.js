// Трофеї-5: ефекти нових карток Мерця-Велетня (secondHeart, rot, stench, boneArmor). Хуки — game/loot/LootPart.js; числа — config/balanceLootZombie.js.
import LootPart from './LootPart.js';
import { canRevive, reviveHealth, rotMul, rotUntilFor } from '../../systems/ZombieLoot.js';

export default class ZombieLootFx extends LootPart {
  constructor(scene) {
    super(scene);
    this.heartUsed = false; // «Друге серце» — раз за забіг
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
}
