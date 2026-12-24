import { BALANCE } from '../config/balance.js';
import { animKey } from '../art/sprites/index.js';
import { sfx } from '../systems/Audio.js';
import { familiarDamage } from '../systems/Cycle.js';
import { createArmor } from '../systems/Skills.js';
import { bombTargets, formSkin, friendlyBombDamage, rollSack, sackSkillCard, sackSkillText, stepTicker } from '../systems/ShkodkoLoot.js';
import { hasForm } from '../systems/Forms.js';
import { cardText } from '../systems/CardText.js';
import { larvaDamage } from '../systems/KolyaLoot.js';
import { ladleDamage, ringVictims } from '../systems/KazanLoot.js';
import { pickNearest } from '../systems/Targeting.js';
import Familiar from '../entities/Familiar.js';
import GiftBomb from '../entities/GiftBomb.js';
import Projectile from '../entities/Projectile.js';
import { rand } from '../systems/Rng.js';
import { stepsWord } from '../systems/Meta.js';
import { NEW_LOOT_NAMES } from '../systems/loot/index.js';
import ShkodkoLootFx from './loot/ShkodkoLootFx.js';
import KolyaLootFx from './loot/KolyaLootFx.js';
import KazanLootFx from './loot/KazanLootFx.js';
import ZombieLootFx from './loot/ZombieLootFx.js';
import PlaksiyLootFx from './loot/PlaksiyLootFx.js';
import { L, tn } from '../i18n/index.js';

const OKSANA_TINT = 0xffa8d8; // Оксанка — рожевувата, щоб не плутати з ворожими павучками
const LARVA_SHOT_TINT = 0xb4ff8a; // плювок «Личинки-помічника» — зелений, як постріли слизака, а не рожевий ворожий

/**
 * Ефекти трофеїв босів: Оксанка, мішок і бомби «Я ШКОДЬКО», личинка, черпачок і кільце «Я КАЗАН».
 * Кнопки трансформацій (рій, паровоз, клони) — game/FormSkills.js (фідбек-8).
 * Кожух (scene.armor) і лічильник «раз за рівень» kazanBoil лишились у сцені — їх читає hurtPlayer і HUD.
 * Від сцени бере: player, progression, weapon, biomeIdx, nowMs, health, meta, runSteps, storage, групи playerProjectiles і
 * friendlyBombs, методи gainXp, applyPicked, floatText, showShield, visibleEnemies, а також add, tweens, events.
 */
export default class LootEffects {
  constructor(scene) {
    this.scene = scene;
    this.oksana = null;
    this.sack = null; // «Мішок Шкодька»: спрайт за спиною слизака
    this.lootTicks = { sack: null, iamBomb: null, larva: null }; // таймери карток Шкодька й Колі (stepTicker)
    this.larva = null; // «Личинка-помічник» (етап 9)
    this.ladle = null; // «Черпачок» (етап 11)
    this.ladleTick = null;
    // трофеї-5: нові картки — по модулю на боса (game/loot/*LootFx.js), хуки — game/loot/LootPart.js
    this.parts = [ShkodkoLootFx, KolyaLootFx, KazanLootFx, ZombieLootFx, PlaksiyLootFx].map((P) => new P(scene));
  }

  // ---------- Хуки трофеїв-5 (кличуть сцена, Enemy, BossDirector) ----------
  onEnemyKilled(ev) {
    for (const p of this.parts) p.onEnemyKilled(ev);
  }
  onBossKilled(type) {
    for (const p of this.parts) p.onBossKilled(type);
  }
  blockHit(src) {
    return this.parts.some((p) => p.blockHit(src));
  }
  onHurt(src) {
    for (const p of this.parts) p.onHurt(src);
  }
  revive() {
    return this.parts.some((p) => p.revive());
  }
  damageMul(enemy, damage, src) {
    return this.parts.reduce((m, p) => m * p.damageMul(enemy, damage, src), 1);
  }
  onEnemyHit(enemy, src, nowMs) {
    for (const p of this.parts) p.onEnemyHit(enemy, src, nowMs);
  }
  xpMul(from) {
    return this.parts.reduce((m, p) => m * p.xpMul(from), 1);
  }

  /** Крок усіх трофеїв за кадр, у тому ж порядку, що був у GameScene.update. Оксанку сцена кличе окремо (перед сокиркою). */
  step() {
    this.stepShkodkoLoot();
    this.stepKolyaLoot();
    this.stepKazanLoot();
    for (const p of this.parts) p.step();
  }

  /** Трофей павучихи взято: вмикаємо його ефект. */
  onLoot(id) {
    const s = this.scene;
    const L = BALANCE.bossLoot;
    if (id === 'armor' && !s.armor) s.armor = createArmor();
    if (id === 'oksana' && !this.oksana) {
      this.oksana = new Familiar(s, {
        texture: 'smallSpider',
        anim: 'crawl',
        tint: OKSANA_TINT,
        offset: { x: 30, y: 26 },
        speed: L.oksana.speed,
        restMs: L.oksana.intervalMs,
        // росте з «Уроном» і з біомом — тим самим множником, що й HP ворогів (фідбек-6)
        damage: () => familiarDamage(L.oksana.damage, s.weapon.damage, s.biomeIdx),
        src: 'oksana',
      });
    }
    // трансформації: діє остання взята (павук або Шкодько), скін — її
    if (id === 'form' || id === 'iam') s.player.setSkin(formSkin(s.progression.relics));
    if (id === 'iamkolya' || id === 'iamkazan') s.player.setSkin(formSkin(s.progression.relics));
    if (id === 'ladle' && !this.ladle) this.ladle = s.add.image(s.player.x, s.player.y, 'ladle').setDepth(s.player.depth + 1);
    if (id === 'sack' && !this.sack) this.sack = s.add.sprite(s.player.x, s.player.y, 'sack', 'sack').setDepth(s.player.depth - 1);
    if (id === 'larva' && !this.larva) this.larva = s.add.sprite(s.player.x, s.player.y, 'larva').setDepth(s.player.depth + 1);
    const names = {
      armor: 'Кожух з павучихи', venom: 'Отруйна морда', oksana: 'Оксанка з тобою', web: 'Дупа павучихи', form: 'Ти став павуком',
      sack: 'Мішок Шкодька', iam: 'Я ШКОДЬКО', larva: 'Личинка-помічник', iamkolya: 'Я КОЛЯ', ladle: 'Черпачок', iamkazan: 'Я КАЗАН', necro: 'Армія мерців',
      ...NEW_LOOT_NAMES, // трофеї-5
    };
    for (const p of this.parts) p.onLoot(id);
    s.events.emit('hud:banner', { text: tn(names[id]), ms: 1500 });
  }

  // ---------- Картки Шкодька (етап 6c) ----------

  /** Крок карток Шкодька: мішок (раз на sack.everyMs) і бомби «Я ШКОДЬКО» (фідбек-8: без потоку досвіду). Лише поза паузою. */
  stepShkodkoLoot() {
    const s = this.scene;
    const K = BALANCE.shkodkoLoot;
    const now = s.nowMs;
    const tick = (key, everyMs) => {
      const r = stepTicker(this.lootTicks[key], now, everyMs);
      this.lootTicks[key] = r.state;
      return r.count;
    };
    if (this.sack) {
      const p = s.player;
      this.sack.setPosition(p.x + (p.side === 'left' ? 14 : -14), p.y + 8).setFlipX(p.side !== 'left');
      for (let i = tick('sack', K.sack.everyMs); i > 0; i--) this.openSack();
    }
    if (hasForm(s.progression, 'iam')) {
      for (let i = tick('iamBomb', K.iam.bombEveryMs); i > 0; i--) this.throwFriendlyBombs(K.iam.bombs, K.iam.bombDamage);
    } else this.lootTicks.iamBomb = null;
  }

  /** Що випало з мішка. Немає цілей для бомб чи навички для прокачки — випадає досвід. */
  openSack() {
    const s = this.scene;
    const K = BALANCE.shkodkoLoot.sack;
    this.sack.play(animKey('sack', 'shake'));
    let kind = rollSack(rand);
    if (kind === 'bombs' && !this.throwFriendlyBombs(K.bombs)) kind = 'xp';
    if (kind === 'skill') {
      const card = sackSkillCard(s.progression, rand);
      if (card) {
        // фідбек-9: писати, що саме посилилось («Сюрикени 3: …»), а не «навичка +1» — з картки беремо назву (sackSkillText прибирає з неї номер наступної прокачки), а номер — picks після applyPicked
        const { title } = cardText(card, s.progression.picks, s.progression.arsenal);
        s.applyPicked(card);
        sfx('levelUp');
        // фідбек-17: було банер на весь екран (назва, опис, перк, 2,6 с) — тепер короткий напис над слизаком
        s.floatText(sackSkillText(title, s.progression.picks[card] ?? 1), '#7fd3ff');
      } else kind = 'xp';
    }
    if (kind === 'xp') {
      s.gainXp(K.xp, false, 'loot');
      s.floatText(L(`+${K.xp} досвіду`, `+${K.xp} XP`), '#b4e06a');
    }
    if (kind === 'steps') {
      s.gainSteps(K.steps, 'loot');
      s.floatText(`+${K.steps} ${stepsWord(K.steps)}`, '#f2c440');
    }
  }

  /** Свої бомби в n найближчих видимих ворогів (base — шкода без «Урону»). Повертає false, якщо цілей немає. */
  throwFriendlyBombs(n, base = BALANCE.shkodkoLoot.bomb.damage) {
    const s = this.scene;
    const targets = bombTargets(s.player, s.visibleEnemies(), n);
    if (!targets.length) return false;
    const damage = friendlyBombDamage(s.weapon.damage, base);
    const from = this.sack ?? s.player;
    for (const t of targets) s.friendlyBombs.add(new GiftBomb(s, from.x, from.y, t.x, t.y, { friendly: true, damage }));
    sfx('throw');
    return true;
  }

  // ---------- Картки Колі (етап 9) ----------

  /** «Личинка-помічник» плює раз на everyMs. */
  stepKolyaLoot() {
    const s = this.scene;
    const now = s.nowMs;
    const p = s.player;
    if (this.larva) {
      this.larva.setPosition(p.x + (p.side === 'left' ? 10 : -10), p.y - 26).setFlipX(p.side !== 'left');
      const L = BALANCE.kolyaLoot.larva;
      const r = stepTicker(this.lootTicks.larva, now, L.everyMs);
      this.lootTicks.larva = r.state;
      if (r.count && this.lootShot(this.larva, larvaDamage(), L.speed)) this.larva.play(animKey('larva', 'spit'));
    }
  }

  // ---------- Картки Казана (етап 11) ----------

  /** «Черпачок» кружляє довкола слизака і раз на everyMs хлюпає краплею лави в найближчого ворога. */
  stepKazanLoot() {
    const s = this.scene;
    if (!this.ladle) return;
    const L = BALANCE.kazanLoot.ladle;
    const now = s.nowMs;
    const a = (2 * Math.PI * now) / L.orbitMs;
    this.ladle.setPosition(s.player.x + Math.cos(a) * L.orbitPx, s.player.y + Math.sin(a) * L.orbitPx * 0.6);
    const r = stepTicker(this.ladleTick, now, L.everyMs);
    this.ladleTick = r.state;
    if (r.count) this.lootShot(this.ladle, ladleDamage(), L.speed, 'magma');
  }

  /** «Я КАЗАН»: замість втрати життя — щит invulnMs і кільце лави, що б'є ворогів у radiusPx. */
  lavaRing() {
    const s = this.scene;
    const I = BALANCE.kazanLoot.iam;
    const now = s.nowMs;
    s.health = { ...s.health, invulnerableUntil: Math.max(s.health.invulnerableUntil, now + I.invulnMs) };
    s.showShield(I.invulnMs);
    sfx('boom');
    const p = s.player;
    const ring = s.add.circle(p.x, p.y, I.radiusPx, 0xf06a1e, 0.35).setStrokeStyle(4, 0xffd25a, 0.9).setDepth(40);
    s.tweens.add({ targets: ring, alpha: 0, scale: 1.1, duration: 400, onComplete: () => ring.destroy() });
    for (const e of ringVictims(p, s.visibleEnemies())) e.takeHit(I.damage, null, now, 'iam');
    s.events.emit('hud:banner', { text: L('Кришка!', 'Lid!'), ms: 900 });
  }

  /**
   * Постріл помічника в найближчого видимого ворога (або в opts.target). false — цілей немає.
   * Трофеї-5: opts.src — джерело для статистики шкоди, opts.tint — колір (без opts — як було: личинка або черпачок).
   * Повертає снаряд (Projectile у scene.playerProjectiles) або false.
   */
  lootShot(from, damage, speed, texture = 'slimeSpit', opts = {}) {
    const s = this.scene;
    const targets = s.visibleEnemies();
    if (!targets.length && !opts.target) return false;
    const t = opts.target ?? pickNearest(from, targets);
    const src = opts.src ?? (texture === 'magma' ? 'ladle' : 'larva'); // статистика шкоди
    const proj = new Projectile(s, from.x, from.y, texture, { damage, fx: null, src }).setScale(0.7);
    if (opts.tint) proj.setTint(opts.tint);
    else if (texture === 'slimeSpit') proj.setTint(LARVA_SHOT_TINT); // магма черпачка — своїм кольором
    s.playerProjectiles.add(proj);
    proj.launch(t.x, t.y, speed);
    return proj;
  }
}
