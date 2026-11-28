// Кінець забігу (смерть): винесено з GameScene.hurtPlayer (стеля 600 рядків). Запис статистики — scene.recorder.
import { sfx, stopMusic } from '../systems/Audio.js';
import { heightPoints } from '../systems/Score.js';
import { tuning } from '../systems/Tuning.js';
import { isEligibleRun } from '../systems/LeaderboardRules.js';

export function endRun(scene) {
  scene.dead = true;
  stopMusic();
  sfx('gameOver');
  scene.emitHud();
  scene.scene.stop('Hud');
  // таблиця лідерів (етап 12): лише висота і лише «Норма» без параметрів URL
  scene.scene.start('GameOver', {
    score: scene.score, timeSec: scene.elapsedSec, steps: scene.runSteps, totalSteps: scene.meta.steps,
    height: heightPoints(scene.distancePx), eligible: isEligibleRun({ tuning: tuning(), search: window.location.search }),
    run: scene.recorder?.finish() ?? null,
  });
}
