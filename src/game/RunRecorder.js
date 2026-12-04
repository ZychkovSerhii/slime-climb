// Запис забігу гравця для статистики (systems/RunRecord.js): сам підписується на події сцени гри.
// Неактивний, якщо статистику вимкнено, у URL є параметри (?seed, ?hell=1… — дебаг) або гру веде автотест/бот
// (navigator.webdriver). Жоден обробник не кидає: збій запису не має ламати гру.
import * as Phaser from 'phaser';
import {
  finishRecord, loopKey, newRecord, recordBiomeTime, recordBoss, recordCharge, recordFps, recordGain, recordHit, recordJump,
  recordDamage, recordLives, recordOffer, recordPause, recordPauseTime, recordPick, recordSkill,
} from '../systems/RunRecord.js';
import { nextRunNo, statsEnabled } from '../systems/RunStats.js';
import { deviceInfo } from '../systems/DeviceInfo.js';
import { browserStorage } from '../systems/HighScore.js';
import { presetName, tuning } from '../systems/Tuning.js';
import { BUILD } from '../config/build.js';
import { hitSource } from './hitSource.js';

const defaultEnv = () => ({
  enabled: statsEnabled(browserStorage()),
  search: globalThis.location?.search ?? '',
  webdriver: Boolean(globalThis.navigator?.webdriver),
  nowMs: Date.now(),
  now: () => Date.now(),
  variant: presetName(tuning()),
  build: BUILD,
  dev: deviceInfo(),
  nextRunNo: () => nextRunNo(browserStorage()),
});

export default class RunRecorder {
  constructor(scene, env = defaultEnv()) {
    this.scene = scene;
    this.active = env.enabled && env.search === '' && !env.webdriver;
    if (!this.active) return;
    this.rec = newRecord({
      startedAtMs: env.nowMs, variant: env.variant, build: env.build, dev: env.dev ?? null, runNo: env.nextRunNo?.() ?? null,
    });
    this.fpsAt = -Infinity;
    this.wasPaused = false;
    this.now = env.now ?? (() => Date.now());
    this.pausedAt = null; // реальний час, коли відкрився оверлей паузи
    this.offerOpen = false; // вікно карток уже пораховане, чекаємо вибору
    this.lastT = scene.elapsedSec ?? 0; // для часу в біомі
    this.lastLives = scene.health?.lives ?? null;
    const safe = (f) => (...a) => {
      try {
        f(...a);
      } catch { /* статистика не важливіша за гру */ }
    };
    const on = {
      'player:hurt': safe((n, src) => { this.rec = recordHit(this.rec, scene.elapsedSec, src ?? hitSource(scene), this.biomeKey()); }),
      // LevelUpScene перебудовується при зміні розміру й шле ті самі картки ще раз — рахуємо вікно один раз до вибору
      'levelup:offered': safe((ids) => {
        if (!this.offerOpen) this.rec = recordOffer(this.rec, ids);
        this.offerOpen = true;
      }),
      'levelup:picked': safe((id) => {
        this.offerOpen = false;
        this.rec = recordPick(this.rec, id);
      }),
      'enemy:damaged': safe((src, n, isBoss) => { this.rec = recordDamage(this.rec, src, n, isBoss); }),
      'enemy:killed': safe((e) => { this.rec = recordBoss(this.rec, e?.type, 'killed', scene.elapsedSec, scene.loop ?? 0); }),
      'run:steps': safe((n, from) => { this.rec = recordGain(this.rec, 'stepsFrom', from, n); }),
      'run:xp': safe((n, from) => { this.rec = recordGain(this.rec, 'xpFrom', from, n); }),
      'skill:used': safe((id) => { this.rec = recordSkill(this.rec, id === 'invis' ? null : id); }),
      postupdate: safe(() => this.step()),
    };
    const onPlayer = {
      jumped: safe(() => { this.rec = recordJump(this.rec); }),
      chargeFired: safe(() => { this.rec = recordCharge(this.rec); }),
    };
    for (const [e, f] of Object.entries(on)) scene.events.on(e, f);
    const player = scene.player; // відписуємось від того самого, навіть якщо сцена вже його прибрала
    for (const [e, f] of Object.entries(onPlayer)) player?.on?.(e, f);
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      for (const [e, f] of Object.entries(on)) scene.events.off(e, f);
      for (const [e, f] of Object.entries(onPlayer)) player?.off?.(e, f);
    });
  }

  /** Біом поточного кола: 'cave' на 1-му, 'cave@2' на 2-му (RunRecord.loopKey). */
  biomeKey() {
    return this.scene.biome ? loopKey(this.scene.biome, this.scene.loop ?? 0) : null;
  }

  step() {
    const s = this.scene;
    const lives = s.health?.lives ?? null;
    if (lives !== this.lastLives && lives !== null) this.rec = recordLives(this.rec, lives);
    this.lastLives = lives;
    const dt = (s.elapsedSec ?? 0) - this.lastT;
    this.lastT = s.elapsedSec ?? 0;
    // пауза — лише оверлей «Продовжити» (кнопка паузи, згорнута гра), а не вікно рівня/трофеїв: їх видно в cards
    const paused = Boolean(s.pause?.overlayOpen) && !s.dead;
    if (paused && !this.wasPaused) {
      this.rec = recordPause(this.rec, s.pause?.reason);
      this.pausedAt = this.now();
    }
    if (!paused && this.wasPaused) this.closePause();
    this.wasPaused = paused;
    if (s.paused || s.dead) return;
    this.rec = recordBiomeTime(this.rec, this.biomeKey(), dt);
    if (s.bossActive && s.seg?.boss) this.rec = recordBoss(this.rec, s.seg.boss, 'reached', s.elapsedSec, s.loop ?? 0);
    if (s.elapsedSec - this.fpsAt >= 1) {
      this.fpsAt = s.elapsedSec;
      this.rec = recordFps(this.rec, s.game.loop.actualFps);
    }
  }

  /** Закрити відрізок паузи: його тривалість — у pauseSec. */
  closePause() {
    if (this.pausedAt == null) return;
    this.rec = recordPauseTime(this.rec, this.now() - this.pausedAt);
    this.pausedAt = null;
  }

  /** Рядок для черги (RunStats.enqueueRun) або null, якщо запис вимкнено чи зламався. outcome: 'dead' | 'quit'. */
  finish(outcome = 'dead') {
    if (!this.active) return null;
    try {
      const s = this.scene;
      this.closePause(); // «У меню» з паузи: пауза тривала до виходу
      return finishRecord(this.rec, {
        t: s.elapsedSec, steps: s.runSteps, distancePx: s.distancePx, biome: s.biome, stage: s.stage, loop: s.loop,
        maxLevel: s.progression.level, slots: [...(s.progression.arsenal?.slots ?? [])],
      }, outcome);
    } catch {
      return null;
    }
  }
}
