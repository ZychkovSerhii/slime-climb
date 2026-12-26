import * as Phaser from 'phaser';
import { browserStorage } from '../systems/HighScore.js';
import { sfx } from '../systems/Audio.js';
import { HEAL_LABELS, PRESETS, TUNING_FIELDS, loadTuning, presetName, saveTuning, stepField } from '../systems/Tuning.js';
import { backButton, button, rebuildOnResize, textStyle } from './ui.js';
import { screenBackground } from './widgets.js';
import { L, tn } from '../i18n/index.js';

const ROWS_GAP = 10; // просвіт між останнім рядком і підписом, px гри

/** Режим налаштувань складності: готові набори і множники по полях. Діє з наступного забігу. */
export default class TuningScene extends Phaser.Scene {
  constructor() {
    super('Tuning');
  }

  create() {
    rebuildOnResize(this, Phaser);
    this.storage = browserStorage();
    this.t = loadTuning(this.storage);
    this.draw();
  }

  /** Перемалювати весь екран після зміни. */
  draw() {
    this.children.removeAll(true);
    const { width, height } = this.scale;
    const cx = width / 2;
    screenBackground(this);
    this.add.text(cx, height * 0.05, L('Складність', 'Difficulty'), textStyle(60, '#9cff57')).setOrigin(0.5);
    this.add.text(cx, height * 0.1, L(`Набір: ${presetName(this.t)}`, `Preset: ${tn(presetName(this.t))}`), textStyle(34, '#ffd84a')).setOrigin(0.5);

    const presets = Object.values(PRESETS);
    presets.forEach((p, i) => {
      const x = cx + (i - (presets.length - 1) / 2) * (width * 0.3);
      const on = presetName(this.t) === p.name;
      button(this, x, height * 0.155, tn(p.name), () => this.set({ ...p.values }), on ? '#9cff57' : '#cfe8cf', 32);
    });

    const hint = this.add
      .text(cx, height * 0.865, L('Діє з наступного забігу.\nНабір видно в грі під рахунком.', 'Applies from the next run.\nThe preset is shown in-game under the score.'), textStyle(26, '#cccccc'))
      .setOrigin(0.5);
    // рядки ділять місце між наборами й підписом порівну: новий рядок не залізе на підпис (огляд 2026-12-22)
    const rowsTop = height * 0.19;
    const rowH = (hint.getBounds().top - ROWS_GAP - rowsTop) / TUNING_FIELDS.length;
    const top = rowsTop + rowH / 2;
    TUNING_FIELDS.forEach((f, i) => {
      const y = top + i * rowH;
      const v = this.t[f.key];
      const changed = f.options ? v !== 'game' : v !== 1;
      this.add.rectangle(cx, y, width - 40, rowH - 8, 0x000000, 0.35);
      this.add.text(36, y, tn(f.label), { ...textStyle(30, changed ? '#ffd84a' : '#ffffff'), align: 'left' }).setOrigin(0, 0.5);
      const valueText = f.options ? tn(HEAL_LABELS[v]) : `×${v.toFixed(1)}`;
      const vx = width - (f.options ? 200 : 160);
      this.add.text(vx, y, valueText, textStyle(f.options ? 26 : 30, changed ? '#ffd84a' : '#ffffff')).setOrigin(0.5);
      button(this, width - (f.options ? 360 : 270), y, '−', () => this.set(stepField(this.t, f.key, -1)), '#cfe8cf', 34);
      button(this, width - 56, y, '+', () => this.set(stepField(this.t, f.key, 1)), '#cfe8cf', 34);
    });

    backButton(this, this.sys.settings.data?.from ?? 'Menu'); // патч 2026-12-21: з налаштувань — назад у налаштування
  }

  set(t) {
    this.t = t;
    saveTuning(this.storage, t);
    sfx('jump');
    this.draw();
  }
}
