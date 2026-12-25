import * as Phaser from 'phaser';
import { BALANCE } from '../config/balance.js';
import { applyBurn, applyDot, rootMsFor, stepDot } from '../systems/Skills.js';
import { wrapAxis } from '../systems/Biome.js';
import { bossHp, enemyHp, enhanced, loopMul } from '../systems/Cycle.js';
import { outlineAlpha, outlineColor } from '../systems/Outline.js';
import { slowLook } from '../systems/SlowLook.js';
import { slowMul } from '../systems/Weapons.js';
import { haloFor } from '../art/halo.js';
import { rimFor, rimKey } from '../art/rim.js';

// боси: свої блоки балансу, трішки сповільнюються, не «замерзають» (див. takeHit)
// kolyaPart — уламок Колі: HP задає сам бос при поділі
const BOSS_CFG = { boss: BALANCE.boss, shkodko: BALANCE.shkodko, kolya: BALANCE.kolya, kolyaPart: BALANCE.kolya, bear: BALANCE.bearBoss, lavaBear: BALANCE.lavaBear, kazan: BALANCE.kazan, zombie: BALANCE.zombie, plaksiy: BALANCE.plaksiy };
const TRAIT_TINT = BALANCE.traits.tint;
// посилені з кола 1 (етап 10, §10.1): ті, що мають запис у BALANCE.traits
const TRAIT_TYPES = new Set(Object.keys(BALANCE.traits).filter((k) => k !== 'tint' && k !== 'outline'));

const SLOW_TINT = 0x6fa8ff;
const POISON_TINT = 0x7dff6a; // фідбек-15: «Отруйна морда» — отруєний ворог зелений
const ICE_TINT = 0xa8ecff; // «Крижана атака»: ворог блідо-блакитний, «у кризі»
const ICE_ANIM_SPEED = 0.25; // і рухи майже завмирають
const ROOT_TINT = 0xe8e8e8; // приклеєний павутиною — білястий
const ROOT_MIN_MUL = 0; // приклеєний стоїть на місці

/**
 * Базовий ворог. Після додавання в групу enemies викликай spawned().
 * scrollsWithWorld: true — ворог «прикріплений» до світу і їде вниз разом зі стінами;
 * false — рухається відносно екрана (сам керує швидкістю).
 * invulnerable: true — влучання не шкодять, снаряди пролітають крізь, автоприціл ігнорує.
 * baseTint — власний відтінок (лють боса), поверх нього синій під сповільненням.
 * Подія сцени 'enemy:killed' { type, x, y } — коли hp ≤ 0.
 */
export default class Enemy extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y, texture, type) {
    super(scene, x, y, texture);
    scene.add.existing(this);
    this.type = type;
    this.isBoss = type in BOSS_CFG;
    // посилення: HP — Cycle.enemyHp / bossHp (звичайні ×1,15 за пройдений біом scene.biomeIdx, боси ×2 за коло;
    // з 2-го кола — не менше таблиці BALANCE.loop2Hp, фідбек-17); швидкість руху ×1,08 за коло (scene.loop — номер кола з 0)
    const loop = scene.loop ?? 0;
    this.biomeIdx = scene.biomeIdx ?? 0;
    this.hpKey = type; // фідбек-17: ключ таблиці HP 2-го кола (BALANCE.loop2Hp); біомні варіанти міняють через setBaseHp
    this.hp = this.isBoss ? bossHp(BOSS_CFG[type].hp, loop, type) : enemyHp(BALANCE.enemies[type]?.hp ?? 1, this.biomeIdx, this.hpKey);
    this.maxHp = this.hp; // трофеї-5: «Милосердя» читає частку HP (боси й частини перевизначають своє)
    this.loopSpeed = loopMul(loop).speed;
    // властивість посиленого ворога (з кола 1): холодний відтінок і контур (етап 11); боси — +1 атака (кожен сам читає this.enhanced)
    this.enhanced = enhanced(loop);
    this.trait = this.enhanced && TRAIT_TYPES.has(type) ? BALANCE.traits[type] : null;
    this.outline = null;
    this.slowUntil = 0;
    this.slowFactor = 1;
    this.acidSlowUntil = 0; // контент-18: липка калюжа кислоти — окремо від криги й отрути, щоб не множитись щотіку
    this.acidSlowFactor = 1;
    this.acidTickAt = null; // контент-18: коли востаннє била калюжа кислоти (одне вікно тіку на ворога)
    this.acidMark = null; // патч 2026-12-25: мітка Кислотного плювача — номер пострілу, що її наклав
    this.markFlame = null;
    this.rotUntil = 0; // трофеї-5: «Гниль» (ZombieLootFx) — поле одразу в конструкторі, щоб форма об'єкта не мінялась у бою
    this.scrollsWithWorld = true;
    this.invulnerable = false;
    this.baseTint = null;
    this.rootUntil = 0;
    this.rootedAt = null; // фідбек-12: коли павутина клеїла востаннє (звичайного — лише раз)
    this.dot = null;
    // етап 14: горіння вогняного жезла — окремо від отрути, не перебивають одне одного; burnFx { spread, explode }
    this.burn = null;
    this.burnFx = null;
    this.flame = null;
    this.iceUntil = 0;
    this.poisonUntil = 0;
    this.frost = null;
    // зима: перехід за край (wrapEdges), harmless — дотик не шкодить (Санта)
    this.wrapsLeft = BALANCE.enemies[type]?.wraps ?? 0;
    this.harmless = false;
    if (this.trait) {
      this.baseTint = TRAIT_TINT;
      this.setTint(TRAIT_TINT);
      // етап 11: контур — копія спрайта позаду, залита одним кольором, трохи більша; пульсує
      this.outline = scene.add.image(x, y, this.texture.key, this.frame.name).setDepth(this.depth - 0.01)
        .setTint(outlineColor(scene.biome)).setTintMode(Phaser.TintModes.FILL);
    }
    // огляд 2026-12-22: світлий контур темних ворогів (art/rim.js) — одразу за спрайтом, перед контуром посилення
    this.rimCfg = rimFor(type);
    this.rim = this.rimCfg && scene.add.image(x, y, rimKey(this.texture.key), this.frame.name).setDepth(this.depth - 0.005)
      .setTint(this.rimCfg.color);
    // фідбек-14, етап 5: сяйво-силует дрібних ворогів на всіх колах (art/halo.js), під контуром
    this.haloCfg = haloFor(type);
    this.halo = this.haloCfg && scene.add.image(x, y, this.texture.key, this.frame.name).setDepth(this.depth - 0.02)
      .setTint(this.haloCfg.color).setTintMode(Phaser.TintModes.FILL);
    // контур і сяйво — після кроку фізики, інакше відстають від ворога на кадр (~12 px у швидкої Іскри)
    if (this.outline || this.halo || this.rim) scene.events.on(Phaser.Scenes.Events.POST_UPDATE, this.syncMarks, this);
  }

  /**
   * Перевизначити HP (пінгвін 3–4, зимова миша): з тим самим множником біому.
   * hpKey — ключ таблиці HP 2-го кола для біомного варіанта (winterBat, bambooLion, lavaBall…), інакше — тип.
   */
  setBaseHp(baseHp, hpKey = this.hpKey) {
    this.hpKey = hpKey;
    this.hp = this.isBoss ? bossHp(baseHp, this.scene.loop ?? 0, this.type, hpKey) : enemyHp(baseHp, this.biomeIdx, hpKey);
    this.maxHp = this.hp; // трофеї-5
  }

  /**
   * Перехід за край (етап 6a): вилетів за верх/низ (axis 'x' — за бічний край) → з'являється з протилежного боку,
   * не більше wraps разів, далі зникає. Повертає false, якщо ворога знищено. Після переходу — onWrapped().
   */
  wrapEdges(axis = 'y') {
    const m = BALANCE.offscreenMarginPx;
    const { width, height } = this.scene.scale;
    const r = wrapAxis(this[axis], 0, axis === 'y' ? height : width, m, this.wrapsLeft);
    if (r.gone) {
      this.destroy();
      return false;
    }
    if (r.wrapped) {
      this[axis] = r.pos;
      this.wrapsLeft = r.wrapsLeft;
      this.onWrapped();
    }
    return true;
  }

  onWrapped() {}

  setBaseTint(color) {
    this.baseTint = color;
    this.tintedSlow = undefined; // перерахувати відтінок на наступному кадрі
  }

  preUpdate(time, delta) {
    super.preUpdate(time, delta);
    const now = this.scene.nowMs;
    // отрута «Отруйної морди»: шкода тиками раз на секунду
    if (this.dot) {
      const r = stepDot(this.dot, now);
      this.dot = r.state;
      if (r.damage > 0) this.takeHit(r.damage, null, now, 'venom');
      if (!this.active) return;
    }
    if (this.burn) {
      const r = stepDot(this.burn, now);
      this.burn = r.state;
      if (r.damage > 0) {
        this.scene.events.emit('burn:tick', this); // перекидання вогню (Combat)
        this.takeHit(r.damage, null, now, this.burnFx?.src ?? 'fire'); // src — вогняний сюрикен
        if (!this.active) return;
      }
      if (!this.burn) this.burnFx = null;
    }
    if (this.webDot) {
      if (now >= this.rootUntil) this.webDot = null;
      else if (now >= this.webDot.nextAt) {
        this.webDot.nextAt += this.webDot.tickMs;
        this.takeHit(this.webDot.damage, null, now, 'web');
        if (!this.active) return;
      }
    }
    this.syncFlame();
    this.syncMark();
    // під сповільненням ворог тонується синім, приклеєний павутиною — білим
    // лише від влучань: множник кола/складності (loopSpeed) синім не фарбує
    const slowed = slowLook({ now, rootUntil: this.rootUntil, iceUntil: this.iceUntil, slowUntil: this.slowUntil, slowFactor: this.slowFactor, poisonUntil: this.poisonUntil });
    const iced = slowed !== 'root' && now < this.iceUntil; // кірка льоду лишається й під зеленим отрути
    const look = `${slowed}|${iced}`;
    if (look !== this.tintedSlow) {
      this.tintedSlow = look;
      if (this.anims) this.anims.timeScale = iced ? ICE_ANIM_SPEED : 1;
      this.setFrost(iced);
      if (slowed === 'root') this.setTint(ROOT_TINT);
      else if (slowed === 'poison') this.setTint(POISON_TINT);
      else if (slowed === 'ice') this.setTint(ICE_TINT);
      else if (slowed) this.setTint(SLOW_TINT);
      else if (this.baseTint !== null) this.setTint(this.baseTint);
      else this.clearTint();
    }
    this.postUpdateFrost();
  }

  /** Кірка льоду поверх ворога (спрайт frost), поки діє «Крижана атака». */
  setFrost(on) {
    if (on && !this.frost) {
      this.frost = this.scene.add.image(this.x, this.y, 'frost').setDepth(this.depth + 1).setAlpha(0.8);
      const s = Math.max(this.displayWidth, this.displayHeight) / this.frost.width;
      this.frost.setScale(Math.min(s, 3));
    } else if (!on && this.frost) {
      this.frost.destroy();
      this.frost = null;
    }
  }

  postUpdateFrost() {
    if (this.frost) this.frost.setPosition(this.x, this.y);
    this.syncMarks();
  }

  /**
   * Контур посилення, світлий контур і сяйво-силует — копії поточного кадру спрайта позаду нього.
   * Працює і для неактивного ворога: перед босом він тане (GameScene.fadeOut), і позначки мають танути з ним.
   */
  syncMarks() {
    if (this.outline) {
      const O = BALANCE.traits.outline;
      // за світлим контуром контур посилення лежить ширшим кільцем — інакше його не видно
      this.outline.setTexture(this.rim ? rimKey(this.texture.key) : this.texture.key, this.frame.name).setPosition(this.x, this.y)
        .setScale(this.scaleX * O.scale, this.scaleY * O.scale).setRotation(this.rotation).setFlip(this.flipX, this.flipY)
        .setDepth(this.depth - 0.01).setVisible(this.visible && this.alpha > 0.3)
        .setAlpha(outlineAlpha(this.scene.time.now) * this.alpha);
    }
    if (this.rim) {
      this.rim.setTexture(rimKey(this.texture.key), this.frame.name).setPosition(this.x, this.y)
        .setScale(this.scaleX, this.scaleY).setRotation(this.rotation).setFlip(this.flipX, this.flipY)
        .setDepth(this.depth - 0.005).setVisible(this.visible).setAlpha(this.rimCfg.alpha * this.alpha);
    }
    if (this.halo) {
      const H = this.haloCfg;
      this.halo.setTexture(this.texture.key, this.frame.name).setPosition(this.x, this.y)
        .setScale(this.scaleX * H.scale, this.scaleY * H.scale).setRotation(this.rotation).setFlip(this.flipX, this.flipY)
        .setDepth(this.depth - 0.02).setVisible(this.visible).setAlpha(H.alpha * this.alpha);
    }
  }

  /** Вогник над ворогом, поки він горить (етап 14). */
  syncFlame() {
    if (this.burn && !this.flame) this.flame = this.scene.add.image(this.x, this.y, 'fireball').setDepth(this.depth + 1).setAlpha(0.85);
    else if (!this.burn && this.flame) {
      this.flame.destroy();
      this.flame = null;
    }
    if (this.flame) {
      const flick = 1 + 0.15 * Math.sin(this.scene.nowMs / 60);
      this.flame.setPosition(this.x, this.y - this.displayHeight * 0.35).setScale(2.2 * flick);
    }
  }

  /** Мітка кислоти: зелений вогник над головою (патч 2026-12-25). */
  syncMark() {
    const on = this.acidMark !== null;
    if (on && !this.markFlame) this.markFlame = this.scene.add.image(this.x, this.y, 'acidFlame').setDepth(this.depth + 1);
    else if (!on && this.markFlame) {
      this.markFlame.destroy();
      this.markFlame = null;
    }
    if (this.markFlame) {
      const flick = 1 + 0.12 * Math.sin(this.scene.nowMs / 70);
      this.markFlame.setPosition(this.x, this.y - this.displayHeight / 2 - 12).setScale(1.5, 1.5 * flick);
    }
  }

  destroy(fromScene) {
    this.markFlame?.destroy();
    this.markFlame = null;
    this.flame?.destroy();
    this.flame = null;
    this.frost?.destroy();
    this.frost = null;
    this.outline?.destroy();
    this.outline = null;
    this.halo?.destroy();
    this.halo = null;
    this.rim?.destroy();
    this.rim = null;
    this.scene?.events.off(Phaser.Scenes.Events.POST_UPDATE, this.syncMarks, this);
    super.destroy(fromScene);
  }

  /** Викликається після додавання у фізичну групу (група скидає швидкість тіла). */
  spawned() {}

  speedMul(nowMs) {
    if (nowMs < this.rootUntil) return ROOT_MIN_MUL;
    const base = nowMs < this.slowUntil ? this.slowFactor : 1;
    // контент-18: кислота + крига + отрута під спільною стелею slowMul (не повільніше за вже наявне сповільнення)
    const acid = nowMs < this.acidSlowUntil ? Math.min(base, slowMul(base, this.acidSlowFactor)) : base;
    return acid * this.loopSpeed;
  }

  /** Контент-18: липка калюжа кислоти сповільнює до untilMs (бос — лише на bossFactor). */
  acidSlow(factor, bossFactor, untilMs) {
    this.acidSlowFactor = this.isBoss ? bossFactor : factor;
    this.acidSlowUntil = untilMs;
  }

  /**
   * Влучання. fx — ефекти (systems/Skills.hitEffects): { slow, dot, root } або null.
   * Павутина не стакується: поки ворог приклеєний, нове влучання таймер не продовжує.
   * src — хто вдарив, для статистики (зброя, скіл, трофей): подія 'enemy:damaged' (src, шкода в межах HP, чи бос).
   * 'none' — не шкода (смерть за сценарієм); без src — '?', щоб пропущене джерело було видно у звіті.
   */
  takeHit(damage, fx, nowMs, src = null) {
    if (!this.active || this.hp <= 0 || this.invulnerable) return;
    const mine = damage > 0 && src && src !== 'none'; // трофеї-5: шкода гравця (будь-яке підписане джерело)
    if (mine) damage *= this.scene.loot?.damageMul?.(this, damage, src) ?? 1;
    const dealt = Math.min(Math.max(damage, 0), this.hp);
    if (dealt > 0 && src !== 'none') this.scene.events.emit('enemy:damaged', src ?? '?', dealt, this.isBoss);
    this.hp -= damage;
    if (fx?.slow) {
      // бос лише трішки сповільнюється (крига — на 5%)
      this.slowFactor = this.isBoss ? Math.max(fx.slow.factor, fx.slow.bossFactor ?? fx.slow.factor) : fx.slow.factor;
      this.slowUntil = nowMs + fx.slow.durationMs;
      // «заморожений» вигляд — лише звичайним ворогам: бос сповільнюється на 5%, застиглі лапи вводили б в оману
      if (fx.slow.ice && !this.isBoss) this.iceUntil = this.slowUntil;
    }
    if (fx?.dot) this.dot = applyDot(this.dot, fx.dot, nowMs);
    if (fx?.poison) this.poisonUntil = nowMs + fx.poison.durationMs;
    if (fx?.burn) {
      this.burn = applyBurn(this.burn, fx.burn, nowMs, this.isBoss); // контент-18: стаки й ×bossMul на босі
      this.burnFx = fx.burn;
    }
    const rootMs = fx?.root && nowMs >= this.rootUntil ? rootMsFor(fx.root, { isBoss: this.isBoss, rootedAt: this.rootedAt, nowMs }) : 0;
    if (rootMs > 0) {
      this.rootedAt = nowMs;
      this.rootUntil = nowMs + rootMs;
      // фідбек-8: павутина шкодить, поки ворог приклеєний — перший тик одразу, далі раз на tickMs
      if (fx.root.damage) this.webDot = { damage: fx.root.damage, tickMs: fx.root.tickMs, nextAt: nowMs };
    }
    if (mine) this.scene.loot?.onEnemyHit?.(this, src, nowMs);
    if (this.hp <= 0 && this.active) {
      // етап 14: згорів з прокачаним вогнем — вибух (шкоду рахує Combat)
      if (this.burn && this.burnFx?.explode) this.scene.events.emit('burn:explode', { x: this.x, y: this.y, dps: this.burn.dps });
      this.scene.events.emit('enemy:killed', { type: this.type, x: this.x, y: this.y, obj: this, src }); // obj — вигляд для смерті боса; src — чим добили (трофеї-5)
      this.destroy();
    }
  }

  /** Швидкість на екрані (px/s): власна + прокрутка світу, якщо ворог їде разом зі світом. */
  screenVelocity(scrollPxPerSec) {
    const v = this.body ? this.body.velocity : { x: 0, y: 0 };
    return { vx: v.x, vy: v.y + (this.scrollsWithWorld ? scrollPxPerSec : 0) };
  }

  isOffscreen() {
    const m = BALANCE.offscreenMarginPx;
    const { width, height } = this.scene.scale;
    return this.x < -m || this.x > width + m || this.y < -m || this.y > height + m;
  }

  isOnScreen() {
    const { width, height } = this.scene.scale;
    return this.x >= 0 && this.x <= width && this.y >= 0 && this.y <= height;
  }
}
