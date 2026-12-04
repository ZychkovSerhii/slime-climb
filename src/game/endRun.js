// Кінець забігу (смерть): винесено з GameScene.hurtPlayer (стеля 600 рядків). Запис статистики — scene.recorder.
import { sfx, stopMusic } from '../systems/Audio.js';
import { heightPoints } from '../systems/Score.js';
import { tuning } from '../systems/Tuning.js';
import { isEligibleRun } from '../systems/LeaderboardRules.js';

/** Що йде в таблицю лідерів: лише висота і лише «Норма» без параметрів URL (етап 12). Спільне для смерті й виходу з паузи. */
export function leaderboardEntry(scene) {
  return {
    height: heightPoints(scene.distancePx), timeSec: scene.elapsedSec,
    eligible: isEligibleRun({ tuning: tuning(), search: window.location.search }),
  };
}

export function endRun(scene) {
  scene.dead = true;
  stopMusic();
  sfx('gameOver');
  scene.emitHud();
  scene.scene.stop('Hud');
  const { height, eligible } = leaderboardEntry(scene);
  scene.scene.start('GameOver', {
    score: scene.score, timeSec: scene.elapsedSec, steps: scene.runSteps, totalSteps: scene.meta.steps,
    height, eligible, run: scene.recorder?.finish() ?? null,
  });
}
