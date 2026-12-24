import * as Phaser from 'phaser';
import { BALANCE } from '../config/balance.js';
import { formatTime } from '../systems/Format.js';
import { isDefault, presetName, tuning } from '../systems/Tuning.js';
import { PAUSE_BUTTON_SIZE, formButton, invisButton, parseCssPx, pauseButton, safeTopGamePx, switchButton } from '../systems/Layout.js';
import { bossLabel, fitScale } from '../systems/BossIntro.js';
import { L, tn } from '../i18n/index.js';
import { stepsWord } from '../systems/Meta.js';

// Розкладка HUD (px базової роздільності) — це верстка, не баланс
const PAD = 24;
const RIGHT_PAD = PAD + PAUSE_BUTTON_SIZE + 16; // тексти справа — лівіше кнопки паузи
const HEART_STEP = 40;
const XP_BAR = { y: 76, w: 220, h: 14 };
const BOSS_BAR = { y: 128, h: 18 };
const TEXT_STYLE = { fontFamily: 'monospace', fontSize: '36px', color: '#ffffff' };
const SMALL_STYLE = { fontFamily: 'monospace', fontSize: '24px', color: '#ffffff' };
const BANNER_STYLE = {
  fontFamily: 'sans-serif',
  fontSize: '52px',
  fontStyle: 'bold',
  color: '#ffffff',
  backgroundColor: '#5a0d1acc',
  padding: { x: 36, y: 22 },
  align: 'center',
};
const BOSS_COLOR = 0xff3b5c;
const BOSS_IMMUNE_COLOR = 0x8a8a8a; // невразлива — смуга сіра
const BANNER_FADE_MS = 250;
const STEPS_STYLE = { fontFamily: 'monospace', fontSize: '24px', color: '#ffd84a', stroke: '#000000', strokeThickness: 4 };
const TOAST_STYLE = {
  fontFamily: 'sans-serif',
  fontSize: '30px',
  fontStyle: 'bold',
  color: '#ffd84a',
  backgroundColor: '#1b1408dd',
  padding: { x: 22, y: 12 },
  align: 'center',
};
const TOAST_FADE_MS = 200;

/**
 * Відступ вирізу камери зверху в CSS px. Capacitor 8 на Android передає його змінною
 * --safe-area-inset-top; у браузерах — через env(safe-area-inset-top).
 */
function readSafeTopCss() {
  try {
    const fromVar = parseCssPx(getComputedStyle(document.documentElement).getPropertyValue('--safe-area-inset-top'));
    if (fromVar > 0) return fromVar;
    const probe = document.createElement('div');
    probe.style.cssText = 'position:fixed;top:0;left:0;visibility:hidden;padding-top:env(safe-area-inset-top)';
    document.body.appendChild(probe);
    const fromEnv = parseCssPx(getComputedStyle(probe).paddingTop);
    probe.remove();
    return fromEnv;
  } catch {
    return 0;
  }
}

/** Таймер і score справа вгорі, серця і шкала досвіду зліва. Слухає подію 'hud:update' сцени Game. */
export default class HudScene extends Phaser.Scene {
  constructor() {
    super('Hud');
  }

  create() {
    const { width, height } = this.scale;
    const cssHeight = this.game.canvas.getBoundingClientRect().height;
    // усе в HUD зсувається нижче вирізу камери
    const top = PAD + safeTopGamePx(readSafeTopCss(), cssHeight, height);
    this.top = top;
    this.timeText = this.add.text(width - RIGHT_PAD, top, '00:00', TEXT_STYLE).setOrigin(1, 0);
    this.scoreText = this.add.text(width - RIGHT_PAD, top + 44, 'SCORE 0', TEXT_STYLE).setOrigin(1, 0);
    this.stepsText = this.add.text(width - PAD, top + 88, '', STEPS_STYLE).setOrigin(1, 0);
    // режим налаштувань: набір видно, щоб відгук був прив'язаний до чисел («Норма» — без напису)
    const tName = presetName(tuning());
    this.tuningText = this.add.text(width - PAD, top + 128, isDefault(tuning()) ? '' : L(`Складність: ${tn(tName)}`, `Difficulty: ${tn(tName)}`), SMALL_STYLE).setOrigin(1, 0).setAlpha(0.75);

    // серця до максимуму картки «Додаткове життя»; зайві сховані. Останнє місце — чорне серце броні
    this.hearts = [];
    for (let i = 0; i < BALANCE.skills.extraLife.maxLives + BALANCE.zombieLoot.boneArmor.maxLives; i++) { // + серце «Кістяного панцира» (трофеї-5)
      this.hearts.push(this.add.image(PAD + 16 + i * HEART_STEP, top + 14, 'heart'));
    }
    this.armorHeart = this.add.image(0, top + 14, 'heartArmor').setVisible(false); // помаранчево-коричневе (фідбек-6; було чорне)
    // біом 5: тимчасове серце з гнилої плоті — тремтить і згасає разом з таймером
    this.rotHeart = this.add.image(0, top + 14, 'heartRot').setVisible(false);
    this.rotY = top + 14;
    this.tweens.add({ targets: this.rotHeart, angle: { from: -9, to: 9 }, duration: 90, yoyo: true, repeat: -1 });
    this.createInvisButton();
    this.createSwitchButton();
    this.createFormButtons();
    this.pauseGfx = this.add.graphics().setDepth(5);
    this.drawPause();
    this.xpBar = this.add.graphics();
    this.levelText = this.add.text(PAD + XP_BAR.w + 12, this.xpBarY() - 6, 'LV 1', SMALL_STYLE);

    this.update_({ timeSec: 0, score: 0, lives: BALANCE.maxLives, maxLives: BALANCE.maxLives, level: 1, xp: 0, xpToNext: BALANCE.xpBase });

    this.bossBar = this.add.graphics();
    this.bossLabel = this.add.text(width / 2, this.bossBarY() - 4, '', SMALL_STYLE).setOrigin(0.5, 1).setVisible(false);
    this.banner = this.add.text(width / 2, height * 0.38, '', BANNER_STYLE).setOrigin(0.5).setAlpha(0).setDepth(10);
    // тост досягнення: угорі під смугою боса, тапи не ловить (не interactive); кілька — по черзі
    this.toast = this.add.text(width / 2, this.toastY(), '', TOAST_STYLE).setOrigin(0.5, 0).setAlpha(0).setDepth(9);
    this.toastQueue = [];
    this.toastBusy = false;

    const onResize = () => {
      const w = this.scale.width;
      this.timeText.setX(w - RIGHT_PAD);
      this.scoreText.setX(w - RIGHT_PAD);
      this.drawPause();
      this.stepsText.setX(w - PAD);
      this.tuningText.setX(w - PAD);
      this.toast.setX(w / 2);
      this.bossLabel.setX(w / 2);
      this.banner.setPosition(w / 2, this.scale.height * 0.38);
      this.updateBoss(this.lastBoss);
      this.drawInvis(this.lastInvis);
      this.drawSwitch(this.lastSlots);
      this.drawForms(this.lastForms);
    };
    this.scale.on(Phaser.Scale.Events.RESIZE, onResize);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.scale.off(Phaser.Scale.Events.RESIZE, onResize));

    const game = this.scene.get('Game');
    const onUpdate = (s) => this.update_(s);
    const onBoss = (b) => this.updateBoss(b);
    const onBanner = (b) => this.showBanner(b);
    game.events.on('hud:update', onUpdate);
    game.events.on('hud:boss', onBoss);
    game.events.on('hud:banner', onBanner);
    const onToast = (title) => this.queueToast(title);
    game.events.on('hud:toast', onToast);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      game.events.off('hud:update', onUpdate);
      game.events.off('hud:boss', onBoss);
      game.events.off('hud:banner', onBanner);
      game.events.off('hud:toast', onToast);
    });
  }

  xpBarY() {
    return this.top - PAD + XP_BAR.y;
  }

  bossBarY() {
    return this.top - PAD + BOSS_BAR.y;
  }

  /** Плашка посеред екрана на ms мс (поява боса). Тапи не ловить. */
  showBanner({ text, ms }) {
    this.tweens.killTweensOf(this.banner);
    this.banner.setText(text);
    const fit = fitScale(this.banner.width, this.scale.width * 0.96); // фідбек-17: «МІНІ-БОС: Вулканічний ведмідь» ширше за екран
    this.banner.setAlpha(0).setScale(0.8 * fit);
    this.tweens.add({ targets: this.banner, alpha: 1, scale: fit, duration: BANNER_FADE_MS, ease: 'Back.Out' });
    this.tweens.add({ targets: this.banner, alpha: 0, delay: ms - BANNER_FADE_MS, duration: BANNER_FADE_MS });
  }

  toastY() {
    return this.bossBarY() + BOSS_BAR.h + 16;
  }

  /** Тост «Досягнення: …» на toastMs; наступний — після попереднього. */
  queueToast(title) {
    this.toastQueue.push(title);
    if (!this.toastBusy) this.nextToast();
  }

  nextToast() {
    const title = this.toastQueue.shift();
    this.toastBusy = title !== undefined;
    if (!this.toastBusy) return;
    const ms = BALANCE.meta.toastMs;
    this.toast.setText(L(`Досягнення: ${title}`, `Achievement: ${tn(title)}`)).setAlpha(0);
    this.tweens.add({ targets: this.toast, alpha: 1, duration: TOAST_FADE_MS });
    this.tweens.add({ targets: this.toast, alpha: 0, delay: ms - TOAST_FADE_MS, duration: TOAST_FADE_MS, onComplete: () => this.nextToast() });
  }

  /** Смуга HP боса; null — сховати. */
  updateBoss(b) {
    this.lastBoss = b;
    this.bossBar.clear();
    this.bossLabel.setVisible(!!b);
    if (!b) return;
    const label = bossLabel(b.name, this.scene.get('Game')?.loop ?? 0); // фідбек-10: рівень з 2-го кола
    this.bossLabel.setText(b.defeated ? L(`${label} — ПЕРЕМОЖЕНО`, `${label} — DEFEATED`) : label).setColor(b.defeated ? '#ffd84a' : '#ffffff'); // фідбек-14 Б2
    const w = this.scale.width - 2 * PAD - 2 * BALANCE.wallWidth;
    const x = PAD + BALANCE.wallWidth;
    const k = Math.max(b.hp, 0) / b.maxHp;
    this.bossBar.fillStyle(0x000000, 0.6).fillRect(x, this.bossBarY(), w, BOSS_BAR.h);
    this.bossBar.fillStyle(b.invulnerable ? BOSS_IMMUNE_COLOR : BOSS_COLOR, 1).fillRect(x, this.bossBarY(), w * k, BOSS_BAR.h);
  }

  /** Кнопка паузи: лише малюнок. Тап ловить GameScene (inPauseButton) — так він точно не стане стрибком. */
  drawPause() {
    const b = pauseButton(this.scale.width, this.top);
    const h = b.size / 2;
    this.pauseGfx.clear();
    this.pauseGfx.fillStyle(0x000000, 0.45).fillRoundedRect(b.x - h, b.y - h, b.size, b.size, 12);
    this.pauseGfx.fillStyle(0xffffff, 0.9).fillRect(b.x - 14, b.y - 16, 10, 32).fillRect(b.x + 4, b.y - 16, 10, 32);
  }

  /** Кнопка «Невидимість»: з'являється, коли скіл узято; кільце показує перезарядку. */
  createInvisButton() {
    this.invisGfx = this.add.graphics().setDepth(5);
    this.invisLabel = this.add
      .text(0, 0, L('НЕВИД.', 'INVIS.'), { fontFamily: 'sans-serif', fontSize: '22px', fontStyle: 'bold', color: '#ffffff' })
      .setOrigin(0.5)
      .setDepth(6)
      .setVisible(false);
    this.invisZone = this.add.zone(0, 0, 1, 1).setInteractive().setDepth(6);
    this.invisZone.input.enabled = false;
    this.invisZone.on('pointerdown', () => this.scene.get('Game').events.emit('skill:invis'));
  }

  /** Етап 14: кнопка зброї — видно, коли зайняті обидва слоти; підпис — що в руках зараз. */
  createSwitchButton() {
    this.switchGfx = this.add.graphics().setDepth(5);
    this.switchLabel = this.add
      .text(0, 0, '', { fontFamily: 'sans-serif', fontSize: '18px', fontStyle: 'bold', color: '#ffffff', align: 'center', wordWrap: { width: 96 } })
      .setOrigin(0.5)
      .setDepth(6)
      .setVisible(false);
    this.switchZone = this.add.zone(0, 0, 1, 1).setInteractive().setDepth(6);
    this.switchZone.input.enabled = false;
    this.switchZone.on('pointerdown', () => this.scene.get('Game').events.emit('weapon:switch'));
  }

  drawSwitch(slots) {
    this.lastSlots = slots;
    this.switchGfx.clear();
    const on = !!slots;
    this.switchLabel.setVisible(on);
    this.switchZone.input.enabled = on;
    if (!on) return;
    const b = switchButton(this.scale.width, this.scale.height);
    this.switchZone.setPosition(b.x, b.y).setSize(2 * b.r + 24, 2 * b.r + 24);
    this.switchGfx.fillStyle(0x40301a, 0.75).fillCircle(b.x, b.y, b.r);
    this.switchGfx.lineStyle(6, 0xffb84a, 1).strokeCircle(b.x, b.y, b.r - 3);
    this.switchLabel.setPosition(b.x, b.y).setText(`⇄\n${slots.other}`);
  }

  /** Фідбек-8: кнопки трансформацій (рій / потяг / клони) зліва внизу; з «Напівкровкою» — до трьох стовпчиком. */
  createFormButtons() {
    this.formBtns = [0, 1, 2].map(() => {
      const gfx = this.add.graphics().setDepth(5);
      const label = this.add
        .text(0, 0, '', { fontFamily: 'sans-serif', fontSize: '20px', fontStyle: 'bold', color: '#ffffff' })
        .setOrigin(0.5)
        .setDepth(6)
        .setVisible(false);
      const zone = this.add.zone(0, 0, 1, 1).setInteractive().setDepth(6);
      zone.input.enabled = false;
      const btn = { gfx, label, zone, id: null };
      zone.on('pointerdown', () => btn.id && this.scene.get('Game').events.emit('skill:form', btn.id));
      return btn;
    });
  }

  drawForms(list) {
    this.lastForms = list;
    const COLORS = { swarm: 0x9cff57, train: 0xffd84a, clones: 0xffb0c8 };
    this.formBtns.forEach((btn, i) => {
      const f = list?.[i] ?? null;
      btn.gfx.clear();
      btn.id = f?.id ?? null;
      btn.label.setVisible(!!f);
      btn.zone.input.enabled = !!f;
      if (!f) return;
      const b = formButton(i, this.scale.width, this.scale.height);
      btn.zone.setPosition(b.x, b.y).setSize(2 * b.r + 24, 2 * b.r + 24);
      const ready = f.charge >= 1;
      const color = COLORS[f.id] ?? 0xffffff;
      btn.gfx.fillStyle(f.active ? color : ready ? 0x2a2a2a : 0x111111, f.active ? 0.5 : 0.75).fillCircle(b.x, b.y, b.r);
      btn.gfx.lineStyle(7, ready ? color : 0x5a5a5a, 1);
      btn.gfx.beginPath();
      btn.gfx.arc(b.x, b.y, b.r - 4, -Math.PI / 2, -Math.PI / 2 + 2 * Math.PI * Math.min(f.charge, 1), false);
      btn.gfx.strokePath();
      btn.label.setPosition(b.x, b.y).setText(f.label).setAlpha(ready || f.active ? 1 : 0.5);
    });
  }

  drawInvis(inv) {
    this.lastInvis = inv;
    this.invisGfx.clear();
    const on = !!inv;
    this.invisLabel.setVisible(on);
    this.invisZone.input.enabled = on;
    if (!on) return;
    const b = invisButton(this.scale.width, this.scale.height);
    this.invisZone.setPosition(b.x, b.y).setSize(2 * b.r + 24, 2 * b.r + 24);
    this.invisLabel.setPosition(b.x, b.y);
    const ready = inv.charge >= 1;
    this.invisGfx.fillStyle(inv.active ? 0x6a7cff : ready ? 0x2a2a6a : 0x1a1a1a, 0.75).fillCircle(b.x, b.y, b.r);
    this.invisGfx.lineStyle(8, ready ? 0xa8b8ff : 0x5a5a7a, 1);
    this.invisGfx.beginPath();
    this.invisGfx.arc(b.x, b.y, b.r - 4, -Math.PI / 2, -Math.PI / 2 + 2 * Math.PI * Math.min(inv.charge, 1), false);
    this.invisGfx.strokePath();
    this.invisLabel.setAlpha(ready || inv.active ? 1 : 0.5);
  }

  update_({ timeSec, score, lives, maxLives = BALANCE.maxLives, armor = null, temp = 0, invis = null, slots = null, forms = null, level, xp, xpToNext, steps = 0 }) {
    this.drawSwitch(slots);
    this.drawForms(forms);
    this.timeText.setText(formatTime(timeSec));
    this.stepsText.setText(steps > 0 ? `+${steps} ${stepsWord(steps)}` : '');
    this.scoreText.setText(`SCORE ${score}`);
    this.hearts.forEach((h, i) => h.setVisible(i < maxLives).setAlpha(i < lives ? 1 : 0.2));
    this.armorHeart.setVisible(!!armor).setAlpha(armor === 'on' ? 1 : 0.25).setX(PAD + 16 + maxLives * HEART_STEP);
    const rotSlot = maxLives + (armor ? 1 : 0);
    this.rotHeart.setVisible(temp > 0).setAlpha(0.35 + 0.65 * temp).setX(PAD + 16 + rotSlot * HEART_STEP);
    this.drawInvis(invis);
    this.levelText.setText(`LV ${level}`);

    const k = xpToNext > 0 ? Math.min(xp / xpToNext, 1) : 0;
    this.xpBar.clear();
    this.xpBar.fillStyle(0x000000, 0.5).fillRect(PAD, this.xpBarY(), XP_BAR.w, XP_BAR.h);
    this.xpBar.fillStyle(0x7ad3ff, 1).fillRect(PAD, this.xpBarY(), XP_BAR.w * k, XP_BAR.h);
  }
}
