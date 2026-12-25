import { fxInt, fxRand } from '../systems/Rng.js';
import { sfx } from '../systems/Audio.js';

const COLORS = [0xff5a5a, 0xffd84a, 0x7dff6a, 0x6fd0ff, 0xd98aff];
const BURSTS = 5;
const RAYS = 14;
export const FIREWORKS_MS = 1100; // стільки чекає вікно рівня, щоб феєрверк було видно

/** Патч 2026-12-25: смерть Санти — кілька різнобарвних вибухів феєрверку довкола (x, y). Лише косметика. */
export function fireworks(scene, x, y) {
  for (let i = 0; i < BURSTS; i++) {
    const at = i * 130;
    const bx = x + (i ? fxInt(-110, 110) : 0);
    const by = y + (i ? fxInt(-70, 90) : 0);
    scene.time.delayedCall(at, () => burst(scene, bx, by, COLORS[i % COLORS.length]));
  }
}

function burst(scene, x, y, color) {
  sfx('firework');
  const flash = scene.add.circle(x, y, 26, 0xffffff, 0.9).setDepth(31);
  scene.tweens.add({ targets: flash, scale: 0.2, alpha: 0, duration: 160, onComplete: () => flash.destroy() });
  for (let i = 0; i < RAYS; i++) {
    const a = (Math.PI * 2 * i) / RAYS;
    const far = 60 + fxRand() * 45;
    const dot = scene.add.rectangle(x, y, 8, 8, i % 3 ? color : 0xffffff).setDepth(31);
    scene.tweens.add({
      targets: dot, x: x + Math.cos(a) * far, y: y + Math.sin(a) * far + 24, alpha: 0, scale: 0.4,
      duration: 480 + fxRand() * 220, ease: 'Cubic.easeOut', onComplete: () => dot.destroy(),
    });
  }
}
