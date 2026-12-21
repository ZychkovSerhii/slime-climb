// Патч 2026-12-21, етап Б: фон лаконічного меню — печера, стіни, шипи й слайм у вдягнутому скіні, що сам тікає від шипів.
// Логіка — systems/MenuDemo.js; тут лише малюнок. Поверх — темна завіса, щоб текст меню читався.
// Усе демо на від'ємній глибині (-5…-1): кнопки меню з типовою глибиною 0 лишаються зверху.
import { BALANCE } from '../config/balance.js';
import { animKey } from '../art/sprites/index.js';
import { DEMO, createDemo, demoPose, stepDemo } from '../systems/MenuDemo.js';
import { fxRand } from '../systems/Rng.js';
import AccessoryView from '../game/AccessoryView.js';

const SLIME_SCALE = 1.25; // [Claude] трохи більший за ігровий, щоб читався за завісою
const ARC_PX = 70; // висота дуги стрибка
const SHADE_ALPHA = 0.45;
const MAX_DT = 50; // після згорнутої вкладки не стрибати на секунди вперед

export default class MenuDemoView {
  constructor(scene, skinKey, accKey = null) {
    const { width, height } = scene.scale;
    const w = BALANCE.wallWidth;
    this.scene = scene;
    this.skin = skinKey;
    this.bg = scene.add.tileSprite(width / 2, height / 2, width - 2 * w, height, 'bg').setDepth(-5);
    this.walls = [
      scene.add.tileSprite(w / 2, height / 2, w, height, 'wall').setDepth(-4),
      scene.add.tileSprite(width - w / 2, height / 2, w, height, 'wall').setFlipX(true).setDepth(-4),
    ];
    this.spikeImgs = [];
    this.slime = scene.add.sprite(0, 0, skinKey).setScale(SLIME_SCALE).setDepth(-2);
    this.slime.play(animKey(skinKey, 'idle'));
    this.glasses = new AccessoryView(scene, this.slime, accKey); // патч 2026-12-21, етап Г: окуляри з магазину
    this.shade = scene.add.rectangle(width / 2, height / 2, width, height, 0x000000, SHADE_ALPHA).setDepth(-1); // інтерфейс меню — на глибині 0 і вище
    const half = BALANCE.spikeHeight / 2;
    this.view = { slimeY: height * 0.72, topY: -half, bottomY: height + half };
    this.spikeX = { left: w + half, right: width - w - half };
    const slimeHalf = (BALANCE.playerSize * SLIME_SCALE) / 2;
    this.slimeX = { left: w + slimeHalf, right: width - w - slimeHalf };
    this.st = createDemo();
    scene.events.on('update', this.update, this);
    scene.events.once('shutdown', () => scene.events.off('update', this.update, this));
    this.draw();
  }

  update(_time, delta) {
    const dt = Math.min(delta, MAX_DT);
    const before = this.st;
    this.st = stepDemo(before, dt, this.view, fxRand);
    if (!before.jump && this.st.jump) this.slime.play(animKey(this.skin, 'jump'));
    if (before.jump && !this.st.jump) this.slime.play(animKey(this.skin, 'idle'));
    const dy = (DEMO.speed * dt) / 1000;
    this.bg.tilePositionY -= dy;
    for (const wall of this.walls) wall.tilePositionY -= dy;
    this.draw();
  }

  draw() {
    const scene = this.scene;
    while (this.spikeImgs.length < this.st.spikes.length) {
      this.spikeImgs.push(scene.add.image(0, 0, 'spike').setDisplaySize(BALANCE.spikeHeight, BALANCE.spikeHeight).setDepth(-3));
    }
    this.spikeImgs.forEach((img, i) => {
      const s = this.st.spikes[i];
      img.setVisible(Boolean(s));
      if (s) img.setPosition(this.spikeX[s.side], s.y).setFlipX(s.side === 'right');
    });
    const pose = demoPose(this.st);
    const { left, right } = this.slimeX;
    this.slime.setPosition(left + (right - left) * pose.frac, this.view.slimeY - pose.lift * ARC_PX).setFlipX(pose.flip);
  }
}
