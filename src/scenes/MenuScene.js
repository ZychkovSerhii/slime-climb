import * as Phaser from 'phaser';
import { browserStorage, loadHighScore } from '../systems/HighScore.js';
import { accessorySprite, loadMeta, skinSprite, unclaimedCount } from '../systems/Meta.js';
import { playMusic } from '../systems/Audio.js';
import { badge, iconButton, textStyle } from './ui.js';
import { codex, codexOpen } from '../codex/index.js';
import { isDefault, loadTuning } from '../systems/Tuning.js';
import { leaderboard, leaderboardOpen } from '../leaderboard/index.js';
import { flush, shouldAskNick } from '../systems/Leaderboard.js';
import { flushRuns } from '../systems/RunStats.js';
import { flushReports } from '../systems/BugReport.js';
import { LEADERBOARD_URL, REQUEST_TIMEOUT_MS } from '../config/leaderboard.js';
import { patchNotes, patchNotesOpen } from '../patchnotes/index.js';
import { markPatchNotesSeen, shouldShowPatchNotes } from '../systems/PatchNotes.js';
import { firstNick, firstNickOpen } from '../firstnick/index.js';
import { L } from '../i18n/index.js';
import MenuDemoView from './MenuDemoView.js';
import { BALANCE } from '../config/balance.js';

const ICON_SCALE = 2; // іконка 48 px → 96 px
const CORNER_Y = 70; // іконки в кутах: від верху
const CORNER_X = BALANCE.wallWidth + 50; // і від краю — повз стіну

/**
 * Патч 2026-12-21, етап Б: лаконічне меню. На фоні слайм стрибає від шипів (MenuDemoView); назва, рекорд і
 * «Тапни, щоб почати»; у кутах — Кроки (монета) і гаєчний ключ (налаштування: музика, звуки, складність, мова,
 * статистика, «Що нового»); знизу іконки: магазин, досягнення, кубок-лідери, книжка-довідник.
 */
export default class MenuScene extends Phaser.Scene {
  constructor() {
    super('Menu');
  }

  create() {
    // зміна розміру екрана → перебудувати екран
    const onResize = () => this.scene.restart(undefined);
    this.scale.once(Phaser.Scale.Events.RESIZE, onResize);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.scale.off(Phaser.Scale.Events.RESIZE, onResize));

    const { width, height } = this.scale;
    const cx = width / 2;
    const storage = browserStorage();
    const best = loadHighScore(storage);
    const meta = loadMeta(storage);

    new MenuDemoView(this, skinSprite(meta), accessorySprite(meta));

    this.add.text(cx, height * 0.3, 'Slime Climb', textStyle(96, '#9cff57')).setOrigin(0.5).setStroke('#0b1610', 10);
    const record = best > 0 ? L(`Рекорд ${best}`, `Best ${best}`) : L('Рекорду ще немає', 'No record yet');
    this.add.text(cx, height * 0.38, record, textStyle(40)).setOrigin(0.5).setStroke('#0b1610', 6);
    const hint = this.add.text(cx, height * 0.56, L('Тапни, щоб почати', 'Tap to start'), textStyle(48)).setOrigin(0.5).setStroke('#0b1610', 6);
    this.tweens.add({ targets: hint, alpha: 0.35, duration: 700, yoyo: true, repeat: -1 });

    // кути: Кроки (не кнопка) і налаштування
    const coin = this.add.image(CORNER_X, CORNER_Y, 'iconCoin', 0).setScale(ICON_SCALE * 0.9);
    this.add.text(coin.x + coin.displayWidth / 2 + 12, CORNER_Y, `${meta.steps}`, textStyle(44, '#ffd84a')).setOrigin(0, 0.5).setStroke('#0b1610', 6);
    const settingsBtn = iconButton(this, width - CORNER_X, CORNER_Y, 'iconWrench', () => this.scene.start('Settings'), ICON_SCALE);
    // складність не «Норма» — жовта цятка на ключі (рекорди й досягнення рахуються на будь-якому наборі)
    if (!isDefault(loadTuning(storage))) badge(this, settingsBtn, '');

    // нижній ряд іконок — рівно між стінами, але не ширше 720 px (планшет у ландшафті); вузький екран — іконки менші
    const row = Math.min(width - 2 * BALANCE.wallWidth - 40, 720);
    const xs = [0, 1, 2, 3].map((i) => cx - row / 2 + (row * (i + 0.5)) / 4);
    const scale = Math.min(ICON_SCALE, row / 4 / (48 * 1.2));
    const y = height * 0.88;
    const shopBtn = iconButton(this, xs[0], y, 'iconShop', () => this.scene.start('Shop'), scale);
    const achBtn = iconButton(this, xs[1], y, 'iconMedal', () => this.scene.start('Achievements'), scale);
    const waiting = unclaimedCount(meta);
    if (waiting > 0) badge(this, achBtn, String(waiting));
    // довідник (етап 7) і «Лідери» (етап 12) — HTML-шари поверх гри; поки вони відкриті, тап по меню не стартує гру
    const lbBtn = iconButton(this, xs[2], y, 'iconCup', () => leaderboard().open(), scale);
    const codexBtn = iconButton(this, xs[3], y, 'iconBook', () => codex().open(), scale);

    // результат, що не пішов офлайн, — спробувати ще раз (без очікування)
    flush(storage, { url: LEADERBOARD_URL, timeoutMs: REQUEST_TIMEOUT_MS });
    flushRuns(storage, { url: LEADERBOARD_URL, timeoutMs: REQUEST_TIMEOUT_MS });
    flushReports(storage, { url: LEADERBOARD_URL, timeoutMs: REQUEST_TIMEOUT_MS }); // звіти «Баг?», що чекали мережі

    playMusic('menu');

    if (new URLSearchParams(window.location.search).get('codex') === '1' && !this.registry.get('codexShown')) {
      this.registry.set('codexShown', true);
      codex().open();
    }

    // фідбек-8: «Що нового» — саме при першому запуску після оновлення, далі — у налаштуваннях
    // під автотестами (navigator.webdriver) вікно не вискакує, щоб не ловило тапи страховок; ?notes=1 — показати примусово
    const params = new URLSearchParams(window.location.search);
    const forceNotes = params.get('notes') === '1';
    // фідбек-14 етап 1в: при першому вході — «Як тебе звати?» (раз; після «Що нового», щоб не два вікна разом); ?nick=1 — примусово
    const forceNick = params.get('nick') === '1' && !this.registry.get('nickShown');
    if (forceNick) this.registry.set('nickShown', true);
    const askNick = () => {
      if (firstNickOpen()) return; // меню перебудувалось (поворот екрана), а вікно вже відкрите
      if (forceNick || (LEADERBOARD_URL && !navigator.webdriver && shouldAskNick(storage))) firstNick().open();
    };
    if (forceNotes || (!navigator.webdriver && shouldShowPatchNotes(storage))) {
      patchNotes().open(() => {
        markPatchNotesSeen(storage);
        askNick();
      });
    } else askNick();

    const buttons = [shopBtn, achBtn, codexBtn, lbBtn, settingsBtn];

    // тап будь-де, крім кнопок, — старт гри
    let started = false;
    this.input.on('pointerdown', (pointer, over) => {
      if (started || codexOpen() || leaderboardOpen() || patchNotesOpen() || firstNickOpen() || over.some((o) => buttons.includes(o))) return;
      started = true;
      this.scene.start('Game');
    });
  }
}
