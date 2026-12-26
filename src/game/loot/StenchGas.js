import { fxRand } from '../../systems/Rng.js';

const PUFFS = 16; // клубів одночасно, не більше
const LIFE_MS = 1900;
const TINTS = [0xb4f05a, 0x96e048, 0xd0f56e, 0x84cc46];
const FOLLOW_MS = 60; // за стільки клуб наздоганяє слизака на ~2/3
const RISE_PX = 34; // газ легший за повітря: крім розходу ще й підіймається
const WISPS = [-15, 0, 15]; // хвилясті цівки над слизаком — «смердить»

/**
 * Газ трофея «Сморід» (патч 2026-12-26b): клуби виходять зі слизака, розпливаються до краю дії (radius) і тануть,
 * над ним здіймаються хвилясті цівки. Лише картинка: шкоду рахує ZombieLootFx. Час — scene.nowMs, тож на паузі газ стоїть.
 */
export default class StenchGas {
  constructor(scene, radius) {
    this.scene = scene;
    this.radius = radius;
    this.haze = scene.add.graphics(); // ледь помітний серпанок показує межу дії
    this.wisps = scene.add.graphics();
    this.puffs = Array.from({ length: PUFFS }, (_, i) => this.reset({ img: scene.add.image(0, 0, 'gasPuff') }, scene.nowMs - (i * LIFE_MS) / PUFFS));
  }

  /** Новий клуб із тіла слизака: напрям, розмір і відтінок випадкові. */
  reset(p, bornAt) {
    const { player } = this.scene;
    p.bornAt = bornAt;
    p.angle = fxRand() * Math.PI * 2;
    p.reach = this.radius * (0.55 + fxRand() * 0.35);
    p.size = 0.7 + fxRand() * 0.5;
    p.spin = (fxRand() - 0.5) * 50;
    p.x = player.x;
    p.y = player.y;
    p.img.setTint(TINTS[Math.floor(fxRand() * TINTS.length)]);
    return p;
  }

  step() {
    const { player, nowMs } = this.scene;
    const depth = player.depth - 1;
    const follow = 1 - Math.exp(-(nowMs - (this.lastMs ?? nowMs)) / FOLLOW_MS);
    this.lastMs = nowMs;
    this.haze.clear().setDepth(depth).fillStyle(0x7cc43a, 0.035).fillCircle(player.x, player.y, this.radius).fillStyle(0x7cc43a, 0.05).fillCircle(player.x, player.y, this.radius * 0.7);
    for (const p of this.puffs) {
      if (nowMs - p.bornAt >= LIFE_MS) this.reset(p, nowMs);
      const k = Math.max((nowMs - p.bornAt) / LIFE_MS, 0);
      const out = p.reach * (1 - (1 - k) ** 2);
      // клуб відстає від слизака, але недалеко: у стрибку за ним тягнеться хвіст
      p.x += (player.x - p.x) * follow;
      p.y += (player.y - p.y) * follow;
      p.img
        .setPosition(p.x + Math.cos(p.angle) * out + Math.sin(k * 7 + p.angle) * 5, p.y + Math.sin(p.angle) * out - RISE_PX * k)
        .setScale(p.size * (0.55 + 1.15 * k))
        .setAlpha(0.55 * Math.min(k / 0.15, 1) * (1 - k))
        .setAngle(p.spin * k)
        .setDepth(depth);
    }
    this.drawWisps(player, nowMs, depth);
  }

  /** Три цівки над головою: хвиля біжить угору, до кінця тоншає й тане. */
  drawWisps(player, nowMs, depth) {
    const g = this.wisps.clear().setDepth(depth);
    const top = player.y - 26;
    WISPS.forEach((dx, i) => {
      const len = i === 1 ? 46 : 34;
      const at = (t) => ({ x: player.x + dx + Math.sin(t * 7 - nowMs / 190 + i * 2) * (2 + 5 * t), y: top - t * len });
      for (let n = 0; n < 9; n++) {
        const [a, b] = [at(n / 9), at((n + 1) / 9)];
        g.lineStyle(4 - n * 0.3, 0xa6e84f, 0.7 * (1 - n / 9)).lineBetween(a.x, a.y, b.x, b.y);
      }
    });
  }
}
