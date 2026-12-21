import * as Phaser from 'phaser';
import { BALANCE } from '../config/balance.js';
import { dashSpeed, dashTargetX, plaksiyHpFloor, plaksiyPhase, shotEveryMs, stalactiteBusy, stalactiteSide } from '../systems/PlaksiyPlanner.js';
import { sfx } from '../systems/Audio.js';
import { animKey, frameOf } from '../art/sprites/index.js';
import { rand } from '../systems/Rng.js';
import Enemy from './Enemy.js';
import Projectile from './Projectile.js';
import WallZones from '../game/WallZones.js';
import { floodZones, loopAttackDue } from '../systems/WallZone.js';
import { L } from '../i18n/index.js';

const P = BALANCE.plaksiy;
const FLOOD = BALANCE.bossLoop.flood; // фідбек-14 4б: повінь сліз з 2-го кола
const ENTER_SPEED = 320;
const RAGE_TINT = 0xffc0b8;
const CRACK = 0xffb060;
const DANGER = 0xff3020;
const CRACK_Y = 150; // тріщину малюємо під HUD (серця й смуга боса закривали верх екрана — скриншот)
const STONE_W = 40; // ширина каменя на екрані (спрайт 24×64 ×1,67) — ширша за слизака біля стіни
const SOB_MS = 4200;
const WAIL_MS = 1900;

/**
 * Бос 6 «Плаксій» (пекло; числа — BALANCE.plaksiy, дизайн — docs/superpowers/specs/2026-11-27-hell-design.md). Тип 'plaksiy'.
 * Висить над гравцем (низ щупалець на hoverAbovePx вище), стоїть dwellMs і ривком (speed) перелітає в нову точку
 * в межах ±dash.rangePx від центру. Плаче й схлипує між пострілами; коли стоїть і час — shot.warnMs кричить (червоні
 * очі, рот), потім велика вогняна куля в точку гравця (підпалює). Під час замаху не рухається.
 * 55%: крик scream.ms — невразливий, кадри трясуться, над стінами тріскає стеля (scream.warnMs) і падають сталактити й
 * брили (scream.fallSpeed); на обидві стіни разом — ніколи (PlaksiyPlanner.stalactiteSide). Далі лють: постріли
 * частіше, ривки швидше. HP не падає нижче 55%, поки крик не почався. З 2-го кола (+1 атака) — друга куля.
 */
export default class PlaksiyBoss extends Enemy {
  constructor(scene) {
    const tex = scene.textures.getFrame('plaksiy');
    super(scene, scene.scale.width / 2, -tex.height * P.scale, 'plaksiy', 'plaksiy');
    this.setScale(P.scale);
    this.scrollsWithWorld = false;
    this.maxHp = this.hp;
    this.act = 'enter';
    this.mode = 'dwell'; // dwell → dash → dwell; warn — замах перед пострілом
    this.modeUntil = 0;
    this.dashTo = this.x;
    this.dir = 0;
    this.nextShotAt = Infinity;
    this.followAt = 0;
    this.screamUntil = null;
    this.raged = false;
    this.stones = { left: [], right: [] }; // над кожною стіною: попередження { warning, dropAt, x, bornAt } або камінь
    this.streak = 0;
    this.nextStoneAt = 0;
    this.nextSobAt = 0;
    this.nextWailAt = 0;
    this.fx = scene.add.graphics().setDepth(-0.5); // над стінами (-1), під слизаком і каменями (0): смуга не перефарбовує слизака
    this.zones = new WallZones(scene, () => scene.hurtPlayer(1, 'plaksiyTears'));
    this.shotNo = 0;
    this.play(animKey('plaksiy', 'cry'));
  }

  spawned() {
    // хітбокс — лише куб (у пікселях полотна: куб на x 6–90, y 10–96)
    const w = P.bodyW / P.scale;
    const h = P.bodyH / P.scale;
    this.body.setSize(w, h, false).setOffset((this.width - w) / 2, 53 - h / 2);
    this.body.setVelocity(0, 0);
  }

  /** Центр спрайта: низ щупалець на hoverAbovePx вище за гравця. */
  get hoverY() {
    const p = this.scene.player;
    return (p.baseY ?? p.y) - P.hoverAbovePx - this.displayHeight / 2;
  }

  get screaming() {
    return this.screamUntil !== null && this.scene.nowMs < this.screamUntil;
  }

  /** Рух — положенням; для автоприцілу — швидкість ривка. */
  screenVelocity() {
    if (this.act !== 'fight' || this.mode !== 'dash') return { vx: 0, vy: 0 };
    return { vx: this.dir * dashSpeed(this.raged) * this.speedMul(this.scene.nowMs), vy: 0 };
  }

  emitHud() {
    this.scene.events.emit('hud:boss', { hp: this.hp, maxHp: this.maxHp, name: P.name, invulnerable: this.invulnerable });
  }

  takeHit(damage, fx, nowMs, src) {
    if (!this.active || this.invulnerable) return;
    const allowed = Math.max(this.hp - plaksiyHpFloor(this.maxHp, this.screamUntil !== null), 0);
    super.takeHit(Math.min(damage, allowed), fx, nowMs, src);
    if (!this.active) return;
    if (plaksiyPhase(this.hp / this.maxHp, this.scene.nowMs, this.screamUntil) === 'scream' && this.screamUntil === null) this.startScream();
    this.emitHud();
  }

  // ---------- 55%: крик і сталактити ----------

  startScream() {
    const scene = this.scene;
    const now = scene.nowMs;
    this.screamUntil = now + P.scream.ms;
    this.zones.clear(); // повінь і каміння разом не лишили б безпечної стіни
    this.invulnerable = true;
    this.mode = 'dwell';
    this.followAt = 0;
    this.dashTo = scene.scale.width / 2; // кричить посередині
    this.play(animKey('plaksiy', 'scream'));
    this.nextStoneAt = now + 500;
    this.nextWailAt = now;
    scene.events.emit('hud:banner', { text: L('Крик! Каміння зі стелі!', 'A scream! Rocks from the ceiling!'), ms: 1800 });
    this.emitHud();
  }

  endScream() {
    const scene = this.scene;
    this.invulnerable = false;
    this.raged = true;
    this.setBaseTint(RAGE_TINT);
    this.play(animKey('plaksiy', 'cry'));
    this.nextShotAt = scene.nowMs + 900;
    this.mode = 'dwell';
    this.modeUntil = scene.nowMs + 400;
    scene.events.emit('boss:rage');
    scene.events.emit('hud:banner', { text: L('Плаксій лютує', 'Crybaby rages'), ms: 1300 });
    this.emitHud();
  }

  stepScream(now) {
    const scene = this.scene;
    if (now >= this.nextWailAt) {
      this.nextWailAt = now + WAIL_MS;
      sfx('wail');
      scene.cameras.main.shake(300, 0.005);
    }
    // плавно до центру
    this.x += Phaser.Math.Clamp(this.dashTo - this.x, -6, 6);
    const playerY = scene.player.baseY ?? scene.player.y;
    for (const side of ['left', 'right']) {
      this.stones[side] = this.stones[side]
        .map((st) => (st.warning && now >= st.dropAt ? this.dropStone(st) : st))
        .filter((st) => stalactiteBusy(st, playerY));
    }
    if (now < this.nextStoneAt) return;
    const busy = { left: this.stones.left.length > 0, right: this.stones.right.length > 0 };
    if (!busy.left && !busy.right) this.streak = 0; // обидві вільні — нова серія
    const side = stalactiteSide(rand, scene.player.side, busy, this.streak);
    if (!side) return;
    this.streak += 1;
    this.nextStoneAt = now + P.scream.everyMs;
    this.stones[side].push({ warning: true, dropAt: now + P.scream.warnMs, x: this.stoneX(side), bornAt: now });
    sfx('crack');
  }

  stoneX(side) {
    const { width } = this.scene.scale;
    const w = BALANCE.wallWidth;
    return side === 'left' ? w + STONE_W / 2 : width - w - STONE_W / 2;
  }

  /** Попередження скінчилось: камінь падає (повертає його замість попередження в списку стіни). */
  dropStone(warn) {
    const scene = this.scene;
    const x = warn.x;
    const stone = new Projectile(scene, x, -40, 'stalactite');
    stone.setFrame(frameOf('stalactite', rand() < 0.65 ? 'spike' : 'rock'));
    stone.setScale(STONE_W / 24);
    stone.plaksiyStone = true;
    stone.type = 'stalactite';
    scene.enemyProjectiles.add(stone);
    stone.bossAttack = true; // контент-18: чакра не парирує атак босів
    stone.body.setSize(18, 52).setOffset(3, 8);
    stone.body.setVelocity(0, P.scream.fallSpeed);
    sfx('rockHit');
    scene.cameras.main.shake(120, 0.003);
    return stone;
  }

  // ---------- рух і постріли ----------

  stepMove(now, delta) {
    if (this.mode === 'dash') {
      const v = (dashSpeed(this.raged) * this.speedMul(now) * delta) / 1000;
      const d = this.dashTo - this.x;
      if (Math.abs(d) <= v) {
        this.x = this.dashTo;
        this.mode = 'dwell';
        this.dir = 0;
        this.modeUntil = now + P.dash.dwellMs;
      } else this.x += Math.sign(d) * v;
      return;
    }
    if (this.mode === 'warn') {
      if (now >= this.modeUntil) this.fire(now);
      return;
    }
    // dwell: час стріляти — замах (лише стоячи), інакше після dwellMs — ривок
    if (now >= this.nextShotAt) {
      this.mode = 'warn';
      this.modeUntil = now + P.shot.warnMs;
      this.stop();
      this.setFrame(frameOf('plaksiy', 'shoot'));
      sfx('shriek');
      return;
    }
    if (now >= this.modeUntil) {
      this.dashTo = dashTargetX(rand, this.x, this.scene.scale.width / 2);
      this.dir = Math.sign(this.dashTo - this.x);
      this.mode = 'dash';
    }
    if (now >= this.nextSobAt) {
      this.nextSobAt = now + SOB_MS;
      sfx('sob');
    }
  }

  fire(now) {
    this.shotNo += 1;
    // фідбек-14 4б: з 2-го кола перший постріл бою і далі кожен FLOOD.every-й — повінь замість кулі
    if (this.enhanced && loopAttackDue(this.shotNo, FLOOD.every)) {
      this.flood(now);
      return;
    }
    this.shootBall();
    this.nextShotAt = now + shotEveryMs(this.raged);
    this.mode = 'dwell';
    this.modeUntil = now + 350;
    this.play(animKey('plaksiy', 'cry'));
    if (this.enhanced) this.followAt = now + P.enhanced.followMs;
  }

  /**
   * Повінь: сльози течуть по обох стінах (FLOOD.warnMs блідо, FLOOD.ms б'ють), на одній стіні (випадково) біля
   * висоти слизака — сухе вікно FLOOD.gapPx. Поки повінь, куль немає: інакше куля влучила б у сухе вікно.
   */
  flood(now) {
    const scene = this.scene;
    const p = scene.player;
    const dry = rand() < 0.5 ? 'left' : 'right';
    const zs = floodZones({ dry, y: p.baseY ?? p.y, gapPx: FLOOD.gapPx, top: CRACK_Y, bottom: scene.scale.height, bornAt: now, warnMs: FLOOD.warnMs, ms: FLOOD.ms });
    for (const z of zs) this.zones.add({ ...z, kind: 'tears', widthPx: FLOOD.widthPx });
    this.nextShotAt = now + FLOOD.warnMs + FLOOD.ms + shotEveryMs(this.raged);
    this.mode = 'dwell';
    this.modeUntil = now + FLOOD.warnMs + FLOOD.ms; // стоїть і плаче, поки тече
    this.play(animKey('plaksiy', 'cry'));
    sfx('wail');
  }

  shootBall() {
    const scene = this.scene;
    const p = scene.player;
    const y = this.y + this.displayHeight * 0.1;
    const ball = new Projectile(scene, this.x, y, 'hellBall');
    ball.burns = true;
    ball.type = 'plaksiyBall';
    ball.setScale(P.shot.scale);
    scene.enemyProjectiles.add(ball);
    ball.bossAttack = true; // контент-18: чакра не парирує атак босів
    ball.launch(p.x, p.y, P.shot.speed, P.shot.hitboxMul);
    ball.setRotation(Phaser.Math.Angle.Between(this.x, y, p.x, p.y));
    sfx('fireball');
  }

  preUpdate(time, delta) {
    super.preUpdate(time, delta);
    if (!this.body || !this.active) return;
    const now = this.scene.nowMs;
    this.body.setVelocity(0, 0);
    const ty = this.hoverY;
    if (this.act === 'enter') {
      this.y = Math.min(this.y + (ENTER_SPEED * delta) / 1000, ty);
      if (this.y >= ty) {
        this.act = 'fight';
        this.nextShotAt = now + 1200;
        this.modeUntil = now + 600;
      }
      this.draw(now);
      return;
    }
    this.y += Phaser.Math.Clamp(ty - this.y, -(ENTER_SPEED * delta) / 1000, (ENTER_SPEED * delta) / 1000);
    if (this.screamUntil !== null && !this.raged) {
      if (now < this.screamUntil) this.stepScream(now);
      else this.endScream();
    } else {
      this.stepMove(now, delta);
      if (this.followAt && now >= this.followAt) {
        this.followAt = 0;
        sfx('shriek');
        this.shootBall();
      }
    }
    this.zones.update(now);
    this.draw(now);
  }

  /**
   * Попередження каменя: червона смуга вздовж стіни від HUD до висоти слизака (густішає до падіння) і тріщина під HUD,
   * з якої сиплються крихти. Верх екрана закритий HUD, тож лише тріщина на стелі не читалась (скриншот).
   */
  draw(now) {
    const g = this.fx;
    g.clear();
    const bottom = (this.scene.player.baseY ?? this.scene.player.y) + 40;
    for (const st of [...this.stones.left, ...this.stones.right]) {
      if (!st.warning) continue;
      const k = Math.min((now - st.bornAt) / P.scream.warnMs, 1);
      const pulse = 0.5 + 0.5 * Math.abs(Math.sin(now / 60));
      g.fillStyle(DANGER, 0.12 + 0.18 * k * pulse).fillRect(st.x - STONE_W / 2, 0, STONE_W, bottom);
      g.lineStyle(5, CRACK, 0.6 + 0.4 * pulse);
      g.beginPath();
      g.moveTo(st.x - 16, CRACK_Y);
      g.lineTo(st.x - 4, CRACK_Y + 14 + 16 * k);
      g.lineTo(st.x + 6, CRACK_Y + 6);
      g.lineTo(st.x + 16, CRACK_Y + 20 + 22 * k);
      g.strokePath();
      // крихти падають від тріщини
      for (let i = 0; i < 3; i++) g.fillStyle(CRACK, pulse).fillRect(st.x - 10 + i * 9, CRACK_Y + 20 + ((now / 3 + i * 37) % (60 + 140 * k)), 5, 5);
    }
  }

  destroy(fromScene) {
    this.fx?.destroy();
    this.fx = null;
    this.zones?.destroy();
    this.zones = null;
    super.destroy(fromScene);
  }
}
