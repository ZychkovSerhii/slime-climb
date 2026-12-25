import * as Phaser from 'phaser';
import { browserStorage } from '../systems/HighScore.js';
import { isMusicMuted, isSfxMuted, setMusicMuted, setSfxMuted, sfx } from '../systems/Audio.js';
import { backButton, button, rebuildOnResize, textStyle } from './ui.js';
import { isDefault, loadTuning, presetName } from '../systems/Tuning.js';
import { setStatsEnabled, statsEnabled } from '../systems/RunStats.js';
import { patchNotes, patchNotesOpen } from '../patchnotes/index.js';
import { L, getLang, setLang, tn } from '../i18n/index.js';
import { buzz, canVibrate, setVibration, vibrationOn } from '../systems/Haptics.js';

/**
 * Патч 2026-12-21, етап Б: налаштування за гаєчним ключем меню — музика, звуки, вібрація, складність, мова (UK/EN),
 * анонімна статистика забігів і «Що нового». Раніше все це лежало кнопками на головному екрані.
 */
export default class SettingsScene extends Phaser.Scene {
  constructor() {
    super('Settings');
  }

  create() {
    rebuildOnResize(this, Phaser);
    const { width, height } = this.scale;
    const cx = width / 2;
    const storage = browserStorage();
    const onOff = (on) => (on ? L('увімк.', 'on') : L('вимк.', 'off'));

    this.add.text(cx, height * 0.1, L('Налаштування', 'Settings'), textStyle(64, '#9cff57')).setOrigin(0.5);

    const rows = [];
    const row = (label, onTap, color) => {
      const b = button(this, cx, height * (0.22 + rows.length * 0.09), label(), () => {
        if (patchNotesOpen()) return;
        onTap();
        b.setText(label());
      }, color);
      rows.push(b);
      return b;
    };
    row(() => L(`Музика: ${onOff(!isMusicMuted())}`, `Music: ${onOff(!isMusicMuted())}`), () => setMusicMuted(!isMusicMuted()));
    row(() => L(`Звуки: ${onOff(!isSfxMuted())}`, `Sounds: ${onOff(!isSfxMuted())}`), () => {
      setSfxMuted(!isSfxMuted());
      sfx('gift'); // одразу чути, що звук увімкнено
    });
    if (canVibrate()) {
      row(() => L(`Вібрація: ${onOff(vibrationOn(storage))}`, `Vibration: ${onOff(vibrationOn(storage))}`), () => {
        setVibration(storage, !vibrationOn(storage));
        buzz('hurt', storage); // одразу відчутно, що ввімкнено
      });
    }
    const tuning = loadTuning(storage);
    row(() => L(`Складність: ${presetName(tuning)}`, `Difficulty: ${tn(presetName(tuning))}`), () => this.scene.start('Tuning', { from: 'Settings' }),
      isDefault(tuning) ? undefined : '#ffd84a');
    row(() => L('Мова: Українська', 'Language: English'), () => {
      setLang(getLang() === 'en' ? 'uk' : 'en');
      // Частина текстів (повідомлення оверлеїв, підписи) збирається при завантаженні модулів —
      // чесно перемкнути все можна лише перезавантаженням сторінки. Прогрес у localStorage, тож нічого не губиться.
      if (typeof location !== 'undefined' && location.reload) location.reload();
      else this.scene.restart();
    });
    // статистика забігів (2026-11-28): анонімний запис кожної смерті для балансу; вимкнення стирає чергу
    row(() => L(`Статистика: ${onOff(statsEnabled(storage))}`, `Statistics: ${onOff(statsEnabled(storage))}`), () => setStatsEnabled(storage, !statsEnabled(storage)));
    row(() => L('Що нового', "What's new"), () => patchNotes().open());

    backButton(this);
  }
}
