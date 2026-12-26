// Трофеї-5: ефекти нових карток Казана (steam, ember, borscht). Хуки — game/loot/LootPart.js; числа — config/balanceLootKazan.js.
import { BALANCE } from '../../config/balance.js';
import { borschtHeal, emberShouldSplash, emberVictims, steamVictims } from '../../systems/KazanLoot.js';
import { heal } from '../../systems/Health.js';
import { stepTicker } from '../../systems/Ticker.js';
import { fxRand } from '../../systems/Rng.js';
import LootPart from './LootPart.js';
import { L } from '../../i18n/index.js';

export default class KazanLootFx extends LootPart {
  constructor(scene) {
    super(scene);
    this.steamTick = null; // таймер «Пари з казана» (stepTicker)
    this.splashing = false; // «Жаринки»: бризки йдуть — вкладені смерті не бризкають
  }

  step() {
    if (this.has('steam')) this.stepSteam();
  }

  onEnemyKilled(ev) {
    if (this.has('ember') && emberShouldSplash(ev, this.splashing)) this.splashEmber(ev);
  }

  onLoot(id) {
    if (id === 'borscht') this.eatBorscht();
  }

  onBossKilled(_type) {
    if (this.has('borscht')) this.eatBorscht(this.scene.maxLives); // патч 2026-12-26b: усі втрачені життя
  }

  // ---------- «Пара з казана» ----------
  stepSteam() {
    const scene = this.scene;
    const cfg = BALANCE.kazanLoot.steam;
    const r = stepTicker(this.steamTick, scene.nowMs, cfg.everyMs);
    this.steamTick = r.state;
    if (!r.count) return;
    const p = scene.player;
    this.puffSteam(p.x, p.y, cfg.radiusPx);
    for (const t of steamVictims(p, scene.visibleEnemies(), cfg.radiusPx)) {
      if (t.active && t.hp > 0) t.takeHit(cfg.damage, null, scene.nowMs, 'steam'); // урок 6: після першого удару бувають мертві
    }
  }

  /** Хмара пари: кілька білих напівпрозорих кіл, що ростуть і тануть. */
  puffSteam(x, y, radius) {
    const scene = this.scene;
    const depth = scene.player.depth + 1;
    for (let i = 0; i < 7; i++) {
      const a = fxRand() * Math.PI * 2;
      const d = fxRand() * radius * 0.6;
      const c = scene.add.circle(x + Math.cos(a) * d, y + Math.sin(a) * d, radius * (0.25 + fxRand() * 0.2), 0xffffff, 0.45).setDepth(depth);
      scene.tweens.add({ targets: c, alpha: 0, scale: 1.5, duration: 600 + fxRand() * 250, onComplete: () => c.destroy() });
    }
  }

  // ---------- «Жаринки» ----------
  splashEmber(ev) {
    const scene = this.scene;
    const cfg = BALANCE.kazanLoot.ember;
    this.splashing = true;
    try {
      this.burstEmber(ev.x, ev.y, cfg.radiusPx);
      for (const t of emberVictims(ev, scene.visibleEnemies(), cfg.radiusPx, ev.obj)) {
        if (t.active && t.hp > 0) t.takeHit(cfg.damage, null, scene.nowMs, 'ember');
      }
    } finally {
      this.splashing = false;
    }
  }

  /** Бризки магми: помаранчеве коло й іскри. */
  burstEmber(x, y, radius) {
    const scene = this.scene;
    const depth = scene.player.depth + 1;
    const ring = scene.add.circle(x, y, radius, 0xf06a1e, 0.35).setStrokeStyle(3, 0xffd25a, 0.9).setDepth(depth);
    scene.tweens.add({ targets: ring, alpha: 0, scale: 1.15, duration: 350, onComplete: () => ring.destroy() });
    for (let i = 0; i < 3; i++) { // 3 іскри: масове вбивство не штампує десятки об'єктів і твінів
      const a = fxRand() * Math.PI * 2;
      const spark = scene.add.circle(x, y, 3 + fxRand() * 2, 0xff9a3a, 1).setDepth(depth);
      scene.tweens.add({
        targets: spark,
        x: x + Math.cos(a) * radius,
        y: y + Math.sin(a) * radius,
        alpha: 0,
        duration: 400,
        onComplete: () => spark.destroy(),
      });
    }
  }

  // ---------- «Борщ з казана» ----------
  eatBorscht(amount = undefined) {
    const scene = this.scene;
    const r = borschtHeal(scene.health.lives, scene.maxLives, amount);
    if (!r.healed) return;
    scene.health = heal(scene.health, r.healed, scene.maxLives);
    scene.floatText(L(`+${r.healed} ❤ Борщ`, `+${r.healed} ❤ Borscht`), '#ff7a7a');
  }
}
