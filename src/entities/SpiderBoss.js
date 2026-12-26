import { BALANCE } from '../config/balance.js';
import { attackTimings, isRage, isSpitAttack, pickRageAt, pickStrikeX, shouldStartSwarm, spitAngles, swarmStart } from '../systems/BossPlanner.js';
import Projectile from './Projectile.js';
import { sfx } from '../systems/Audio.js';
import Enemy from './Enemy.js';
import Swarm from './Swarm.js';
import { animKey } from '../art/sprites/index.js';
import { rand } from '../systems/Rng.js';
import { bossName } from '../systems/BossIntro.js';
import { loopAttackDue, loopAttackOpen } from '../systems/WallZone.js';

const B = BALANCE.boss;
const NET = BALANCE.bossLoop.web; // фідбек-14 4б: сітка з 2-го кола
const WEB_COLOR = 0xdddddd;
const RAGE_TINT = 0xff8080; // «частково червоніє»: відтінок, а не суцільний червоний
const ARRIVE_PX = 6;

/**
 * Бос-павучиха: на 1-му колі «Велетенська павучиха», з 2-го — «Твоя матуся» (фідбек-14).
 * Фаза 1: enter (спуск до hangY) → telegraph (тінь у точці удару, павучиха зсувається туди)
 *   → strike (падає на павутині до низу спрайта гравця) → retreat → rest → telegraph…
 * Фаза 2 (swarmAt HP, раз за бій): toCenter → swarm — по центру вгорі розмахує лапами і випускає рій,
 *   далі атакує як у фазі 1, але невразлива, доки рій живий. Коли рій знищено — знову вразлива.
 * Лють (поріг випадковий у rageMin…rageMax): червонішає, атаки швидші; подія сцени 'boss:rage'.
 * Подія 'hud:boss' { hp, maxHp, name, invulnerable } — після влучань і змін фази.
 * Таймери — на часі гри (nowMs), тож пауза їх зупиняє.
 */
export default class SpiderBoss extends Enemy {
  constructor(scene) {
    const { width } = scene.scale;
    const tex = scene.textures.getFrame('spider');
    super(scene, width / 2, -tex.height / 2, 'spider', 'boss');
    this.scrollsWithWorld = false;
    this.maxHp = this.hp;
    this.halfW = tex.width / 2;
    this.rageAt = pickRageAt(rand);
    this.rage = false;
    this.swarmDone = false;
    this.attackNo = 0;
    this.netNo = 0;

    this.web = scene.add.graphics().setDepth(this.depth - 1);
    this.shadow = scene.add.image(0, 0, 'shadow').setVisible(false);
    this.swarm = new Swarm(scene, () => this.endSwarm());
    this.state = 'enter';
    this.stateUntil = 0;
    this.play(animKey('spider', 'legs'));
  }

  get laneMin() {
    return BALANCE.wallWidth + this.halfW;
  }

  get laneMax() {
    return this.scene.scale.width - BALANCE.wallWidth - this.halfW;
  }

  setState(state, durationMs = 0) {
    this.state = state;
    this.stateUntil = this.scene.nowMs + durationMs;
  }

  emitHud() {
    this.scene.events.emit('hud:boss', { hp: this.hp, maxHp: this.maxHp, name: bossName('spider', this.scene.loop), invulnerable: this.invulnerable });
  }

  takeHit(damage, fx, nowMs, src) {
    super.takeHit(damage, fx, nowMs, src);
    if (!this.active) return;
    if (shouldStartSwarm(this.hp, this.maxHp, this.swarmDone) && !this.invulnerable) this.startSwarmPhase();
    if (!this.rage && isRage(this.hp, this.maxHp, this.rageAt)) this.enterRage();
    this.emitHud();
  }

  startSwarmPhase() {
    this.invulnerable = true;
    this.shadow.setVisible(false);
    this.setState('toCenter');
  }

  /** Рій знищено: знову вразлива, коротка пауза — і далі фаза 1. */
  endSwarm() {
    if (!this.active) return;
    this.swarmDone = true;
    this.invulnerable = false;
    // рій міг загинути ще під час розмахування лапами — тоді далі звичайна пауза; інакше атака триває як є
    if (this.state === 'swarm') {
      this.stopFlail();
      this.setState('rest', this.timings().restMs);
    }
    this.emitHud();
  }

  enterRage() {
    this.rage = true;
    this.setBaseTint(RAGE_TINT);
    this.scene.events.emit('boss:rage');
  }

  timings() {
    return attackTimings(this.rage);
  }

  /** Летить до точки (x, y) зі швидкістю speed; true — уже там. */
  moveTo(x, y, speed) {
    const dx = x - this.x;
    const dy = y - this.y;
    const d = Math.hypot(dx, dy);
    if (d <= ARRIVE_PX) {
      this.setPosition(x, y);
      this.body.setVelocity(0, 0);
      return true;
    }
    this.body.setVelocity((dx / d) * speed, (dy / d) * speed);
    return false;
  }

  preUpdate(time, delta) {
    super.preUpdate(time, delta);
    if (!this.body) return;
    const scene = this.scene;
    const now = scene.nowMs;
    const mul = this.speedMul(now);
    const T = this.timings();

    switch (this.state) {
      case 'enter':
        this.body.setVelocity(0, T.retreatSpeed * mul);
        if (this.y >= B.hangY) {
          this.y = B.hangY;
          this.startTelegraph();
        }
        break;
      case 'telegraph':
        if (now >= this.stateUntil) {
          this.x = this.strikeX;
          this.body.setVelocity(0, 0);
          this.setState('strike');
        }
        break;
      case 'strike':
        this.body.setVelocity(0, T.dropSpeed * mul);
        if (this.y >= this.strikeY()) {
          this.y = this.strikeY();
          this.shadow.setVisible(false);
          this.setState('retreat');
        }
        break;
      case 'retreat':
        this.body.setVelocity(0, -T.retreatSpeed * mul);
        if (this.y <= B.hangY) {
          this.y = B.hangY;
          this.body.setVelocity(0, 0);
          this.setState('rest', T.restMs);
        }
        break;
      case 'rest':
        if (now >= this.stateUntil) this.nextAttack();
        break;
      case 'net':
        if (now >= this.stateUntil) this.throwNet();
        break;
      case 'swarm':
        if (now >= this.stateUntil) {
          this.stopFlail();
          this.setState('rest', T.restMs);
        }
        break;
      case 'toCenter':
        if (this.moveTo(scene.scale.width / 2, B.hangY, B.retreatSpeed)) this.castSwarm();
        break;
      default:
        break;
    }
    this.swarm.update(delta);

    this.web.clear();
    this.web.lineStyle(3, WEB_COLOR, 0.8).lineBetween(this.x, 0, this.x, this.y);
    if (this.state === 'net') this.drawNetMark(now);
  }

  /** Біла тінь сітки на стіні: павутина в точці, куди полетить сітка, густішає до кидка. */
  drawNetMark(now) {
    const { x, y } = this.netAt;
    const k = 1 - Math.max(this.stateUntil - now, 0) / NET.warnMs;
    const a = 0.35 + 0.5 * k * (0.6 + 0.4 * Math.abs(Math.sin(now / 60)));
    const r = 22 + 14 * k;
    this.web.lineStyle(2, WEB_COLOR, a);
    for (let i = 0; i < 6; i++) {
      const t = (i * Math.PI) / 3;
      this.web.lineBetween(x, y, x + Math.cos(t) * r, y + Math.sin(t) * r);
    }
    this.web.strokeCircle(x, y, r * 0.45).strokeCircle(x, y, r * 0.85);
  }

  /**
   * Нижня точка удару: низ спрайта гравця (фідбек-2) і ще strikeBelowFeetPx нижче (етап 10) — павучиха пролітає
   * крізь гравця глибше, тож від удару не врятує «стояння трохи вище».
   */
  strikeY() {
    const p = this.scene.player;
    return (B.strikeToFeet ? p.y + p.displayHeight / 2 : p.y) + B.strikeBelowFeetPx;
  }

  /**
   * По центру вгорі: біль, розмахування лапами — і рій.
   * Фідбек-2: далі павучиха не стоїть, а атакує як звичайно; невразлива, доки рій живий.
   */
  castSwarm() {
    this.setState('swarm', B.swarmFlailMs);
    sfx('bossPain');
    sfx('swarm');
    this.flail = this.scene.tweens.add({ targets: this, angle: { from: -9, to: 9 }, duration: 160, yoyo: true, repeat: -1 });
    this.swarm.launch(swarmStart(this.scene.loop ?? 0), this.x, this.y + this.height / 2); // фідбек-17: з 2-го кола +2
    this.emitHud();
  }

  stopFlail() {
    this.flail?.stop();
    this.flail = null;
    this.setAngle(0);
  }

  /** Наступна атака: кожна spit.every-та — плювок павутиною, решта — удар. */
  nextAttack() {
    this.attackNo += 1;
    // патч 2026-12-26b: на 1-му колі сітка — від половини HP; лік сіток іде від миті, коли вони відкрились
    if (loopAttackOpen(this.enhanced, this.hp / this.maxHp)) this.netNo += 1;
    if (loopAttackDue(this.netNo, NET.every)) this.aimNet();
    else if (isSpitAttack(this.attackNo, this.rage, this.enhanced)) this.spit();
    else this.startTelegraph();
  }

  /** Віяло грудок павутини в гравця; від них рятує стрибок на іншу стіну. Далі пауза recoverMs. */
  spit() {
    const scene = this.scene;
    const p = scene.player;
    const y = this.y + this.height / 3;
    const aim = Math.atan2(p.y - y, p.x - this.x);
    sfx('bossPain');
    for (const a of spitAngles(aim, this.rage, this.enhanced)) {
      const ball = new Projectile(scene, this.x, y, 'webBall');
      ball.type = 'webBall';
      scene.enemyProjectiles.add(ball);
      ball.bossAttack = true; // контент-18: чакра не парирує атак босів
      ball.launch(this.x + Math.cos(a) * 100, y + Math.sin(a) * 100, B.spit.speed);
    }
    this.setState('rest', B.spit.recoverMs / (this.rage ? B.rageSpeedMul : 1));
  }

  /**
   * Фідбек-14 4б: сітка (коло ≥ 1; патч 2026-12-26b: на 1-му — від половини HP). NET.warnMs на стіні гравця видно білу тінь, потім сітка летить у цю точку.
   * Влучила — слизак прилипає на stuckMs (GameScene.stickPlayer), шкоди немає. Рятує стрибок на іншу стіну.
   */
  aimNet() {
    const p = this.scene.player;
    this.netAt = { x: p.wallX(p.side), y: p.baseY ?? p.y };
    sfx('crack');
    this.setState('net', NET.warnMs);
  }

  throwNet() {
    const scene = this.scene;
    const y = this.y + this.height / 3;
    const net = new Projectile(scene, this.x, y, 'webBall');
    net.type = 'webNet';
    net.sticks = true;
    net.setScale(1.8).setTint(0xffffff);
    net.spinToVelocity = true;
    scene.enemyProjectiles.add(net);
    net.bossAttack = true; // контент-18: чакра не парирує атак босів
    net.launch(this.netAt.x, this.netAt.y, NET.speed, 1.3);
    sfx('bossPain');
    this.setState('rest', this.timings().restMs);
  }

  startTelegraph() {
    const scene = this.scene;
    const T = this.timings();
    this.strikeX = pickStrikeX(scene.player.x, rand, this.laneMin, this.laneMax);
    this.shadow.setPosition(this.strikeX, this.strikeY()).setVisible(true);
    // павучиха зсувається над точкою удару рівно за час попередження
    const dx = this.strikeX - this.x;
    this.body.setVelocity(dx / (T.telegraphMs / 1000), 0);
    this.setState('telegraph', T.telegraphMs);
  }

  destroy(fromScene) {
    this.flail?.stop();
    this.swarm?.destroy();
    this.web?.destroy();
    this.shadow?.destroy();
    super.destroy(fromScene);
  }
}
