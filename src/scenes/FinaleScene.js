import * as Phaser from 'phaser';
import { BALANCE } from '../config/balance.js';
import { animKey, frameOf } from '../art/sprites/index.js';
import AccessoryView from '../game/AccessoryView.js';
import { FINALE_CEILINGS, ceilingAt, finaleStepOver, finaleSteps } from '../systems/Finale.js';
import { sfx } from '../systems/Audio.js';
import { fxRand } from '../systems/Rng.js';
import { fromCanvas } from './ui.js';
import { bold } from './widgets.js';
import { L } from '../i18n/index.js';

const ZOOM = 1.75;
const GOD_SCALE = 1.35;
const SLAB_H = 74;
const DEBRIS = 14; // уламків зі стелі
const LIFT_SPEED = 1500; // px/с: як швидко пекло летить униз повз героя

/**
 * Катсцена після Плаксія (патч 2026-12-26): камера наближається до героя, хмаринки з репліками, Бог, політ крізь стелі
 * пекла й заглушка біому «Випробування». Гра під нею на паузі; декорації свої, тож сцена гри не змінюється.
 * Кроки й тексти — systems/Finale.js. Дотик гортає репліки, «Пропустити» закриває все. Закриття — подія 'finale:closed' у Game.
 * Світ малює головна камера (вона наближається), репліки й кнопку — нерухома uiCam.
 */
export default class FinaleScene extends Phaser.Scene {
  constructor() {
    super('Finale');
  }

  /** hero — { x, y, flipX, texture, scale, worn } слизака з гри. */
  create({ hero }) {
    const { width, height } = this.scale;
    this.closed = false;
    this.steps = finaleSteps();
    this.index = -1;
    this.bubble = [];
    this.uiCam = this.cameras.add(0, 0, width, height);
    this.world = [];
    this.buildSet(hero, width, height);
    this.sealWorld();

    this.skip = this.ui(this.add.text(width - 28, 34, L('Пропустити ›', 'Skip ›'), { ...bold(28, '#ffffff'), backgroundColor: '#00000088', padding: { x: 20, y: 12 } }).setOrigin(1, 0).setInteractive({ useHandCursor: true }));
    this.skip.on('pointerdown', (p, _x, _y, e) => {
      e?.stopPropagation?.();
      if (fromCanvas(this, p)) this.close();
    });
    this.input.on('pointerdown', (p) => {
      if (fromCanvas(this, p) && finaleStepOver(this.step, this.elapsed(), true)) this.next();
    });
    this.next();
  }

  /** Декорації: фон і стіни пекла, герой на своїй стіні, Бог (поки невидимий). */
  buildSet(hero, width, height) {
    const w = BALANCE.wallWidth;
    this.bg = this.add.tileSprite(width / 2, height / 2, width, height, 'bgHell');
    this.wallL = this.add.tileSprite(w / 2, height / 2, w, height, 'wallHell');
    this.wallR = this.add.tileSprite(width - w / 2, height / 2, w, height, 'wallHell').setFlipX(true);
    this.glow = this.add.graphics().setVisible(false); // сяйво: кола одне в одному, край м'який
    for (let r = 120; r > 40; r -= 10) this.glow.fillStyle(0xfff0a0, 0.05).fillCircle(0, 0, r);
    this.aura = this.add.circle(hero.x, hero.y, 46, 0xb06cff, 0.35).setStrokeStyle(4, 0xe6c8ff, 0.9).setVisible(false);
    this.god = this.add.sprite(0, 0, 'god', 0).setScale(GOD_SCALE).setVisible(false);
    this.hero = this.add.sprite(hero.x, hero.y, hero.texture).setFlipX(hero.flipX).setScale(hero.scale);
    this.hero.play(animKey(hero.texture, 'idle'));
    this.accessories = new AccessoryView(this, this.hero, hero.worn);
    this.side = hero.x < width / 2 ? 1 : -1; // куди від стіни — до центру
  }

  /** Все намальоване досі — світ: його бачить лише головна камера. */
  sealWorld() {
    this.uiCam.ignore(this.children.list);
  }

  toWorld(obj) {
    this.uiCam.ignore(obj);
    return obj;
  }

  ui(obj) {
    this.cameras.main.ignore(obj);
    return obj;
  }

  get step() {
    return this.steps[this.index];
  }

  elapsed() {
    return this.game.loop.time - this.stepAt;
  }

  next() {
    if (this.index + 1 >= this.steps.length) {
      this.close();
      return;
    }
    this.index += 1;
    this.stepAt = this.game.loop.time;
    this.clearBubble();
    this[`on_${this.step.id}`]?.();
    if (this.step.text) this.say(this.step.who, this.step.text);
  }

  update() {
    if (this.closed) return;
    if (this.step.id === 'lift') this.stepLift();
    if (this.god.visible && this.step.id !== 'lift') this.god.y = this.godY + Math.sin(this.time.now / 380) * 5;
    this.glow.setPosition(this.god.x, this.god.y);
    if (finaleStepOver(this.step, this.elapsed())) this.next();
  }

  // ---------- кроки ----------

  /** Точка, на яку дивиться камера: герой біля стіни, а край екрана лишається краєм. */
  focus() {
    const { width } = this.scale;
    const half = width / ZOOM / 2;
    return { x: Phaser.Math.Clamp(this.hero.x, half, width - half), y: this.hero.y - 60 };
  }

  on_zoom() {
    const f = this.focus();
    this.cameras.main.pan(f.x, f.y, this.step.ms, 'Sine.easeInOut');
    this.cameras.main.zoomTo(ZOOM, this.step.ms, 'Sine.easeInOut');
  }

  on_won() {
    sfx('levelUp');
    this.tweens.add({ targets: this.hero, y: this.hero.y - 16, duration: 140, yoyo: true, repeat: 2, ease: 'Sine.easeOut' });
  }

  /** Видих: слизак осідає, від нього відлітають хмаринки пари. */
  on_exhale() {
    sfx('poof');
    const { scaleX, scaleY } = this.hero;
    this.tweens.add({ targets: this.hero, scaleX: scaleX * 1.12, scaleY: scaleY * 0.84, duration: 500, yoyo: true, ease: 'Sine.easeInOut' });
    for (let i = 0; i < 6; i++) {
      const puff = this.toWorld(this.add.circle(this.hero.x + this.side * 24, this.hero.y + 4, 5 + fxRand() * 5, 0xffffff, 0.75));
      this.tweens.add({ targets: puff, x: puff.x + this.side * (50 + fxRand() * 50), y: puff.y - 10 - fxRand() * 30, scale: 2, alpha: 0, delay: i * 110, duration: 800, onComplete: () => puff.destroy() });
    }
  }

  /** Бог спускається згори в сяйві. */
  on_god() {
    sfx('portalHum');
    sfx('jingle');
    const f = this.focus();
    this.godY = f.y - 70;
    this.god.setPosition(f.x + this.side * 70, f.y - 420).setVisible(true).setFlipX(this.side < 0);
    this.glow.setVisible(true).setAlpha(0);
    this.tweens.add({ targets: this.god, y: this.godY, duration: this.step.ms - 200, ease: 'Sine.easeOut', onStart: () => (this.godY = this.god.y), onUpdate: () => (this.godY = this.god.y) });
    this.tweens.add({ targets: this.glow, alpha: 1, scale: 1.25, duration: 900 });
    this.cameras.main.flash(500, 255, 244, 190);
  }

  on_laugh() {
    sfx('laugh');
    this.god.setFrame(frameOf('god', 'laugh'));
    this.tweens.add({ targets: this.god, scaleY: GOD_SCALE * 1.07, duration: 110, yoyo: true, repeat: 7 });
  }

  /** Телекінез: герой у сяйві злітає до середини, далі повз нього летить пекло, а стелі розбиваються об нього. */
  on_lift() {
    const { width, height } = this.scale;
    sfx('whistle');
    const { ms } = this.step;
    this.broken = 0;
    this.lastLift = this.game.loop.time;
    this.aura.setVisible(true);
    this.hero.play(animKey(this.hero.texture.key, 'jump'));
    this.tweens.add({ targets: this.hero, x: width / 2, y: height * 0.5, duration: ms * 0.22, ease: 'Back.easeIn' });
    this.tweens.add({ targets: [this.god, this.glow], y: '-=900', alpha: 0, duration: ms * 0.25, ease: 'Quad.easeIn' });
    this.cameras.main.pan(width / 2, height / 2, ms * 0.22, 'Sine.easeInOut');
    this.cameras.main.zoomTo(1.15, ms * 0.22, 'Sine.easeInOut');
    this.slabs = Array.from({ length: FINALE_CEILINGS }, () => this.toWorld(this.add.tileSprite(width / 2, -SLAB_H, width, SLAB_H, 'wallHell').setTint(0xd0a090)));
    for (const s of this.slabs) this.children.moveBelow(s, this.aura);
  }

  stepLift() {
    const now = this.game.loop.time;
    const dt = Math.min(BALANCE.maxDeltaMs, now - this.lastLift) / 1000;
    this.lastLift = now;
    const p = this.elapsed() / this.step.ms;
    const speed = LIFT_SPEED * Phaser.Math.Clamp((p - 0.12) / 0.2, 0, 1);
    for (const t of [this.bg, this.wallL, this.wallR]) t.tilePositionY -= speed * dt * (t === this.bg ? 0.5 : 1);
    this.aura.setPosition(this.hero.x, this.hero.y).setScale(1 + Math.sin(now / 60) * 0.08);
    // стеля підлітає так, щоб торкнутися героя рівно на своїй частці кроку
    this.slabs.forEach((slab, i) => {
      if (!slab.active) return;
      const left = (ceilingAt(i) - p) * (this.step.ms / 1000);
      slab.y = this.hero.y - 30 - SLAB_H / 2 - left * LIFT_SPEED;
      if (left <= 0) this.breakSlab(slab);
    });
  }

  breakSlab(slab) {
    this.broken += 1;
    sfx('slam');
    sfx('rockHit');
    this.cameras.main.shake(220, 0.014);
    const { width, height } = this.scale;
    for (let i = 0; i < DEBRIS; i++) {
      const size = 18 + fxRand() * 46;
      const x = ((i + 0.5) / DEBRIS) * width;
      const rock = this.toWorld(this.add.rectangle(x, slab.y, size, size * 0.8, [0x5a2a26, 0x7c3a30, 0x3c1c1e][i % 3]).setStrokeStyle(3, 0x1a0a0c));
      const away = (x - this.hero.x) * 0.6;
      this.tweens.add({ targets: rock, x: x + away, y: height + 120, angle: (fxRand() - 0.5) * 500, duration: 520 + fxRand() * 260, ease: 'Quad.easeIn', onComplete: () => rock.destroy() });
    }
    slab.destroy();
  }

  /** Заглушка біому: лише назва. Вигляд, монстри й правила — у наступному патчі (рішення Сергія). */
  on_trials() {
    const { width, height } = this.scale;
    sfx('portalEnter');
    this.ui(this.add.rectangle(width / 2, height / 2, width, height, 0x0b0b10));
    this.ui(this.add.text(width / 2, height * 0.45, L('Випробування', 'The Trials'), bold(68, '#ffffff')).setOrigin(0.5));
    this.ui(this.add.text(width / 2, height * 0.53, L('Продовження — в наступному оновленні', 'To be continued in the next update'), bold(27, '#9aa3a8')).setOrigin(0.5));
    this.skip.setVisible(false);
    this.uiCam.flash(700, 255, 255, 255);
  }

  // ---------- хмаринки ----------

  /** Хмаринка з реплікою над тим, хто говорить; координати світу переводимо в екранні. */
  say(who, text) {
    const { width } = this.scale;
    const cam = this.cameras.main;
    const target = who === 'god' ? this.god : this.hero;
    const f = this.focus();
    const sx = width / 2 + (target.x - f.x) * cam.zoom;
    const sy = this.scale.height / 2 + ((who === 'god' ? this.godY - 58 : target.y - 30) - f.y) * cam.zoom;
    const t = this.add.text(0, 0, text, { ...bold(36, '#14201a'), wordWrap: { width: Math.min(480, width - 150) } }).setOrigin(0.5);
    const w = Math.max(120, t.width + 64);
    const h = t.height + 44;
    const x = Phaser.Math.Clamp(sx + (who === 'hero' ? this.side * 60 : 0), w / 2 + 20, width - w / 2 - 20);
    const y = Math.max(h / 2 + 110, sy - h / 2 - 34);
    const tail = Phaser.Math.Clamp(sx, x - w / 2 + 40, x + w / 2 - 40);
    const g = this.add.graphics();
    const cloud = (color, grow) => {
      g.fillStyle(color, 1).fillRoundedRect(x - w / 2 - grow, y - h / 2 - grow, w + grow * 2, h + grow * 2, 30 + grow);
      g.fillCircle(tail, y + h / 2 + 12, 12 + grow).fillCircle(tail + (sx - tail) * 0.5, y + h / 2 + 32, 7 + grow);
    };
    cloud(0x14201a, 4);
    cloud(who === 'god' ? 0xfff6cf : 0xffffff, 0);
    t.setPosition(x, y);
    this.children.bringToTop(t);
    this.bubble = [this.ui(g), this.ui(t)];
    for (const o of this.bubble) o.setAlpha(0);
    this.tweens.add({ targets: this.bubble, alpha: 1, duration: 160 });
  }

  clearBubble() {
    for (const o of this.bubble) o.destroy();
    this.bubble = [];
  }

  close() {
    if (this.closed) return;
    this.closed = true;
    this.scene.stop();
    this.scene.get('Game').events.emit('finale:closed');
  }
}
