// Запис забігу гравця для статистики (systems/RunRecord.js): сам підписується на події сцени гри.
// Неактивний, якщо статистику вимкнено, у URL є параметри (?seed, ?hell=1… — дебаг) або гру веде автотест/бот
// (navigator.webdriver). Жоден обробник не кидає: збій запису не має ламати гру.
import * as Phaser from 'phaser';
import { finishRecord, newRecord, recordBoss, recordFps, recordHit, recordPick } from '../systems/RunRecord.js';
import { statsEnabled } from '../systems/RunStats.js';
import { browserStorage } from '../systems/HighScore.js';
import { presetName, tuning } from '../systems/Tuning.js';
import { BUILD } from '../config/build.js';
import { hitSource } from './hitSource.js';

const defaultEnv = () => ({
  enabled: statsEnabled(browserStorage()),
  search: globalThis.location?.search ?? '',
  webdriver: Boolean(globalThis.navigator?.webdriver),
  nowMs: Date.now(),
  variant: presetName(tuning()),
  build: BUILD,
});

export default class RunRecorder {
  constructor(scene, env = defaultEnv()) {
    this.scene = scene;
    this.active = env.enabled && env.search === '' && !env.webdriver;
    if (!this.active) return;
    this.rec = newRecord({ startedAtMs: env.nowMs, variant: env.variant, build: env.build });
    this.fpsAt = -Infinity;
    const safe = (f) => (...a) => {
      try {
        f(...a);
      } catch { /* статистика не важливіша за гру */ }
    };
    const on = {
      'player:hurt': safe(() => { this.rec = recordHit(this.rec, scene.elapsedSec, hitSource(scene)); }),
      'levelup:picked': safe((id) => { this.rec = recordPick(this.rec, id); }),
      'enemy:killed': safe((e) => { this.rec = recordBoss(this.rec, e?.type, 'killed', scene.elapsedSec); }),
      postupdate: safe(() => this.step()),
    };
    for (const [e, f] of Object.entries(on)) scene.events.on(e, f);
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      for (const [e, f] of Object.entries(on)) scene.events.off(e, f);
    });
  }

  step() {
    const s = this.scene;
    if (s.paused || s.dead) return;
    if (s.bossActive && s.seg?.boss) this.rec = recordBoss(this.rec, s.seg.boss, 'reached', s.elapsedSec);
    if (s.elapsedSec - this.fpsAt >= 1) {
      this.fpsAt = s.elapsedSec;
      this.rec = recordFps(this.rec, s.game.loop.actualFps);
    }
  }

  /** Рядок для черги (RunStats.enqueueRun) або null, якщо запис вимкнено чи зламався. */
  finish() {
    if (!this.active) return null;
    try {
      const s = this.scene;
      return finishRecord(this.rec, {
        t: s.elapsedSec, steps: s.runSteps, distancePx: s.distancePx, biome: s.biome, stage: s.stage, loop: s.loop,
        maxLevel: s.progression.level, slots: [...(s.progression.arsenal?.slots ?? [])],
      });
    } catch {
      return null;
    }
  }
}
