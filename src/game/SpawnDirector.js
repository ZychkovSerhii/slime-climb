import { BALANCE } from '../config/balance.js';
import { scrollSpeed } from '../systems/Difficulty.js';
import { createSpawnState, dueSpawns, resumeSpawns } from '../systems/Spawner.js';
import { afterBossSpawnMul, enemiesHeld, hazardsSuppressed } from '../systems/BossPlanner.js';
import { bellGiftMul } from '../systems/ShkodkoLoot.js';
import { createGiftState, createSantaState, giftConfig, giftDue, giftX, santaDue, xpToLevelUp } from '../systems/Biome.js';
import { xpToNext } from '../systems/Progression.js';
import { FIREWORKS_MS, fireworks } from './Fireworks.js';
import { ninjaInterval, otherSide, spikesBlock } from '../systems/WallWalkers.js';
import { ninjaDodgeWindow, ninjaY } from '../systems/Bamboo.js';
import { createSpikeState, planSpikes, prefillStartWorld, reserveFree, skipSpikes } from '../systems/SpikePlanner.js';
import { dropPassWindow, dropSide, dropsAllowed, nextDropMs, salamanderDodgeWindow, sparkSplit } from '../systems/Lava.js';
import { createHeartState, heartDue, heartSide } from '../systems/Heart.js';
import { createSpringState, springDue, springHeal } from '../systems/HotSpring.js';
import HotSpring from '../entities/HotSpring.js';
import { giveTempHeart, heal } from '../systems/Health.js';
import { sfx } from '../systems/Audio.js';
import Spike from '../entities/Spike.js';
import Lion from '../entities/Lion.js';
import Bat from '../entities/Bat.js';
import Plant from '../entities/Plant.js';
import Elf from '../entities/Elf.js';
import Penguin from '../entities/Penguin.js';
import Snowball from '../entities/Snowball.js';
import Santa from '../entities/Santa.js';
import Gift from '../entities/Gift.js';
import Ninja from '../entities/Ninja.js';
import Lantern from '../entities/Lantern.js';
import Salamander from '../entities/Salamander.js';
import Spark from '../entities/Spark.js';
import Sparkling from '../entities/Sparkling.js';
import LavaDrop from '../entities/LavaDrop.js';
import HeartPickup from '../entities/HeartPickup.js';
import HairySpider from '../entities/HairySpider.js';
import Archer from '../entities/Archer.js';
import Rider from '../entities/Rider.js';
import Puffball from '../entities/Puffball.js';
import FleshPickup from '../entities/FleshPickup.js';
import { fleshDrops, fleshEffect } from '../systems/Grass.js';
import LavaPulse from '../entities/LavaPulse.js';
import PigZombie from '../entities/PigZombie.js';
import FireSpirit from '../entities/FireSpirit.js';
import Kiptyukh from '../entities/Kiptyukh.js'; // контент-18
import Norytsia from '../entities/Norytsia.js'; // контент-18
import { pigGroupSize, spiritHoverPoint } from '../systems/Hell.js';
import { rand } from '../systems/Rng.js';
import { L } from '../i18n/index.js';
import { livesUk } from '../systems/Format.js';

const LAVA_BALL_PAST_PX = 120; // на стільки куля має бути нижче за слизака, щоб стіна вважалась вільною [Claude]

/**
 * Що й коли з'являється: шипи, звичайні вороги за розкладом, черга «ходоків» (ніндзя, саламандра, лавова крапля),
 * пінгвіни, Санта й подарунки зими, сердечка, уламки іскри. Увесь стан спавну живе тут (scene.spawner).
 * Боси, їхні прислужники (spawnBearBats) і сам spawnEnemy лишились у сцені — їх кличуть сутності.
 * Від сцени бере: player, biome, biomes, stage, bossActive, seg, loop, dead, elapsedSec, distancePx, nowMs, health,
 * maxLives, групи hazards / enemies / pickups, метод spawnEnemy, а також scale, textures, time, events.
 */
export default class SpawnDirector {
  constructor(scene) {
    this.scene = scene;
    this.spawnState = createSpawnState();
    // Планувальник шипів для обох стін разом (світові координати = distancePx)
    this.spikeState = null;
    // рослини сідають на місце чергового запланованого шипа — так на них теж діють правила проміжків
    this.pendingPlants = 0;
    this.walkerSeq = 0;
    this.walkerQueue = []; // ніндзя, що чекають, поки на їхній стіні розійдуться шипи (етап 9)
    this.dropAt = Infinity; // наступна лавова крапля (мс гри)
    this.lavaWaiting = []; // 'salamander' і 'ball' чекають, поки звільниться стіна (фідбек-6; куля — патч 2026-12-26b)
    this.santaState = null;
    this.giftState = null;
    this.giftCfg = null; // подарунок поточного біому (giftConfig) або null
    this.heartState = createHeartState(); // сердечка (етап 10)
    this.springState = createSpringState(); // гаряче джерело (фідбек-9)
    this.heartSeq = 0;
  }

  /** Новий біом: розклад ворогів з startSec, Санта й подарунки зими, перша лавова крапля (кличе GameScene.enterBiome). */
  onBiome(biome, startSec, fromMul = 1) {
    this.spawnState = createSpawnState(biome, startSec, fromMul);
    if (startSec > 0) this.spawnState = resumeSpawns(this.spawnState, startSec, 0, true); // фідбек-13: перший ворог рівно на startSec
    if (biome === 'winter') this.santaState = createSantaState(startSec);
    // фідбек-14 етап 3: подарунок є в зимі й (свій) у бамбуку, лаві, траві, пеклі
    this.giftCfg = giftConfig(biome);
    this.giftState = this.giftCfg ? createGiftState(startSec * 1000, this.giftCfg) : null;
    this.lavaWaiting = [];
    this.dropAt = biome === 'lava' ? this.scene.nowMs + BALANCE.lava.drop.firstMs + BALANCE.boss.calmSec * 1000 : Infinity;
  }

  /** Ставить шипи над екраном за планувальником (сусідні шипи обох стін розділені щонайменше spikeBand). */
  spawnSpikes() {
    const scene = this.scene;
    if (!this.spikeState) {
      // перший виклик: одразу заповнюємо екран, щоб не чекати перших шипів
      this.spikeState = createSpikeState(prefillStartWorld(scene.distancePx, scene.player.y), rand);
    }
    if (hazardsSuppressed(scene.stage)) {
      // біля боса шипів немає; план просто «проїжджає» цей відрізок, щоб потім не висипати пачку
      this.spikeState = skipSpikes(this.spikeState, scene.distancePx, scrollSpeed(scene.elapsedSec, false), rand);
      return;
    }
    // проміжки рахуємо за швидкістю БЕЗ сповільнення боса: шип, поставлений під час боса,
    // може доїхати до гравця вже після нього, на повній швидкості
    const r = planSpikes(this.spikeState, scene.distancePx, scrollSpeed(scene.elapsedSec, false), rand);
    this.spikeState = r.state;
    for (const { side, w } of r.spikes) {
      // центр шипа: над верхнім краєм + наскільки світ уже проїхав після точки w
      const y = -BALANCE.spikeHeight / 2 + (scene.distancePx - w);
      if (this.pendingPlants > 0) {
        this.pendingPlants -= 1;
        scene.spawnEnemy(new Plant(scene, side, y));
      } else if (scene.biome === 'hell') {
        const lava = new LavaPulse(scene, side, y); // біом 6: лава, що пульсує, з хітбоксом шипа
        scene.hazards.add(lava);
        lava.fitBody();
      } else {
        scene.hazards.add(new Spike(scene, side, y, scene.biomes.spikeTexture(scene.biome)));
      }
    }
  }

  /** Фідбек-13: бос помер, біом той самий (ведмеді) — розклад, відсунутий боєм, стискаємо: вороги одразу після enemiesSec. */
  resumeAfterBoss() {
    const scene = this.scene;
    const after = scene.seg.after;
    this.spawnState = resumeSpawns(this.spawnState, scene.killedAtSec + after.enemiesSec, BALANCE.boss.staggerSec);
  }

  /** Звичайні вороги за розкладом Spawner. Після боса до enemiesSec розклад стоїть (не відсувається), далі — як заплановано. */
  spawnEnemies() {
    const scene = this.scene;
    const after = scene.seg.after;
    const held = scene.stage !== 'prep' && scene.stage !== 'fight' && enemiesHeld(scene.elapsedSec, scene.killedAtSec, after);
    const mul = afterBossSpawnMul(scene.elapsedSec, scene.killedAtSec, after);
    const r = held ? { state: this.spawnState, spawn: [] } : dueSpawns(this.spawnState, scene.elapsedSec, hazardsSuppressed(scene.stage), mul);
    this.spawnState = r.state;
    for (const type of r.spawn) {
      // лев біжить по стіні, де гравця НЕМАЄ: загроза — ривок, від якого можна відскочити,
      // а не удар знизу по власній стіні, коли згори йдуть шипи
      if (type === 'lion') scene.spawnEnemy(new Lion(scene, scene.player.side === 'left' ? 'right' : 'left', this.biomeSkin('lion')));
      else if (type === 'bat') scene.spawnEnemy(new Bat(scene, { biome: scene.biome }));
      else if (type === 'lantern') scene.spawnEnemy(new Lantern(scene));
      else if (type === 'ninja') this.requestNinja();
      else if (type === 'spark') scene.spawnEnemy(new Spark(scene));
      else if (type === 'salamander') this.requestSalamander();
      else if (type === 'plant') this.pendingPlants += 1;
      else if (type === 'elf') scene.spawnEnemy(new Elf(scene));
      else if (type === 'penguin') this.spawnPenguins();
      else if (type === 'snowball') this.spawnSnowball();
      else if (type === 'pigZombie' || type === 'fireSpirit' || type === 'kiptyukh') this.spawnHell(type);
      else this.spawnGrass(type);
    }
    this.stepWalkers();
    if (scene.biome === 'winter') this.spawnWinterExtras();
    if (scene.biome === 'lava') this.spawnLavaDrop();
    this.spawnGift();
    this.spawnHeart();
    this.spawnSpring();
  }

  /**
   * Сердечко (етап 10, §10.5): з 1-ї хвилини раз на 20–70 с, якщо життя не повні; у бою — одне за бій.
   * Стіна — без шипа ближче spikeGapPx; там же резерв, щоб нові шипи не сіли поруч.
   */
  spawnHeart() {
    const scene = this.scene;
    const fight = scene.bossActive ? `${scene.seg.boss}@${scene.seg.atSec}` : null;
    if (!fight && hazardsSuppressed(scene.stage)) return; // підготовка до боса і тиша після — без сердечок
    const r = heartDue(this.heartState, { tSec: scene.elapsedSec, livesFull: scene.health.lives >= scene.maxLives, fight }, rand);
    if (!r.spawn) return;
    const y = -scene.textures.getFrame('heart').height;
    const spikes = scene.hazards.getChildren().filter((h) => h.active && h.side).map((h) => ({ side: h.side, y: h.y }));
    const side = heartSide(spikes, y, rand);
    if (!side) return; // обидві стіни зайняті — спробуємо наступного кадру
    this.heartState = r.state;
    const w = scene.distancePx - y;
    const gap = BALANCE.heart.spikeGapPx;
    this.spikeState = reserveFree(this.spikeState, side, w - gap - BALANCE.spikeHeight, w + gap, scene.distancePx, `heart${++this.heartSeq}`);
    scene.pickups.add(new HeartPickup(scene, side, y));
  }

  /**
   * Гаряче джерело (фідбек-9, systems/HotSpring.js): після павучихи кидок щосекунди (шанс за хвилину); не в бою і не в тиші/підготовці.
   * Стіна — як у сердечка (без шипа поруч), там же резерв без шипів.
   */
  spawnSpring() {
    const scene = this.scene;
    const blocked = scene.bossActive || hazardsSuppressed(scene.stage);
    const r = springDue(this.springState, { tSec: scene.elapsedSec, spiderDead: scene.killedAtSec !== null, blocked }, rand);
    this.springState = r.state;
    if (r.spawn) this.springPending = true; // випало — чекаємо стіну без шипів (не перекидаючи шанс)
    if (!this.springPending || blocked) return;
    const h = scene.textures.getFrame('hotSpring').height * 1.5;
    const y = -h / 2;
    const spikes = scene.hazards.getChildren().filter((o) => o.active && o.side).map((o) => ({ side: o.side, y: o.y }));
    const gap = BALANCE.hotSpring.spikeGapPx; // джерело вище за сердечко — свій відступ від шипів
    const free = ['left', 'right'].filter((sd) => !spikes.some((o) => o.side === sd && Math.abs(o.y - y) < gap));
    if (!free.length) return; // обидві стіни в шипах — наступного кадру
    const side = free[Math.floor(rand() * free.length)];
    this.springPending = false;
    const w = scene.distancePx - y;
    this.spikeState = reserveFree(this.spikeState, side, w - gap - BALANCE.spikeHeight, w + gap, scene.distancePx, `spring${++this.heartSeq}`);
    const spring = new HotSpring(scene, side, y);
    scene.pickups.add(spring);
    spring.fitBody();
  }

  /** Дотик до джерела: життя до максимуму, один раз. З повними життями — нічого (джерело лишається). */
  useSpring(spring) {
    const scene = this.scene;
    const add = springHeal(scene.health.lives, scene.maxLives, spring.used);
    if (add === null) return;
    spring.dry();
    sfx('levelUp');
    scene.health = heal(scene.health, add, scene.maxLives);
    scene.floatText(L(`Гаряче джерело: +${livesUk(add)}`, `Hot spring: +${add} ${add === 1 ? 'life' : 'lives'}`), '#7fe8ff');
  }

  /**
   * Біом 5: Волохань і лучник — на стіні, де гравця немає; Пшикач — згори по стіні гравця; вершник — як Волохань.
   * Пшикач і вершник — не більше одного на екрані (рішення Claude): вибух −3 і 60 HP разом — і так боляче.
   */
  spawnGrass(type) {
    const scene = this.scene;
    const away = otherSide(scene.player.side);
    const alive = (flag) => scene.enemies.getChildren().some((e) => e.active && e[flag]);
    if (type === 'hairySpider') scene.spawnEnemy(new HairySpider(scene, away));
    else if (type === 'archer') scene.spawnEnemy(new Archer(scene, away));
    else if (type === 'puffball' && !alive('puffball')) scene.spawnEnemy(new Puffball(scene, scene.player.side));
    else if (type === 'rider' && !alive('rider')) scene.spawnEnemy(new Rider(scene, away));
    else if (type === 'norytsia' && scene.enemies.getChildren().filter((e) => e.active && e.norytsia).length < BALANCE.enemies.norytsia.maxAlive) scene.spawnEnemy(new Norytsia(scene)); // контент-18
  }

  /**
   * Біом 6: свинорили — групою 1–4 (посилені 1–5) згори на стіні, де гравця немає (з проміжком gapPx); вогняний дух — згори в точці
   * проходу, не більше maxAlive на екрані.
   */
  spawnHell(type) {
    const scene = this.scene;
    if (type === 'pigZombie') {
      const side = otherSide(scene.player.side);
      const h = scene.textures.getFrame('pigZombie').height * BALANCE.enemies.pigZombie.scale;
      const n = pigGroupSize(rand, scene.loop >= BALANCE.scaling.enhancedFromLoop);
      const pack = []; // спільна лють посиленої групи (PigZombie.enrage)
      for (let i = 0; i < n; i++) {
        const pig = new PigZombie(scene, side, -h / 2 - i * BALANCE.enemies.pigZombie.gapPx);
        pig.pack = pack;
        pack.push(pig);
        scene.spawnEnemy(pig);
      }
      return;
    }
    if (type === 'kiptyukh') { // контент-18: клубок диму, не більше maxAlive
      if (scene.enemies.getChildren().filter((e) => e.active && e.kiptyukh).length < BALANCE.enemies.kiptyukh.maxAlive) scene.spawnEnemy(new Kiptyukh(scene));
      return;
    }
    const alive = scene.enemies.getChildren().filter((e) => e.active && e.spirit).length;
    if (alive >= BALANCE.enemies.fireSpirit.maxAlive) return;
    scene.spawnEnemy(new FireSpirit(scene, spiritHoverPoint(rand, scene.scale.width, scene.scale.height).x));
  }

  /** Малий мрець загинув (біом 5): з шансом flesh.chance (always — мрець «Армії мерців», фідбек-13: завжди) — гнила плоть на найближчій стіні, їде зі світом. */
  dropFlesh(x, y, always = false) {
    const scene = this.scene;
    if (scene.dead || (!always && !fleshDrops(rand))) return;
    const side = x < scene.scale.width / 2 ? 'left' : 'right';
    scene.pickups.add(new FleshPickup(scene, side, Math.min(Math.max(y, 40), scene.scale.height * 0.6)));
  }

  /** Дотик до гнилої плоті: 90% — тимчасове серце на tempMs, 10% — +1 життя; з повними життями — лежить далі. */
  useFlesh(flesh) {
    const scene = this.scene;
    const kind = fleshEffect(rand, scene.health.lives >= scene.maxLives);
    if (!kind) return;
    flesh.destroy();
    sfx('chomp');
    if (kind === 'life') {
      scene.health = heal(scene.health, 1, scene.maxLives);
      scene.floatText(L('Гнила плоть: +1 життя', 'Rotten flesh: +1 life'), '#ff7a8a');
      return;
    }
    const ms = BALANCE.zombie.flesh.tempMs;
    scene.health = giveTempHeart(scene.health, scene.nowMs, ms);
    scene.floatText(L(`Гнила плоть: тимчасове серце ${ms / 1000} с`, `Rotten flesh: temporary heart ${ms / 1000} s`), '#9ad85a');
  }

  /**
   * Фідбек-10: свій скін, HP і (якщо задано) швидкість ворога в біомі (BALANCE.<біом>.lion / .ball) або {} — як у печері/зимі.
   * Фідбек-17: hpKey — ключ таблиці HP 2-го кола <біом><Тип> (bambooLion, lavaBall).
   */
  biomeSkin(type) {
    const b = BALANCE[this.scene.biome]?.[type];
    return b ? { skin: b.sprite, baseHp: b.hp, hpKey: this.scene.biome + type[0].toUpperCase() + type.slice(1), speed: b.speed } : {};
  }

  /**
   * Снігова куля (зима) або лавова (фідбек-11) — на стіні, де гравця немає. Лавова не котиться, поки на стінах крапля
   * чи саламандра (одна стіна має лишатися вільною): стає в чергу lavaWaiting. Патч 2026-12-26b: раніше пропускала цей раз,
   * а стіна зайнята майже завжди — за 90 с з 8 спроб не з'являлась жодна.
   */
  spawnSnowball() {
    const scene = this.scene;
    const lava = scene.biome === 'lava';
    if (lava && this.waitForLavaWall('ball')) return;
    scene.spawnEnemy(new Snowball(scene, otherSide(scene.player.side), lava ? this.biomeSkin('ball') : {}));
  }

  /**
   * Пінгвін (етап 10, §10.3): вгорі біля стіни, де гравця немає; посилений (коло 1+) — парою з різницею pairGapMs.
   */
  spawnPenguins() {
    const scene = this.scene;
    const side = otherSide(scene.player.side);
    scene.spawnEnemy(new Penguin(scene, side));
    const t = scene.loop >= BALANCE.scaling.enhancedFromLoop ? BALANCE.traits.penguin : null;
    if (t) scene.time.delayedCall(t.pairGapMs, () => {
      if (!scene.dead && !hazardsSuppressed(scene.stage)) scene.spawnEnemy(new Penguin(scene, side));
    });
  }

  /**
   * Ніндзя (етап 9) у чергу: не більше одного на екрані (і в черзі), на стіні, де гравця немає, і не на стіні ходока.
   * Від сюрикена ховаються на стіні ніндзі, тож резерв без шипів — на ній (див. WallWalkers.ninjaInterval).
   */
  requestNinja() {
    const scene = this.scene;
    const busy = scene.enemies.getChildren().some((e) => e.active && e.ninja) || this.walkerQueue.some((q) => q.type === 'ninja');
    if (busy) return;
    this.walkerQueue.push({ type: 'ninja', y: ninjaY(rand, scene.scale.height), until: scene.nowMs + BALANCE.wallWalk.maxWaitMs, id: `walk${++this.walkerSeq}` });
  }

  /**
   * Саламандра (етап 11, §11.2): як ніндзя — не більше однієї, на стіні, де гравця немає. Фідбек-9: струмінь униз по її
   * стіні, тож без шипів резервується стіна гравця (Lava.salamanderDodgeWindow). Поки летить крапля — не з'являється.
   */
  requestSalamander() {
    const scene = this.scene;
    // фідбек-6: краплі (раз на ~7 с) займали стіни майже завжди, і саламандра за 80 с з'являлась один раз.
    // Тепер зайнято — вона чекає своєї черги, а наступна крапля поступається їй (spawnLavaDrop).
    if (this.waitForLavaWall('salamander')) return;
    const S = BALANCE.enemies.salamander;
    const y = scene.scale.height * (S.minYFrac + rand() * (S.maxYFrac - S.minYFrac));
    this.walkerQueue.push({ type: 'salamander', y, until: scene.nowMs + BALANCE.wallWalk.maxWaitMs, id: `walk${++this.walkerSeq}` });
  }

  /** Стіна лави зайнята або хтось уже чекає — who стає в чергу (по одному кожного виду). false — можна з'являтись. */
  waitForLavaWall(who) {
    // саламандра може чекати, доки розійдуться шипи, вже поки куля котиться (вийде, коли та мине гравця — stepNinja)
    const busy = who === 'salamander' ? this.lavaWalkerBusy : this.lavaWallBusy;
    if (!busy && !this.lavaWaiting.length) return false;
    if (!this.lavaWaiting.includes(who)) this.lavaWaiting.push(who);
    return true;
  }

  /** Стіна звільнилась: перший у черзі з'являється, крапля зсувається. Повертає, чи хтось вийшов. */
  stepLavaWaiting() {
    if (!this.lavaWaiting.length || hazardsSuppressed(this.scene.stage)) return false;
    const [who, ...rest] = this.lavaWaiting;
    if (who === 'ball' ? this.lavaWallBusy : this.lavaWalkerBusy) return false;
    this.lavaWaiting = [];
    if (who === 'ball') this.spawnSnowball();
    else this.requestSalamander();
    this.lavaWaiting = rest;
    if (who === 'salamander') this.dropAt = Math.max(this.dropAt, this.scene.nowMs + BALANCE.lava.drop.everyMs / 2);
    return true;
  }

  /** Лавова куля ще вище за гравця (фідбек-11). Проминула — стіна вільна (патч 2026-12-26b), хоч куля ще на екрані. */
  get lavaBallComing() {
    const pastY = this.scene.player.baseY + LAVA_BALL_PAST_PX;
    return this.scene.enemies.getChildren().some((e) => e.active && e.lavaBall && e.y < pastY);
  }

  /** Стіну тримає крапля, саламандра (живі чи в черзі) або куля: вони не з'являються одночасно (§11.2, ruling плану). */
  get lavaWallBusy() {
    return this.lavaBallComing || this.lavaWalkerBusy;
  }

  /** Активна лавова крапля або саламандра (жива чи в черзі). */
  get lavaWalkerBusy() {
    const scene = this.scene;
    return scene.hazards.getChildren().some((h) => h.active && h.lavaDrop)
      || scene.enemies.getChildren().some((e) => e.active && e.salamander)
      || this.walkerQueue.some((q) => q.type === 'salamander' || q.type === 'drop');
  }

  /**
   * Лавова крапля (етап 11): раз на everyMs ± jitter, не під час бою з Казаном і не разом із саламандрою.
   * Як ніндзя — через чергу: стіна краплі випадкова, протилежна резервується без шипів на час проходу краплі
   * повз гравця (Lava.dropPassWindow); крапля з'являється, коли там розійдуться шипи (не дочекалась — не з'являється).
   */
  spawnLavaDrop() {
    const scene = this.scene;
    if (this.stepLavaWaiting()) return; // саламандра чи куля чекала — її черга
    if (scene.nowMs < this.dropAt) return;
    if (!dropsAllowed(scene.bossActive) || hazardsSuppressed(scene.stage) || this.lavaWallBusy) return;
    const dropSideNow = dropSide(rand, { left: false, right: false });
    this.walkerQueue.push({ type: 'drop', dropSide: dropSideNow, until: scene.nowMs + BALANCE.wallWalk.maxWaitMs, id: `walk${++this.walkerSeq}` });
    this.dropAt = scene.nowMs + nextDropMs(rand);
  }

  /** Убита іскра розпадається на дрібні (етап 11): віялом, не більше maxSmall на екрані. */
  splitSpark(x, y) {
    const scene = this.scene;
    const alive = scene.enemies.getChildren().filter((e) => e.active && e.sparkling).length;
    const n = sparkSplit(scene.loop >= BALANCE.scaling.enhancedFromLoop, alive);
    const base = rand() * Math.PI * 2;
    for (let i = 0; i < n; i++) scene.spawnEnemy(new Sparkling(scene, x, y, base + (i * 2 * Math.PI) / n));
  }

  /** Крок ніндзі в черзі: true — ще чекає. */
  stepNinja(q, spikes) {
    const scene = this.scene;
    // крапля (етап 11) і саламандра (фідбек-9: струмінь униз по її стіні): вільною має лишитися стіна гравця / навпроти краплі;
    // ніндзя — стіна, де гравця немає (від сюрикена рятує стрибок туди)
    const side = q.type === 'drop' ? otherSide(q.dropSide) : q.type === 'salamander' ? scene.player.side : otherSide(scene.player.side);
    if (q.side && q.side !== side) this.spikeState = reserveFree(this.spikeState, q.side, 0, -1, scene.distancePx, q.id); // гравець перестрибнув
    q.side = side;
    const p = scene.player;
    const dist = Math.hypot(scene.scale.width - 2 * BALANCE.wallWidth, p.baseY - q.y);
    const scroll = scrollSpeed(scene.elapsedSec, false);
    const enh = scene.loop >= BALANCE.scaling.enhancedFromLoop;
    const t = enh ? BALANCE.traits.ninja : null;
    const extra = t ? ((t.shurikens - 1) * t.gapMs) / 1000 : 0;
    const win = q.type === 'salamander' ? salamanderDodgeWindow(enh) : q.type === 'drop' ? dropPassWindow(p.baseY) : ninjaDodgeWindow(dist, extra);
    const iv = ninjaInterval({ d0: scene.distancePx, zoneY: p.baseY, scroll, ...win });
    // поки чекаємо: відрізок рухається разом із гравцем, тож резервуємо його з запасом на весь час очікування —
    // інакше нові шипи згори заходять у нього швидше, ніж старі виходять
    const waitSec = Math.max(q.until - scene.nowMs, 0) / 1000;
    this.spikeState = reserveFree(this.spikeState, side, iv.from, iv.to + scroll * waitSec, scene.distancePx, q.id);
    if (spikesBlock(spikes, side, iv, scene.distancePx)) {
      if (scene.nowMs < q.until) return true;
      this.spikeState = reserveFree(this.spikeState, side, 0, -1, scene.distancePx, q.id);
      return false;
    }
    if (q.type === 'salamander' && this.lavaBallComing) return true; // шипи розійшлись, але куля ще котиться
    this.spikeState = reserveFree(this.spikeState, side, iv.from, iv.to, scene.distancePx, q.id); // ніндзя з'явився — лише його вікно
    if (q.type === 'drop') scene.hazards.add(new LavaDrop(scene, q.dropSide));
    else scene.spawnEnemy(q.type === 'salamander' ? new Salamander(scene, otherSide(side), q.y) : new Ninja(scene, side, q.y));
    return false;
  }

  /** Щокадру: ніндзя в черзі чекають, поки на їхній стіні розійдуться шипи (не дочекався maxWaitMs — не з'являється). */
  stepWalkers() {
    const scene = this.scene;
    if (!this.walkerQueue.length) return;
    if (hazardsSuppressed(scene.stage)) {
      this.walkerQueue = [];
      return;
    }
    const spikes = scene.hazards.getChildren().filter((h) => h.active && h.side).map((h) => ({ side: h.side, y: h.y }));
    this.walkerQueue = this.walkerQueue.filter((q) => this.stepNinja(q, spikes));
  }

  /** Зима: Санта (шанс щохвилини). */
  spawnWinterExtras() {
    const scene = this.scene;
    const s = santaDue(this.santaState, scene.elapsedSec, rand, hazardsSuppressed(scene.stage));
    this.santaState = s.state;
    if (s.spawn) {
      scene.spawnEnemy(new Santa(scene));
      sfx('jingle');
      sfx('hohoho'); // фідбек-8: Санта з'явився — «йо-хо-хо»
      scene.events.emit('hud:banner', { text: L('Санта!', 'Santa!'), ms: 1200 });
    }
  }

  /**
   * Санту збито: феєрверк, а тоді рівень — рівно стільки досвіду, скільки бракує до наступного.
   * Чекаємо, бо вікно рівня одразу затемнило б феєрверк (патч 2026-12-25).
   */
  onSantaKilled(x, y) {
    const scene = this.scene;
    fireworks(scene, x, y);
    scene.time.delayedCall(FIREWORKS_MS, () => {
      if (!scene.dead) scene.gainXp(xpToLevelUp(scene.progression.xp, xpToNext(scene.progression.level)), false, 'santa');
    });
  }

  /** Подарунок біому (зима й фідбек-14 етап 3) на траєкторії стрибка; не біля боса. */
  spawnGift() {
    const cfg = this.giftCfg;
    if (!cfg || !this.giftState) return;
    const scene = this.scene;
    const g = giftDue(this.giftState, scene.nowMs, rand, hazardsSuppressed(scene.stage), { ...cfg, everyMs: cfg.everyMs * bellGiftMul(scene.progression.relics) }); // трофеї-5: «Дзвіночок»
    this.giftState = g.state;
    if (!g.spawn) return;
    const w = BALANCE.wallWidth;
    const gift = new Gift(scene, giftX(rand, w, scene.scale.width - w), (-scene.textures.getFrame(cfg.sprite).height * BALANCE.giftScale) / 2, cfg);
    scene.pickups.add(gift);
  }
}
