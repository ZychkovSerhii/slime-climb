import { BALANCE } from '../config/balance.js';
import { kiptyukhX } from '../systems/Hell.js';
import { animKey } from '../art/sprites/index.js';
import { rand } from '../systems/Rng.js';
import Enemy from './Enemy.js';

const CFG = BALANCE.enemies.kiptyukh;

/**
 * Кіптюх (біом 6, контент-18): клубок диму. Летить згори вниз (speed) зигзагом навколо baseX — x за Hell.kiptyukhX;
 * не стріляє, шкодить лише дотиком (−1, як інші дотикові вороги). Зникає під екраном. Посилений (коло 1+): зигзаг ×zigzagMul.
 * Рухається відносно екрана (scrollsWithWorld = false). Сповільнення (speedMul) уповільнює й зигзаг.
 */
export default class Kiptyukh extends Enemy {
  constructor(scene) {
    const tex = scene.textures.getFrame('kiptyukh');
    super(scene, 0, -tex.height / 2, 'kiptyukh', 'kiptyukh');
    this.kiptyukh = true;
    this.setScale(CFG.scale);
    this.scrollsWithWorld = false;
    // амплітуда посиленого — ширша; базова точка така, щоб зигзаг не заходив у стіни
    this.zig = { ...CFG, zigzagPx: CFG.zigzagPx * (this.trait?.zigzagMul ?? 1) };
    const edge = BALANCE.wallWidth + 30 + this.zig.zigzagPx;
    this.baseX = edge + rand() * Math.max(scene.scale.width - 2 * edge, 0);
    this.life = 0; // «ігровий» час життя в мс (з урахуванням сповільнення)
    this.x = this.baseX;
    this.play(animKey('kiptyukh', 'fly'));
  }

  spawned() {
    this.body.setVelocity(0, 0);
  }

  preUpdate(time, delta) {
    super.preUpdate(time, delta);
    if (!this.body || !this.active) return;
    const scene = this.scene;
    const mul = this.speedMul(scene.nowMs);
    const dt = Math.max(delta, 1);
    this.life += dt * mul;
    // x — з чистої функції: швидкість, що веде в потрібну точку за цей кадр
    const wantX = kiptyukhX(this.life, this.baseX, this.zig);
    const vx = ((wantX - this.x) / dt) * 1000;
    this.body.setVelocity(vx, CFG.speed * mul * this.loopSpeed);
    this.setFlipX(vx < 0);
    if (this.y > scene.scale.height + BALANCE.offscreenMarginPx) this.destroy();
  }
}
