import { BALANCE } from '../config/balance.js';
import {
  afterTrainHp, bombTargets, candyAngles, candyClear, createRush, danceBounds, danceCfg, danceTarget, peekDamage, pickCandyX, pickGiftX, phaseFor,
  rushDueCount, rushHeal, rushOver, volleyCount,
} from '../systems/ShkodkoPlanner.js';
import { sfx } from '../systems/Audio.js';
import { animKey } from '../art/sprites/index.js';
import Enemy from './Enemy.js';
import GiftBomb from './GiftBomb.js';
import Gift from './Gift.js';
import Candy from './Candy.js';
import NestingCandy from './NestingCandy.js';
import { loopAttackDue } from '../systems/WallZone.js';
import Train from './Train.js';
import { rand } from '../systems/Rng.js';
import { L } from '../i18n/index.js';

const S = BALANCE.shkodko;
const NEST = BALANCE.bossLoop.nesting; // фідбек-14 4б: матрьошка з 2-го кола
const RAGE_TINT = 0xff9a9a;
const ARRIVE_PX = 6;
const PEEK_DY = -40; // Шкодько визирає над кабіною паровоза (не нижче 45% висоти паровоза)
const SCALE = S.scale; // спрайт 64×64 замалий для боса; хітбокс масштабується разом зі спрайтом

/**
 * Бос 2 «Шкодько» (специфікація §6, рішення §6.2).
 * Фаза 1 (100–80%): танець між точками, кожна 4-та — на гравця.
 * Фаза 2 (80–50%): швидше, кожна 2-га — на гравця, на зупинках бомби; раз на volley.everyMs — угору по центру, невразливий, залп.
 * Фаза 3 (50–30%): подарунковий дощ (невразливий, сміється), далі як фаза 2 + град цукерок.
 * Фаза 1 (фідбек-6): на гравця — після блимання, втричі швидше, з укусом.
 * Фаза 3 (фідбек-6): під час дощу кидає цукерки; льодяники втричі більші.
 * Фаза 4 (30%): сідає в потяг-змійку (невразливий), визирає з паровоза (шкода не нижче 15%). Вагони розбиті → одразу лють.
 * HP не падає нижче порогу фази, поки її подія (дощ, потяг) не відбулась, — інакше сильна зброя її б проскакувала.
 * Таймери — на scene.nowMs. Подія 'hud:boss' — як у павучихи.
 */
export default class ShkodkoBoss extends Enemy {
  constructor(scene) {
    const { width } = scene.scale;
    const tex = scene.textures.getFrame('shkodko');
    super(scene, width / 2, -tex.height, 'shkodko', 'shkodko');
    this.setScale(SCALE);
    this.scrollsWithWorld = false;
    this.maxHp = this.hp;
    // з 2-го кола (етап 10): залп частіше
    this.volleyEveryMs = this.enhanced ? S.volley.enhancedEveryMs : S.volley.everyMs;
    this.halfW = (tex.width * SCALE) / 2;
    this.phase = 1;
    this.rage = false;
    this.rushDone = false;
    this.trainDone = false;
    this.stopNo = 0;
    this.candyNo = 0;
    this.nextVolleyAt = Infinity;
    this.nextCandyAt = Infinity;
    this.rushGifts = [];
    this.rushCandies = []; // фідбек-11: цукерки, що падають разом із подарунками
    this.speedBuff = 1; // фідбек-7: ×failBuff, якщо дощ не виконано
    this.setDepth(4);
    this.setState('enter');
    this.play(animKey('shkodko', 'dance'));
  }

  setState(state, durationMs = 0) {
    this.state = state;
    this.stateUntil = this.scene.nowMs + durationMs;
  }

  emitHud() {
    this.scene.events.emit('hud:boss', { hp: this.hp, maxHp: this.maxHp, name: S.name, invulnerable: this.invulnerable });
  }

  // ---------- шкода і фази ----------

  /** Мінімальне HP, поки подія фази не відбулась (дощ на 50%, потяг на 30%). */
  hpFloor() {
    if (!this.rushDone) return S.phases.p3 * this.maxHp;
    if (!this.trainDone) return S.phases.p4 * this.maxHp;
    return 0;
  }

  takeHit(damage, fx, nowMs, src) {
    if (!this.active || this.invulnerable) return;
    if (this.state === 'train') {
      // визирає з паровоза: шкода проходить, але не нижче peekFloor
      this.hp = peekDamage(this.hp, this.maxHp, damage);
      this.emitHud();
      return;
    }
    const allowed = Math.max(this.hp - this.hpFloor(), 0);
    super.takeHit(Math.min(damage, allowed), fx, nowMs, src);
    if (!this.active) return;
    this.checkPhase();
    this.emitHud();
  }

  checkPhase() {
    if (this.rage) return;
    const next = phaseFor(this.hp / this.maxHp, this.phase);
    if (next === this.phase) return;
    this.phase = next;
    const now = this.scene.nowMs;
    if (next >= 2 && this.nextVolleyAt === Infinity) this.nextVolleyAt = now + this.volleyEveryMs;
    if (next === 2) {
      sfx('bossPain');
      this.scene.events.emit('hud:banner', { text: L('Шкодько злиться!', 'Shkodko is angry!'), ms: 1200 });
    }
    if (next >= 3 && !this.rushDone) this.startRush();
    else if (next >= 4 && !this.trainDone) this.startSit();
  }

  get danceCfg() {
    return danceCfg(this.rage ? 'rage' : this.phase);
  }

  // ---------- кадр ----------

  preUpdate(time, delta) {
    super.preUpdate(time, delta);
    if (!this.body || !this.active) return;
    const scene = this.scene;
    const now = scene.nowMs;
    const mul = this.speedMul(now) * this.speedBuff;
    const D = this.danceCfg;

    switch (this.state) {
      case 'enter':
        if (this.moveTo(this.x, S.zone.top, D.speed * mul)) {
          this.nextCandyAt = now + S.candy.everyMs; // фідбек-7: льодяники вже з фази 1
          this.nextStop();
        }
        break;
      case 'windup':
        if (now >= this.stateUntil) this.lunge();
        break;
      case 'dance':
        if (this.moveTo(this.target.x, this.target.y, D.speed * (this.target.lunge ? this.lungeMul : 1) * mul)) {
          if (this.target.lunge) this.bite();
          this.body.setVelocity(0, 0);
          this.setState('pause', D.pauseMs);
        }
        break;
      case 'pause':
        if (now >= this.stateUntil) {
          if (D.bombs && this.phase >= 2) this.throwBombs(D.bombs);
          if (now >= this.nextVolleyAt) this.setState('toCenter');
          else this.nextStop();
        }
        break;
      case 'toCenter':
        if (this.moveTo(scene.scale.width / 2, S.volley.centerY, D.speed * 1.4)) this.startVolley();
        break;
      case 'volley':
        if (now >= this.stateUntil) this.endInvulnerable(() => this.nextStop());
        break;
      case 'toRush':
        if (this.moveTo(scene.scale.width / 2, S.volley.centerY, D.speed * 1.4)) this.setState('rush');
        break;
      case 'rush':
        this.stepRush(now);
        break;
      case 'sit':
        if (now >= this.stateUntil) this.startTrain();
        break;
      case 'train':
        this.stepTrain(now);
        break;
      default:
        break;
    }
    // град цукерок: фаза 3 після дощу і лють, лише коли він «у бою» (не невразливий)
    if (!this.invulnerable && this.state !== 'train' && now >= this.nextCandyAt) {
      // фідбек-13/15: упритул і з висоти гравця не кидає (не ухилитися) — чекає, поки буде далі й вище
      if (!candyClear(this, scene.player)) this.nextCandyAt = now + S.candy.retryMs;
      else {
        this.nextCandyAt = now + S.candy.everyMs / (this.rage ? 1.25 : 1);
        this.throwCandies();
      }
    }
  }

  /** Летить до (x, y) зі швидкістю speed; true — уже там. */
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

  nextStop() {
    const scene = this.scene;
    this.stopNo += 1;
    const b = danceBounds(scene.scale.width, this.halfW, scene.player.baseY);
    // фідбек-6 п.18: у фазі 1 на гравця — з попередженням і втричі швидше, з укусом; фідбек-15: інакше — лише над ним
    const lunges = Boolean(this.danceCfg.aimSpeedMul) && !this.rage;
    this.target = danceTarget(this.stopNo, this.danceCfg.aimEvery, scene.player, b, rand, lunges ? 0 : S.dance.hoverAbovePx);
    if (this.target.aimed && lunges) this.startWindup();
    else this.setState('dance');
  }

  /** Перед ривком на гравця: стоїть і блимає biteWindupMs (ціль — де гравець буде в момент ривка). */
  startWindup() {
    const D = this.danceCfg;
    this.body.setVelocity(0, 0);
    // множник ривка — з фази, у якій почалось блимання: шкода за ці 450 мс могла ввімкнути фазу 2 без aimSpeedMul
    // (швидкість NaN → Шкодько зникав назавжди, 2026-12-05)
    this.lungeMul = D.aimSpeedMul;
    this.windupTween = this.scene.tweens.add({ targets: this, alpha: 0.45, duration: D.biteWindupMs / 4, yoyo: true, repeat: 1 });
    this.setState('windup', D.biteWindupMs);
  }

  lunge() {
    const scene = this.scene;
    this.windupTween?.stop();
    this.setAlpha(1);
    const b = danceBounds(scene.scale.width, this.halfW, scene.player.baseY);
    this.target = { ...danceTarget(this.danceCfg.aimEvery, this.danceCfg.aimEvery, scene.player, b, rand), lunge: true };
    sfx('throw');
    this.setState('dance');
  }

  bite() {
    this.play(animKey('shkodko', 'laugh'), true);
    sfx('bite');
    this.scene.time.delayedCall(300, () => {
      if (this.active && !this.invulnerable) this.play(animKey('shkodko', 'dance'), true);
    });
  }

  /** Повертає вразливість і HUD, потім next(). */
  endInvulnerable(next) {
    this.invulnerable = false;
    this.play(animKey('shkodko', 'dance'), true);
    this.emitHud();
    next();
  }

  // ---------- бомби й цукерки ----------

  throwBombs(n) {
    const scene = this.scene;
    const w = BALANCE.wallWidth + 20;
    for (const t of bombTargets(n, scene.player, w, scene.scale.width - w, rand)) {
      scene.bombs.add(new GiftBomb(scene, this.x, this.y, t.x, t.y));
    }
    sfx('throw');
  }

  startVolley() {
    this.invulnerable = true;
    this.play(animKey('shkodko', 'laugh'), true);
    sfx('laugh');
    this.throwBombs(volleyCount(this.enhanced));
    this.nextVolleyAt = this.scene.nowMs + S.volley.holdMs + this.volleyEveryMs;
    this.setState('volley', S.volley.holdMs);
    this.emitHud();
  }

  throwCandies() {
    const scene = this.scene;
    const p = scene.player;
    this.candyNo += 1;
    // фідбек-14 4б: з 2-го кола перший кидок і далі кожен NEST.every-й — матрьошка замість віяла
    if (this.enhanced && loopAttackDue(this.candyNo, NEST.every)) {
      const n = new NestingCandy(scene, this.x, this.y, S.candy.scale);
      n.type = 'nestingCandy';
      scene.enemyProjectiles.add(n);
      n.bossAttack = true; // контент-18: чакра не парирує атак босів
      n.launch(p.x, p.y, NEST.speed);
      sfx('throw');
      return;
    }
    const aim = Math.atan2(p.y - this.y, p.x - this.x);
    for (const a of candyAngles(aim)) {
      const c = new Candy(scene, this.x, this.y).setScale(S.candy.scale); // хітбокс теж
      c.type = 'candy';
      scene.enemyProjectiles.add(c);
      c.bossAttack = true; // контент-18: чакра не парирує атак босів
      c.launch(this.x + Math.cos(a) * 100, this.y + Math.sin(a) * 100, S.candy.speed);
    }
  }

  // ---------- фаза 3: подарунковий дощ ----------

  startRush() {
    this.invulnerable = true;
    this.body.setVelocity(0, 0);
    this.play(animKey('shkodko', 'laugh'), true);
    sfx('laugh');
    this.rush = createRush(this.scene.nowMs);
    this.rushCandyAt = undefined;
    this.rushFallMs = ((this.scene.scale.height + 80) / S.rush.fallSpeed) * 1000;
    this.setState('toRush');
    this.rushBanner();
    this.emitHud();
  }

  rushBanner() {
    this.scene.events.emit('hud:banner', { text: L(`Лови подарунки! ${this.rush.collected}/${S.rush.goal}`, `Catch the gifts! ${this.rush.collected}/${S.rush.goal}`), ms: 1400 });
  }

  stepRush(now) {
    const scene = this.scene;
    const due = rushDueCount(this.rush, now);
    this.rushStack = 0;
    while (this.rush.spawned < due) {
      this.rush.spawned += 1;
      const w = BALANCE.wallWidth;
      // фідбек-7: подарунки не лягають один на одного — рознесені по x від попередніх і по y, якщо з'явились в одному кадрі
      // фідбек-11: і не лягають у смугу цукерки, що падає (targetX — куди долетить на висоті гравця)
      const x = pickGiftX(rand, w, scene.scale.width - w, [...this.rushGifts, ...this.rushCandies].filter((q) => q.active).map((q) => q.targetX ?? q.x), S.rush.minGapX);
      // фідбек-9: подарунки вилітають із самого Шкодька (раніше падали з-за верху екрана — гравець не пов'язував їх з босом).
      // x — куди долетить на висоті гравця; щоб кілька за кадр не злипались, кожен наступний трохи пізніше по y.
      const g = new Gift(scene, this.x, this.y - this.rushStack * S.rush.stackGapPx);
      this.rushStack += 1;
      g.scrollsWithWorld = false;
      g.targetX = x;
      g.bornAt = now;
      this.rushGiftAt = now;
      if (this.rushStack === 1) sfx('throw');
      g.xp = S.rush.xp;
      g.onCollect = () => {
        this.rush.collected += 1;
        this.rushBanner();
      };
      scene.pickups.add(g);
      const t = Math.max(scene.player.baseY - g.y, 200) / S.rush.fallSpeed;
      g.body.setVelocity((x - g.x) / t, S.rush.fallSpeed);
      this.rushGifts.push(g);
    }
    // фідбек-11: цукерки більше не летять у гравця — падають разом із подарунками, але між ними (див. dropRushCandy);
    // після подарунків цього кадру — щоб подарунок, що з'явився в тому ж кадрі, не ліг поруч із цукеркою
    if (this.rushCandyAt === undefined) this.rushCandyAt = now + S.rush.candyFirstMs;
    // нема місця осторонь від свіжих подарунків — цукерка чекає наступного кадру
    if (now >= this.rushCandyAt && now - (this.rushGiftAt ?? -Infinity) >= S.rush.candyAfterGiftMs && this.dropRushCandy()) {
      this.rushCandyAt = now + S.rush.candyEveryMs;
    }
    // пролетів повз — прибираємо (scrollsWithWorld = false, тож scrollObjects їх не чистить)
    const bottom = scene.scale.height + 80;
    for (const q of this.rushGifts) if (q.active && q.y > bottom) q.destroy();
    this.rushGifts = this.rushGifts.filter((q) => q.active);
    this.rushCandies = this.rushCandies.filter((q) => q.active);
    if (rushOver(this.rush, now, this.rushFallMs)) this.endRush();
  }

  /**
   * Фідбек-10: цукерка падає з Шкодька так само, як подарунок, — у точку на висоті гравця, але не ближче candyGapX
   * по x до свіжих подарунків (молодших candyNearMs; наступний подарунок сам обходить цукерку) і через candyAfterGiftMs після останнього, тож по висоті вони теж рознесені):
   * подарунки можна збирати, не ловлячи цукерок. Б'є, як звичайний льодяник. false — місця нема, не кинула.
   */
  dropRushCandy() {
    const scene = this.scene;
    const w = BALANCE.wallWidth;
    // давніші подарунки вже далеко внизу (за 0,7 с — ~330 px), розносити по x треба лише від свіжих
    const now = scene.nowMs;
    const busy = this.rushGifts.filter((q) => q.active && now - q.bornAt < S.rush.candyNearMs).map((q) => q.targetX);
    const x = pickCandyX(rand, w, scene.scale.width - w, busy, S.rush.candyGapX);
    if (x === null) return false;
    const c = new Candy(scene, this.x, this.y).setScale(S.candy.scale); // хітбокс теж
    c.type = 'candy';
    c.targetX = x;
    c.bornAt = now;
    scene.enemyProjectiles.add(c);
    c.bossAttack = true; // контент-18: чакра не парирує атак босів
    const t = Math.max(scene.player.baseY - c.y, 200) / S.rush.fallSpeed;
    c.body.setVelocity((x - c.x) / t, S.rush.fallSpeed);
    this.rushCandies.push(c);
    return true;
  }

  endRush() {
    for (const g of this.rushGifts) if (g.active) g.destroy();
    this.rushGifts = [];
    this.rushCandies = [];
    this.rushDone = true;
    const before = this.hp;
    this.hp = rushHeal(this.hp, this.maxHp, this.rush.collected);
    const ok = this.rush.collected >= S.rush.goal;
    if (!ok) {
      this.maxHp *= S.rush.failBuff; // фідбек-7: не зібрав — Шкодько сильніший: HP і швидкість +10%
      this.hp *= S.rush.failBuff;
      this.speedBuff = S.rush.failBuff;
    }
    this.scene.events.emit('hud:banner', { text: ok ? L('Завдання виконано!', 'Goal done!') : L(`Шкодько підлікувався і став сильнішим (+${Math.round(((this.hp - before) / this.maxHp) * 100)}%)`, `Shkodko healed and got stronger (+${Math.round(((this.hp - before) / this.maxHp) * 100)}%)`), ms: 1500 });
    this.nextCandyAt = this.scene.nowMs + S.candy.everyMs;
    this.phase = Math.max(this.phase, 3);
    this.endInvulnerable(() => this.nextStop());
  }

  // ---------- фаза 4: потяг ----------

  startSit() {
    this.invulnerable = true;
    this.harmless = true; // зникає — дотик не б'є
    this.body.setVelocity(0, 0);
    this.nextCandyAt = Infinity;
    this.play(animKey('shkodko', 'laugh'), true);
    this.scene.events.emit('hud:banner', { text: L('Потяг!', 'Train!'), ms: 1200 });
    // «сідає»: зменшується й зникає
    this.scene.tweens.add({ targets: this, scale: SCALE * 0.4, alpha: 0, duration: S.train.sitMs });
    this.setState('sit', S.train.sitMs);
    this.emitHud();
  }

  startTrain() {
    // harmless лишається: б'є паровоз, не він
    this.setScale(1); // з паровоза визирає менший
    this.train = new Train(this.scene, () => this.endTrain());
    this.nextPeekAt = this.scene.nowMs + S.train.peekEveryMs;
    this.peekUntil = 0;
    this.setState('train');
  }

  stepTrain(now) {
    const loco = this.train.update(now);
    this.body.setVelocity(0, 0);
    if (this.state !== 'train') return; // потяг міг скінчитися в update
    if (loco?.active) this.setPosition(loco.x, loco.y - Math.max(-PEEK_DY, loco.displayHeight * 0.45)); // над кабіною великого паровоза
    const visible = loco?.active && loco.visible;
    if (now >= this.nextPeekAt && visible) {
      this.peekUntil = now + S.train.peekMs;
      this.nextPeekAt = now + S.train.peekEveryMs;
    }
    const peeking = visible && now < this.peekUntil;
    if (peeking === this.invulnerable) {
      this.invulnerable = !peeking;
      this.setAlpha(peeking ? 1 : 0);
      this.emitHud();
    }
  }

  endTrain() {
    this.trainDone = true;
    this.train.destroy();
    this.train = null;
    this.harmless = false;
    this.invulnerable = false;
    this.hp = afterTrainHp(this.hp, this.maxHp);
    const { width } = this.scene.scale;
    this.setPosition(width / 2, S.volley.centerY).setAlpha(1).setScale(SCALE);
    sfx('bossPain');
    this.scene.events.emit('hud:banner', { text: L('Шкодько розлютився!', 'Shkodko is enraged!'), ms: 1500 });
    this.emitHud();
    this.startRage(); // фідбек-6 п.18: без оглушення — одразу бігає й кидає цукерки
  }

  startRage() {
    this.rage = true;
    this.setBaseTint(RAGE_TINT);
    this.scene.events.emit('boss:rage');
    this.nextCandyAt = this.scene.nowMs + 600;
    this.endInvulnerable(() => this.nextStop());
  }

  destroy(fromScene) {
    this.train?.destroy();
    for (const g of this.rushGifts) if (g.active) g.destroy();
    super.destroy(fromScene);
  }
}
