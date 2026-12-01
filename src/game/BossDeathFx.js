import * as Phaser from 'phaser';
import { BALANCE } from '../config/balance.js';
import { sfx } from '../systems/Audio.js';
import { fxRand } from '../systems/Rng.js';

// Фідбек-14 Б2: бос гинув за один кадр (спрайт просто зникав, одразу вікно трофею) — гравець думав, що бос «зник».
// Тепер: копія спрайта боса блимає білим, роздувається й тане, розлітаються іскри, трусне камеру.
// Логіка (трофей, досвід) чекає BALANCE.bossDeathMs — це робить BossDirector.onBossKilled.
const SPARKS = 22;
const SPARK_COLORS = [0xffffff, 0xffd84a, 0xff8a3a];
const FLASHES = 3;

/** Анімація смерті боса boss (уже знищеного чи ще живого — беремо лише вигляд). Повертає нічого; усе прибирає за собою. */
export function playBossDeath(scene, boss) {
  const ms = BALANCE.bossDeathMs;
  sfx('boom');
  scene.cameras.main.shake(Math.round(ms * 0.4), 0.008);
  if (!boss?.texture) return;
  const { x, y } = boss;
  const ghost = scene.add.image(x, y, boss.texture.key, boss.frame.name)
    .setOrigin(boss.originX, boss.originY).setScale(boss.scaleX, boss.scaleY)
    .setFlip(boss.flipX, boss.flipY).setAngle(boss.angle).setDepth(boss.depth + 1)
    .setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);
  // білий спалах ↔ справжні кольори кілька разів, далі роздувається й тане
  const flashMs = ms * 0.45;
  scene.time.addEvent({
    delay: flashMs / (FLASHES * 2), repeat: FLASHES * 2 - 1,
    callback: () => {
      if (!ghost.active) return;
      if (ghost.tintMode === Phaser.TintModes.FILL) ghost.clearTint().setTintMode(Phaser.TintModes.MULTIPLY);
      else ghost.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);
    },
  });
  scene.tweens.add({
    targets: ghost, delay: flashMs, duration: ms - flashMs,
    scaleX: boss.scaleX * 1.25, scaleY: boss.scaleY * 1.25, alpha: 0, ease: 'Quad.easeIn',
    onComplete: () => ghost.destroy(),
  });
  const reach = Math.max(boss.displayWidth, boss.displayHeight, 80);
  for (let i = 0; i < SPARKS; i++) {
    const a = (i / SPARKS) * Math.PI * 2 + fxRand() * 0.3;
    const d = reach * (0.5 + fxRand() * 0.7);
    const size = 5 + Math.round(fxRand() * 6);
    const spark = scene.add.rectangle(x, y, size, size, SPARK_COLORS[i % SPARK_COLORS.length]).setDepth(boss.depth + 2);
    scene.tweens.add({
      targets: spark, x: x + Math.cos(a) * d, y: y + Math.sin(a) * d, alpha: 0, angle: 180,
      duration: ms * (0.7 + fxRand() * 0.3), ease: 'Cubic.easeOut', onComplete: () => spark.destroy(),
    });
  }
}
