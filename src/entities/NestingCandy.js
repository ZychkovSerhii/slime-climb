import { BALANCE } from '../config/balance.js';
import { sfx } from '../systems/Audio.js';
import Candy from './Candy.js';

const N = BALANCE.bossLoop.nesting;

/**
 * Фідбек-14 етап 4б: льодяник-матрьошка Шкодька (коло ≥ 1). Великий льодяник летить у гравця, через N.splitMs
 * (час гри — пауза його зупиняє) розривається на N.count малих віялом N.spreadDeg у точку, де гравець тепер.
 */
export default class NestingCandy extends Candy {
  constructor(scene, x, y, scale) {
    super(scene, x, y);
    this.childScale = scale;
    this.setScale(scale * 1.5);
    this.setTint(0xffb0d0);
    this.splitAt = scene.nowMs + N.splitMs;
  }

  preUpdate(time, delta) {
    super.preUpdate(time, delta);
    if (this.active && this.scene.nowMs >= this.splitAt) this.split();
  }

  split() {
    const scene = this.scene;
    const p = scene.player;
    const aim = Math.atan2(p.y - this.y, p.x - this.x);
    const step = (N.spreadDeg * Math.PI) / 180;
    for (let i = 0; i < N.count; i++) {
      const a = aim + (i - (N.count - 1) / 2) * step;
      const c = new Candy(scene, this.x, this.y).setScale(this.childScale);
      c.type = 'nestingCandy';
      c.bossAttack = this.bossAttack; // дочірні льодяники лишаються атакою боса: чакра їх не парирує
      scene.enemyProjectiles.add(c);
      c.launch(this.x + Math.cos(a) * 100, this.y + Math.sin(a) * 100, N.childSpeed);
    }
    sfx('throw');
    this.destroy();
  }
}
