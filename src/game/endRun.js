// Кінець забігу (смерть): винесено з GameScene.hurtPlayer (стеля 600 рядків). Запис статистики — scene.recorder.
import { sfx, stopMusic } from '../systems/Audio.js';
import { heightPoints } from '../systems/Score.js';
import { tuning } from '../systems/Tuning.js';
import { isEligibleRun } from '../systems/LeaderboardRules.js';
import { killerName } from '../systems/KillerName.js';
import { deathFeedback } from './HitFeedback.js';

/** Що йде в таблицю лідерів: лише висота і лише «Норма» без параметрів URL (етап 12). Спільне для смерті й виходу з паузи. */
export function leaderboardEntry(scene) {
  return {
    height: heightPoints(scene.distancePx), timeSec: scene.elapsedSec,
    eligible: isEligibleRun({ tuning: tuning(), search: window.location.search }),
  };
}

/** Вигляд убивці для DeathScene; джерело без спрайта (зона боса, невідоме) — null. */
function killerLook(src) {
  if (!src?.texture?.key || !src.frame) return null;
  const { x, y, scaleX, scaleY, rotation, flipX, flipY } = src;
  return { x, y, key: src.texture.key, frame: src.frame.name, scaleX, scaleY, rotation, flipX, flipY };
}

/** src — хто вбив (аргумент hurtPlayer). Гра завмирає, DeathScene називає вбивцю і сама відкриває GAME OVER. */
export function endRun(scene, src = null) {
  scene.dead = true;
  stopMusic();
  sfx('gameOver');
  scene.emitHud();
  const { height, eligible } = leaderboardEntry(scene);
  const next = {
    score: scene.score, timeSec: scene.elapsedSec, steps: scene.runSteps, totalSteps: scene.meta.steps,
    height, eligible, run: scene.recorder?.finish() ?? null,
  };
  scene.hurtFlash?.destroy(); // спалах попереднього удару завмер би під затемненням
  deathFeedback(scene);
  scene.setPaused(true); // фізика, твіни, анімації й таймери стоять, поки видно, хто вбив
  scene.scene.launch('Death', { name: killerName(scene.lastHurtSrc, src, scene.loop), killer: killerLook(src), next });
}
