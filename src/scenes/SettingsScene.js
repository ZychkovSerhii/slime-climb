import * as Phaser from 'phaser';
import { browserStorage } from '../systems/HighScore.js';
import { isMusicMuted, isSfxMuted, setMusicMuted, setSfxMuted, sfx } from '../systems/Audio.js';
import { rebuildOnResize } from './ui.js';
import { FOOTER_H, HEADER_H, UI, bold, card, footerBack, header, screenBackground, segments, tapZone, toggle } from './widgets.js';
import { isDefault, loadTuning, presetName } from '../systems/Tuning.js';
import { setStatsEnabled, statsEnabled } from '../systems/RunStats.js';
import { patchNotes, patchNotesOpen } from '../patchnotes/index.js';
import { L, getLang, setLang, tn } from '../i18n/index.js';
import { buzz, canVibrate, setVibration, vibrationOn } from '../systems/Haptics.js';

const PAD = 28;
const ROW_H = 92;
const CAPTION_H = 50;
const GAP = 16; // між картками
const MIN_ROW = 74;

/**
 * Налаштування за гаєчним ключем меню. Патч 2026-12-26: картки за темами (звук, гра, інше), перемикачі замість
 * «увімк./вимк.» у написі, мова — двома сегментами. Рядки — в this.rows за id: { label, on(), tap() } (для страховок).
 */
export default class SettingsScene extends Phaser.Scene {
  constructor() {
    super('Settings');
  }

  create() {
    rebuildOnResize(this, Phaser);
    const { width, height } = this.scale;
    this.rows = {};
    screenBackground(this);
    header(this, L('Налаштування', 'Settings'));

    const groups = this.groups();
    const count = groups.reduce((n, g) => n + g.rows.length, 0);
    const room = height - HEADER_H - FOOTER_H - groups.length * (CAPTION_H + GAP);
    const rowH = Math.max(MIN_ROW, Math.min(ROW_H, room / count)); // низький екран — рядки нижчі
    let y = HEADER_H;
    for (const g of groups) {
      this.add.text(PAD + 10, y + CAPTION_H / 2 + 4, g.title, bold(24, UI.dim)).setOrigin(0, 0.5);
      y += CAPTION_H;
      card(this, PAD, y, width - 2 * PAD, g.rows.length * rowH);
      g.rows.forEach((r, i) => this.drawRow(r, y + i * rowH, rowH, i > 0));
      y += g.rows.length * rowH + GAP;
    }
    footerBack(this);
  }

  groups() {
    const storage = browserStorage();
    const tuning = loadTuning(storage);
    const sound = [
      { id: 'music', label: L('Музика', 'Music'), on: () => !isMusicMuted(), set: (v) => setMusicMuted(!v) },
      // одразу чути й відчутно, що ввімкнено
      { id: 'sfx', label: L('Звуки', 'Sounds'), on: () => !isSfxMuted(), set: (v) => (setSfxMuted(!v), sfx('gift')) },
    ];
    if (canVibrate()) {
      sound.push({ id: 'vibration', label: L('Вібрація', 'Vibration'), on: () => vibrationOn(storage), set: (v) => (setVibration(storage, v), buzz('hurt', storage)) });
    }
    return [
      { title: L('ЗВУК', 'SOUND'), rows: sound },
      {
        title: L('ГРА', 'GAME'),
        rows: [
          { id: 'tuning', label: L('Складність', 'Difficulty'), value: tn(presetName(tuning)), color: isDefault(tuning) ? UI.dim : UI.goldText, open: () => this.scene.start('Tuning', { from: 'Settings' }) },
          { id: 'lang', label: L('Мова', 'Language') },
        ],
      },
      {
        title: L('ІНШЕ', 'OTHER'),
        rows: [
          { id: 'notes', label: L('Що нового', "What's new"), value: '', open: () => patchNotes().open() },
          // статистика забігів (2026-11-28): анонімний запис кожної смерті для балансу; вимкнення стирає чергу
          { id: 'stats', label: L('Статистика', 'Statistics'), hint: L('Анонімні дані про забіги, щоб правити баланс', 'Anonymous run data that helps balance the game'), on: () => statsEnabled(storage), set: (v) => setStatsEnabled(storage, v) },
        ],
      },
    ];
  }

  drawRow(r, y, h, divider) {
    const { width } = this.scale;
    const right = width - PAD - 28;
    const cy = y + h / 2;
    if (divider) this.add.rectangle(width / 2, y, width - 2 * PAD - 48, 2, UI.line, 0.6);
    this.add.text(PAD + 28, r.hint ? cy - 15 : cy, r.label, bold(32)).setOrigin(0, 0.5);
    if (r.hint) this.add.text(PAD + 28, cy + 20, r.hint, { ...bold(19, UI.dim), fontStyle: 'normal' }).setOrigin(0, 0.5);
    if (r.id === 'lang') {
      segments(this, right - 300, cy - 29, 300, 58, [{ id: 'uk', label: 'UA' }, { id: 'en', label: 'EN' }], getLang(), (id) => this.pickLang(id), 26);
      return;
    }
    let tap = r.open;
    if (r.set) {
      const t = toggle(this, right - 46, cy, r.on());
      tap = () => {
        r.set(!r.on());
        t.set(r.on());
      };
    } else {
      this.add.text(right, cy - 3, '›', bold(48, UI.dim)).setOrigin(1, 0.5);
      if (r.value) this.add.text(right - 36, cy, r.value, bold(28, r.color)).setOrigin(1, 0.5);
    }
    this.rows[r.id] = { label: r.label, on: r.on, tap };
    tapZone(this, PAD, y, width - 2 * PAD, h, () => !patchNotesOpen() && tap());
  }

  pickLang(id) {
    setLang(id);
    // Частина текстів (повідомлення оверлеїв, підписи) збирається при завантаженні модулів —
    // чесно перемкнути все можна лише перезавантаженням сторінки. Прогрес у localStorage, тож нічого не губиться.
    if (typeof location !== 'undefined' && location.reload) location.reload();
    else this.scene.restart();
  }
}
