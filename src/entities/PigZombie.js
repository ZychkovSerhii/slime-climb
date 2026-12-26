import { BALANCE } from '../config/balance.js';
import { pigRageDir, pigShouldSwing } from '../systems/Hell.js';
import { sfx } from '../systems/Audio.js';
import { animKey, frameOf } from '../art/sprites/index.js';
import Enemy from './Enemy.js';

const CFG = BALANCE.enemies.pigZombie;
const SWING_TINT = 0xfff07a;
const RAGE_TINT = 0xff8a7a;

/**
 * Свинорил-мрець (біом 6): згори по стіні side (де гравця немає), групою; спокійний іде вниз speed і рохкає.
 * Будь-яка шкода (і вижив) → лють: вереск, червоніє, ривок rageSpeed до висоти гравця й далі за екран (не паркується).
 * Меч: гравець на тій самій стіні ближче reachPx — замах windupMs (жовтий, кадр swing), удар, якщо ще поруч; перезарядка cdMs.
 * Рухається відносно екрана (scrollsWithWorld = false). Дотик шкодить лише розлюченому (harmless).
 */
export default class PigZombie extends Enemy {
  constructor(scene, side, y) {
    const tex = scene.textures.getFrame('pigZombie');
    const halfW = (tex.width * CFG.scale) / 2;
    const x = side === 'left' ? BALANCE.wallWidth + halfW : scene.scale.width - BALANCE.wallWidth - halfW;
    super(scene, x, y, 'pigZombie', 'pigZombie');
    this.setScale(CFG.scale);
    this.side = side;
    this.pig = true;
    this.scrollsWithWorld = false;
    this.setFlipX(side === 'right');
    this.raging = false;
    // спокійний не шкодить дотиком [Claude]: група з 4 займає стіну на ~340 px, і разом із лавою на іншій стіні
    // удар був би неминучий. Б'є лише тесак — з попередженням, від якого рятує стрибок. Розлючений — шкодить і дотиком.
    this.harmless = true;
    this.dir = 1;
    this.windupAt = null;
    this.nextSwingAt = 0;
    this.nextGruntAt = scene.nowMs + CFG.gruntMs * 0.5;
    this.play(animKey('pigZombie', 'walk'));
  }

  spawned() {
    this.body.setVelocity(0, 0);
  }

  takeHit(damage, fx, nowMs, src) {
    super.takeHit(damage, fx, nowMs, src);
    if (this.active && this.hp > 0 && !this.raging) this.enrage();
    // посилені (коло 1+, фідбек-14 етап 4): поранив чи вбив одного — лютує вся група
    if (this.trait?.sharedRage) {
      for (const pig of this.pack ?? []) if (pig !== this && pig.active && !pig.raging) pig.enrage();
    }
  }

  enrage() {
    this.raging = true;
    this.harmless = false;
    this.dir = pigRageDir(this.y, this.scene.player.y);
    this.setBaseTint(RAGE_TINT);
    if (this.anims) this.anims.timeScale = 2.5;
    sfx('squeal');
  }

  preUpdate(time, delta) {
    super.preUpdate(time, delta);
    if (!this.body || !this.active) return;
    const scene = this.scene;
    const now = scene.nowMs;
    const mul = this.speedMul(now);
    this.body.setVelocity(0, this.dir * (this.raging ? CFG.rageSpeed : CFG.speed) * mul);
    const m = BALANCE.offscreenMarginPx;
    if (this.y > scene.scale.height + m || (this.raging && this.y < -m)) {
      this.destroy();
      return;
    }
    if (!this.raging && now >= this.nextGruntAt && this.isOnScreen()) {
      this.nextGruntAt = now + CFG.gruntMs;
      sfx('grunt');
    }
    this.swing(now);
  }

  /** Замах і удар тесаком по гравцю на тій самій стіні. */
  swing(now) {
    const p = this.scene.player;
    const near = this.isOnScreen() && pigShouldSwing({ pigSide: this.side, playerSide: p.side, pigY: this.y, playerY: p.y, airborne: p.isJumping });
    if (this.windupAt === null) {
      if (!near || now < this.nextSwingAt) return;
      this.windupAt = now;
      this.setTint(SWING_TINT).setFrame(frameOf('pigZombie', 'swing'));
      this.anims.pause();
      return;
    }
    if (now < this.windupAt + CFG.windupMs) return;
    this.windupAt = null;
    this.nextSwingAt = now + CFG.cdMs;
    this.anims.resume();
    this.tintedSlow = undefined; // відтінок перерахує Enemy
    if (this.baseTint !== null) this.setTint(this.baseTint);
    else this.clearTint();
    if (near) {
      sfx('axe');
      this.scene.hurtPlayer(1, this);
    }
  }
}
