import { fxInt, fxRand } from '../systems/Rng.js';
import { sfx } from '../systems/Audio.js';

const COLORS = [0xff5a5a, 0xffd84a, 0x7dff6a, 0x6fd0ff, 0xd98aff];
const BURSTS = 5;
const RAYS = 18;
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
    const far = (i % 2 ? 60 : 105) + fxRand() * 25; // два кільця: ближнє й дальнє
    const duration = 560 + fxRand() * 200;
    const dot = scene.add.rectangle(x, y, 11, 11, i % 3 ? color : 0xffffff).setDepth(31);
    scene.tweens.add({ targets: dot, x: x + Math.cos(a) * far, y: y + Math.sin(a) * far + 24, duration, ease: 'Cubic.easeOut', onComplete: () => dot.destroy() });
    // гасне окремо й наприкінці: разом із розльотом іскри блідли раніше, ніж розліталися
    scene.tweens.add({ targets: dot, alpha: 0, scale: 0.4, duration, ease: 'Cubic.easeIn' });
  }
}
