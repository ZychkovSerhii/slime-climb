// Відгук на удар по слизаку (огляд 2026-12-22): тряска камери, червоний спалах по краях екрана, вібрація, блимання.
// Лише вигляд: ні життя, ні невразливість, ні час гри тут не міняються.
import { BALANCE } from '../config/balance.js';
import { buzz } from '../systems/Haptics.js';

const HURT_SHAKE = { ms: 180, power: 0.007 }; // power — частка екрана: ≈ 5 px гри
const DEATH_SHAKE = { ms: 320, power: 0.012 };
const RED = 0xff2a2a;
const EDGE = 0.16; // ширина червоного краю, частка ширини екрана
const FLASH_ALPHA = 0.75;
const FLASH_MS = 380;
const DEPTH = 60; // над грою, під паузою (1000); HUD — окрема сцена зверху

/** Червоний край екрана, що тане; повторний удар починає спалах заново. */
function flash(scene) {
  scene.hurtFlash?.destroy();
  const { width: w, height: h } = scene.scale;
  const e = Math.round(w * EDGE);
  const m = 12; // запас за екраном: тряска не відкриває голий край
  const g = scene.add.graphics().setDepth(DEPTH);
  const side = (x, y, sw, sh, tl, tr, bl, br) => g.fillGradientStyle(RED, RED, RED, RED, tl, tr, bl, br).fillRect(x, y, sw, sh);
  side(-m, -m, e + m, h + 2 * m, 1, 0, 1, 0);
  side(w - e, -m, e + m, h + 2 * m, 0, 1, 0, 1);
  side(-m, -m, w + 2 * m, e + m, 1, 1, 0, 0);
  side(-m, h - e, w + 2 * m, e + m, 0, 0, 1, 1);
  g.setAlpha(FLASH_ALPHA);
  scene.hurtFlash = g;
  scene.tweens.add({
    targets: g, alpha: 0, duration: FLASH_MS, ease: 'Quad.easeIn',
    onComplete: () => {
      g.destroy();
      if (scene.hurtFlash === g) scene.hurtFlash = null;
    },
  });
}

/** Слизак блимає, поки невразливий. */
function blink(scene) {
  const { player } = scene;
  const half = BALANCE.invulnerableBlinkMs;
  player.setAlpha(1);
  scene.tweens.add({
    targets: player,
    alpha: 0.25,
    duration: half,
    yoyo: true,
    repeat: Math.ceil(BALANCE.invulnerableMs / (2 * half)) - 1,
    onComplete: () => player.setAlpha(1),
  });
}

/** Удар пройшов (життя чи броня). */
export function hurtFeedback(scene) {
  blink(scene);
  scene.cameras.main.shake(HURT_SHAKE.ms, HURT_SHAKE.power, true);
  flash(scene);
  buzz('hurt', scene.storage);
}

/** Смерть: сильніша тряска й довша вібрація; замість спалаху — затемнення й убивця (DeathScene). */
export function deathFeedback(scene) {
  scene.cameras.main.shake(DEATH_SHAKE.ms, DEATH_SHAKE.power, true);
  buzz('death', scene.storage);
}
