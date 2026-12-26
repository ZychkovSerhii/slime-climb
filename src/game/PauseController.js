import { BALANCE } from '../config/balance.js';
import { resumeAudio, stopMusic, suspendAudio } from '../systems/Audio.js';
import { recordResult } from '../systems/HighScore.js';
import { showBanner } from '../ads/AdService.js';
import { enqueueRun } from '../systems/RunStats.js';
import { enqueueResult } from '../systems/Leaderboard.js';
import { LEADERBOARD_URL } from '../config/leaderboard.js';
import { leaderboardEntry } from './endRun.js';
import { bugReport } from '../bugreport/index.js';
import BugJournal from './BugJournal.js';
import { L } from '../i18n/index.js';

const MENU_LABEL = () => L('У меню', 'To menu');
const MENU_CONFIRM = () => L('Точно вийти?', 'Really quit?');
const MENU_DY = 150; // кнопка «У меню» нижче «Продовжити»
const BUG_DY = 270; // «Баг?» (фідбек-14, етап 0б) — ще нижче й дрібніше: щоб не тиснули замість «Продовжити»

/**
 * Пауза забігу: оверлей «Продовжити» / «У меню» / «Баг?», згортання вкладки, вихід у меню.
 * Сам прапорець лишається в scene.paused — його читають сутності й HUD.
 * Від сцени бере: paused, dead, score, storage, levelUpOpen, introOpen, inputBlockedUntil.
 */
export default class PauseController {
  constructor(scene) {
    this.scene = scene;
    this.banner = null; // заглушка банера, поки відкрита пауза (фідбек-7)
    const { width, height } = scene.scale;
    // «У меню» (відгук після етапу 10): закінчити забіг з паузи. Перший тап перепитує — щоб випадковий не губив забіг.
    this.menuBtn = scene.add
      .text(width / 2, height / 2 + MENU_DY, MENU_LABEL(), {
        fontFamily: 'sans-serif',
        fontSize: '44px',
        color: '#cfe8cf',
        backgroundColor: '#000000aa',
        padding: { x: 32, y: 18 },
      })
      .setOrigin(0.5)
      .setDepth(1000)
      .setVisible(false)
      .setInteractive({ useHandCursor: true });
    this.menuBtn.on('pointerdown', (pointer, x, y, event) => {
      event?.stopPropagation?.();
      if (this.menuBtn.text === MENU_LABEL()) {
        this.menuBtn.setText(MENU_CONFIRM()).setColor('#ffd84a');
        return;
      }
      this.quitToMenu();
    });
    // «Баг?»: журнал останніх 30 с пишеться завжди (лише в пам'яті), звіт іде, лише коли гравець надішле форму
    this.journal = new BugJournal(scene);
    this.bugBtn = scene.add
      .text(width / 2, height / 2 + BUG_DY, L('Баг?', 'Bug?'), {
        fontFamily: 'sans-serif',
        fontSize: '32px',
        color: '#ffb0a0',
        backgroundColor: '#000000aa',
        padding: { x: 24, y: 12 },
      })
      .setOrigin(0.5)
      .setDepth(1000)
      .setVisible(false)
      .setInteractive({ useHandCursor: true });
    this.bugBtn.on('pointerdown', (pointer, x, y, event) => {
      event?.stopPropagation?.();
      this.openBugReport();
    });
    this.overlay = scene.add
      .text(width / 2, height / 2, L('Продовжити', 'Continue'), {
        fontFamily: 'sans-serif',
        fontSize: '64px',
        color: '#ffffff',
        backgroundColor: '#000000aa',
        padding: { x: 40, y: 24 },
      })
      .setOrigin(0.5)
      .setDepth(1000)
      .setVisible(false)
      .setInteractive({ useHandCursor: true });
    this.overlay.on('pointerdown', (pointer, x, y, event) => {
      event?.stopPropagation?.();
      this.overlay.setVisible(false);
      this.menuBtn.setVisible(false);
      this.bugBtn.setVisible(false);
      this.hideAd();
      resumeAudio();
      scene.inputBlockedUntil = scene.game.loop.time + BALANCE.tapGuardMs;
      // під час вибору картки чи представлення боса гра лишається на паузі, доки вони відкриті
      if (!scene.levelUpOpen && !scene.introOpen) this.set(false);
    });
  }

  /** Чи відкрито оверлей «Продовжити» (застосунок згортали). */
  get overlayOpen() {
    return this.overlay.visible;
  }

  /** Згортання вкладки/застосунку ставить паузу з оверлеєм; відписка — на SHUTDOWN сцени. */
  watchVisibility() {
    const onVisibility = () => {
      if (document.hidden) this.openOverlay('app');
    };
    document.addEventListener('visibilitychange', onVisibility);
    this.scene.events.once('shutdown', () => document.removeEventListener('visibilitychange', onVisibility));
  }

  /**
   * Пауза з кнопкою «Продовжити». reason — для статистики, хто її відкрив: 'button' (кнопка паузи), 'app' (згортання
   * застосунку чи вкладки), 'back' (Android «Назад»). Повторний виклик при відкритому оверлеї причину не міняє.
   */
  openOverlay(reason = 'app') {
    // смерть уже настала, на екрані «Тебе вбив: …»: продовжувати нічого — одразу GAME OVER, там і збережеться результат
    const { scene } = this;
    if (scene.dead && scene.scene.isActive('Death')) {
      scene.scene.get('Death').finish();
      return;
    }
    if (!this.overlay.visible) this.reason = reason;
    this.set(true);
    suspendAudio();
    this.overlay.setVisible(true);
    this.menuBtn.setVisible(true).setText(MENU_LABEL()).setColor('#cfe8cf');
    this.bugBtn.setVisible(true);
    this.hideAd();
    this.banner = showBanner(this.scene);
  }

  /** «Баг?»: знімок стану й скриншот без кнопок паузи, далі — форма поверх гри. Гра лишається на паузі. */
  async openBugReport() {
    if (this.bugBusy) return;
    this.bugBusy = true;
    const snapshot = this.journal.snapshot();
    const shot = await this.journal.screenshot([this.overlay, this.menuBtn, this.bugBtn]);
    this.bugBusy = false;
    if (!this.scene.scene.isActive()) return; // поки знімали, гравець пішов у меню
    bugReport().open({ snapshot, shot });
  }

  hideAd() {
    this.banner?.destroy();
    this.banner = null;
  }

  /** Закінчити забіг з паузи: рекорд і результат для таблиці лідерів зберігаються (Шаги й лічильники вже записані при вбивствах), далі — меню. */
  quitToMenu() {
    const scene = this.scene;
    // уже мертвий (GAME OVER не відкрився) — усе одно виходимо: «У меню» не має бути глухим кутом (фідбек-6)
    if (!scene.dead) {
      recordResult(scene.storage, scene.score);
      // таблиця лідерів: вихід з паузи — теж результат (2026-12-04: 23-хв забіг до цього губився); відправить меню (MenuScene → flush)
      const lb = leaderboardEntry(scene);
      if (lb.eligible && LEADERBOARD_URL) enqueueResult(scene.storage, lb);
      // статистика: кинутий забіг теж видно (відправить меню — MenuScene.flushRuns)
      enqueueRun(scene.storage, scene.recorder?.finish('quit') ?? null);
    }
    scene.dead = true;
    this.hideAd();
    stopMusic();
    resumeAudio();
    for (const key of ['Hud', 'LevelUp', 'BossIntro', 'Finale']) scene.scene.stop(key);
    scene.scene.start('Menu');
  }

  /** Ставить/знімає паузу фізики, таймерів, твінів і логіки update. */
  set(paused) {
    const scene = this.scene;
    scene.paused = paused;
    if (paused) {
      scene.physics.pause();
      scene.tweens.pauseAll();
      scene.anims.pauseAll();
    } else {
      scene.physics.resume();
      scene.tweens.resumeAll();
      scene.anims.resumeAll();
    }
    scene.time.paused = paused;
  }

  relayout() {
    const { width, height } = this.scene.scale;
    this.overlay.setPosition(width / 2, height / 2);
    this.menuBtn.setPosition(width / 2, height / 2 + MENU_DY);
    this.bugBtn.setPosition(width / 2, height / 2 + BUG_DY);
    if (this.banner) {
      this.hideAd();
      this.banner = showBanner(this.scene);
    }
  }
}
