import { mayShoot } from '../game/FireRule.js';
import * as Phaser from 'phaser';
import { BALANCE } from '../config/balance.js';
import { spiritHoverPoint, spiritMayFire } from '../systems/Hell.js';
import { sfx } from '../systems/Audio.js';
import { animKey, frameOf } from '../art/sprites/index.js';
import { rand } from '../systems/Rng.js';
import Enemy from './Enemy.js';
import Projectile from './Projectile.js';

const CFG = BALANCE.enemies.fireSpirit;

/**
 * Вогняний дух (біом 6): летить (speed) у точку у верхній частині проходу, спалахує flareMs (скрегіт), стоїть standMs
 * і випускає volley вогняних куль у гравця (лише якщо вище за нього на minAbovePx), далі reloadMs — політ у нову точку.
 * За lifeMs іде вгору за екран. Рухається відносно екрана. Куля: −1 життя і підпал (burns — вигляд, HellDirector).
 */
export default class FireSpirit extends Enemy {
  constructor(scene, x) {
    const tex = scene.textures.getFrame('fireSpirit');
    super(scene, x, -tex.height / 2, 'fireSpirit', 'fireSpirit');
    this.spirit = true;
    this.setScale(CFG.scale); // 48×56 на телефоні губився
    this.scrollsWithWorld = false;
    this.bornAt = scene.nowMs;
    this.mode = 'fly';
    this.modeAt = scene.nowMs;
    this.shots = 0;
    this.target = spiritHoverPoint(rand, scene.scale.width, scene.scale.height);
    this.play(animKey('fireSpirit', 'idle'));
  }

  spawned() {
    this.body.setVelocity(0, 0);
  }

  setMode(mode) {
    this.mode = mode;
    this.modeAt = this.scene.nowMs;
  }

  preUpdate(time, delta) {
    super.preUpdate(time, delta);
    if (!this.body || !this.active) return;
    const scene = this.scene;
    const now = scene.nowMs;
    const mul = this.speedMul(now);
    const slow = Math.max(mul, 0.25);
    if (now - this.bornAt >= CFG.lifeMs && this.mode !== 'stand' && this.mode !== 'flare') {
      this.body.setVelocity(0, -CFG.speed * mul);
      if (this.y < -BALANCE.offscreenMarginPx) this.destroy();
      return;
    }
    if (this.mode === 'fly') {
      const dx = this.target.x - this.x;
      const dy = this.target.y - this.y;
      const d = Math.hypot(dx, dy);
      if (d < 12) {
        this.body.setVelocity(0, 0);
        this.setMode('flare');
        this.anims.pause();
        this.setFrame(frameOf('fireSpirit', 'flare'));
        sfx('screech');
        return;
      }
      const v = (CFG.speed * mul) / Math.max(d, 1);
      this.body.setVelocity(dx * v, dy * v);
      this.setFlipX(dx < 0);
      return;
    }
    this.body.setVelocity(0, 0);
    const since = now - this.modeAt;
    if (this.mode === 'flare') {
      if (since >= CFG.flareMs / slow) {
        this.setMode('stand');
        this.shots = 0;
      }
      return;
    }
    if (this.mode === 'stand') {
      // посилений (коло 1+, фідбек-14 етап 4): один постріл віялом замість черги з volley куль
      const volley = this.trait ? 1 : CFG.volley;
      while (this.shots < volley && since >= (this.shots * CFG.volleyGapMs) / slow) {
        this.shots += 1;
        // фідбек-14 етап 3: чужий снаряд уже летить у гравця — ця куля залпу пропадає (свої кулі не заважають)
        if (spiritMayFire(this.y, scene.player.y) && mayShoot(scene, this)) this.shoot();
      }
      if (since >= CFG.standMs / slow) {
        this.setMode('reload');
        this.anims.resume();
        this.setFrame(frameOf('fireSpirit', 'f1'));
      }
      return;
    }
    if (since >= CFG.reloadMs / slow) {
      this.target = spiritHoverPoint(rand, scene.scale.width, scene.scale.height);
      this.setMode('fly');
    }
  }

  shoot() {
    const scene = this.scene;
    const y = this.y + this.displayHeight * 0.15;
    const fan = this.trait?.fan ?? 1;
    const spread = ((this.trait?.spreadDeg ?? 0) * Math.PI) / 180;
    const aim = Phaser.Math.Angle.Between(this.x, y, scene.player.x, scene.player.y);
    for (let i = 0; i < fan; i++) {
      const a = aim + (i - (fan - 1) / 2) * spread;
      const ball = new Projectile(scene, this.x, y, 'hellBall');
      ball.burns = true;
      ball.type = 'spiritBall';
      ball.owner = this;
      ball.setScale(CFG.ballScale);
      scene.enemyProjectiles.add(ball);
      ball.launch(this.x + Math.cos(a) * 100, y + Math.sin(a) * 100, CFG.ballSpeed);
      ball.setRotation(a);
    }
    sfx('fireball');
  }
}
