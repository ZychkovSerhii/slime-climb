import * as Phaser from 'phaser';
import { BALANCE } from '../config/balance.js';
import { scrollSpeed } from '../systems/Difficulty.js';
import { biomeIndex, firstSegment } from '../systems/Cycle.js';
import { createStatus, isPoisoned, isRoared, isSlimed, isStuck, playerSpeedMul, poison, roar, slime, stick } from '../systems/Status.js';
import { xpToLevelUp } from '../systems/Biome.js';
import { loadSettings } from '../systems/Settings.js';
import { addXp, applyCard, cardUpgrade, createProgression, killXp, rollLevelUp, weaponCard, xpToNext } from '../systems/Progression.js';
import { weaponJumpMul } from '../systems/Weapons.js';
import { clampDelta } from '../systems/Time.js';
import { applyDamage, createHealth, heal, levelUpGrace, tempHeartLeft } from '../systems/Health.js';
import { LOOT_SKIP, breakArmor, cardLoot, createInvis, isInvisible, jumpMul, maxLivesFor, stepArmor } from '../systems/Skills.js';
import { cardSlot } from '../systems/Arsenal.js';
import { inPauseButton } from '../systems/Layout.js';
import { heightPoints, killPoints } from '../systems/Score.js';
import { accessorySprite, loadMeta, recordKill, saveMeta, skinSprite } from '../systems/Meta.js';
import { browserStorage } from '../systems/HighScore.js';
import { sfx, stopMusic } from '../systems/Audio.js';
import { boneArmorBonus } from '../systems/ZombieLoot.js';
import Player from '../entities/Player.js';
import BiomeDirector from '../game/BiomeDirector.js';
import BossDirector, { BOSS_OF_KILL } from '../game/BossDirector.js';
import Combat from '../game/Combat.js';
import LootEffects from '../game/LootEffects.js';
import PauseController from '../game/PauseController.js';
import SpawnDirector from '../game/SpawnDirector.js';
import HellDirector from '../game/HellDirector.js';
import SkillButtons from '../game/SkillButtons.js';
import FormSkills from '../game/FormSkills.js';
import RunRecorder from '../game/RunRecorder.js';
import { endRun } from '../game/endRun.js';
import { healForNewLevels } from '../game/LevelHealing.js';
import { hasForm } from '../systems/Forms.js';
import { loadTuning, setTuning, tuning } from '../systems/Tuning.js';
import { canBoil, useBoil } from '../systems/KazanLoot.js';
import { parseSeed, rand, seedRun } from '../systems/Rng.js';
import { hitName, hitSource } from '../game/hitSource.js';
import { pickUpGift } from '../game/Gifts.js';
import { L, tn } from '../i18n/index.js';

const POISON_TINT = 0xb0d040; // слизак і так зелений — під отрутою він темніший, болотний
const ROAR_TINT = 0x9fb4c8; // приголомшений ричанням — сірувато-блакитний
const STUCK_TINT = 0xf0f0f0; // фідбек-14 4б: прилип до сітки павучихи — білястий
const SLIME_TINT = 0xf0b8d8; // у слизу Колі — рожевуватий
const FADE_MS = 600; // шипи й вороги плавно зникають перед босом; глибини фону: фон −3, сніг −2 (Snow.js), стіни −1, решта 0

export default class GameScene extends Phaser.Scene {
  constructor() {
    super('Game');
  }

  create() {
    seedRun((this.seed = parseSeed(window.location.search, Date.now()))); // ?seed=N — повтор забігу (бот балансу)
    const { width, height } = this.scale;

    // Clock.paused не скидається Phaser при перезапуску сцени — скидаємо самі
    this.time.paused = false;
    // менеджер анімацій спільний для всієї гри — після виходу з паузи в меню його треба відпустити
    this.anims.resumeAll();
    this.elapsedSec = 0;
    this.distancePx = 0;
    this.currentScroll = scrollSpeed(0, false);
    this.paused = false;
    this.maxLives = maxLivesFor(0);
    this.health = createHealth(this.maxLives);
    // скіли етапу 4b і трофеї павучихи
    this.invis = createInvis();
    this.armor = null; // «Кожух з павучихи»: { on, regenAt }
    this.loot = new LootEffects(this); // ефекти трофеїв босів (Оксанка, мішок, личинка, черпачок…)
    this.lootCards = null; // картки трофеїв, що чекають на вікно (після смерті боса)
    this.lootTitle = null; // заголовок вікна трофеїв: чий трофей
    this.kazanBoil = null; // «Я КАЗАН»: { usedAtLevel } (етап 11)
    this.killScore = 0;
    // мета-прогрес (етап 5): Шаги й лічильники пишуться в сховище одразу при вбивстві — закритий посеред забігу застосунок їх не губить
    this.storage = browserStorage();
    // режим налаштувань: множники читаються один раз на забіг (до створення будь-якого ворога)
    setTuning(loadTuning(this.storage));
    this.meta = loadMeta(this.storage);
    this.runSteps = 0;
    this.progression = createProgression();
    this.levelUpQueue = 0;
    this.levelUpOpen = false;
    this.introOpen = false; // представлення боса (етап 9): гра на паузі
    this.inputBlockedUntil = 0;
    this.lastHud = '';
    this.dead = false;
    // Зброя гравця — частина прогресії, картки поліпшень змінюють її
    this.weapon = this.progression.weapon;
    this.spawner = new SpawnDirector(this); // шипи, вороги за розкладом, черга ходоків, зима, сердечка
    // Коло біомів (етап 6b, systems/Cycle): відрізок — біом і бос наприкінці; етап рахує runStage
    // (calm → before/after → prep → fight). killedAtSec — секунда смерті попереднього боса (тиша й плавний спавн).
    // Перевірка: ?boss=1 — павучиха на 6-й с, ?winter=1 — зима без боса, ?shkodko=1 — зима і Шкодько на 6-й с,
    // ?bamboo=1 — бамбук без боса, ?kolya=1 — бамбук і Коля на 6-й с (етап 9);
    // ?lava=1 — лава без боса, ?kazan=1 — лава і Казан на 6-й с, ?loop=N — почати з кола N (етап 11); ?grass=1, ?zombie=1 — біом 5; ?hell=1, ?portal=1 — 6.
    const q = new URLSearchParams(window.location.search);
    const start = ['plaksiy', 'hell', 'portal', 'zombie', 'grass', 'kazan', 'lavabear', 'lava', 'bear', 'kolya', 'bamboo', 'shkodko', 'winter'].find((k) => q.get(k) === '1') ?? (q.get('boss') === '1' ? 'spider' : 'cave');
    this.seg = firstSegment(start, Math.max(0, Math.min(9, parseInt(q.get('loop') ?? '0', 10) || 0)));
    this.loop = this.seg.loop; // номер кола з 0: вороги й боси міцніші (Enemy читає scene.loop)
    this.stage = 'before';
    this.killedAtSec = null;
    this.bosses = new BossDirector(this); // етапи навколо боса, представлення, смерть і трофеї
    this.status = createStatus();
    this.biome = 'cave';
    this.settings = loadSettings(browserStorage());
    this.landedAt = -Infinity; // коли слизак востаннє приземлився (пільга від струменя саламандри)
    this.debugWeapon = q.get('weapon'); // ?weapon=axe|chakra|shotgun — одразу з повністю вкачаною зброєю (для перевірки)

    this.biomes = new BiomeDirector(this); // фон, стіни й погода біому

    // Групи об'єктів, що їдуть разом зі світом
    this.hazards = this.physics.add.group();
    this.enemies = this.physics.add.group();
    this.playerProjectiles = this.physics.add.group();
    this.enemyProjectiles = this.physics.add.group();
    // те, що зникає перед босом: без зіткнень, але ще їде разом зі світом, поки не розтане
    this.fading = this.add.group();
    this.pickups = this.physics.add.group(); // подарунки зими
    this.bombs = this.add.group(); // подарунки-бомби Шкодька (вибух перевіряє відстань сам)
    this.friendlyBombs = this.add.group(); // свої бомби з карток Шкодька (б'ють ворогів, не гравця)
    this.scrollingGroups = [this.hazards, this.enemies, this.playerProjectiles, this.enemyProjectiles, this.fading, this.pickups, this.bombs, this.friendlyBombs];

    this.player = new Player(this);
    this.player.setSkin(skinSprite(this.meta));
    this.player.setAccessory(accessorySprite(this.meta)); // патч 2026-12-21: окуляри з магазину
    this.combat = new Combat(this); // автоатака, вигляд зброї, влучання, шляпи, міні-сокира
    this.buttons = new SkillButtons(this);
    this.forms = new FormSkills(this); // фідбек-8: кнопки трансформацій
    if (BALANCE.weapons[this.debugWeapon]) {
      for (let i = 0; i < BALANCE.weapons[this.debugWeapon].steps; i++) this.progression = applyCard(this.progression, weaponCard(this.debugWeapon));
      this.combat.weaponView.setMain(this.debugWeapon);
    }
    // ?cards=hat,hat,invisibility,loot:web — картки й трофеї з першої секунди (для перевірки)
    const debugCards = new URLSearchParams(window.location.search).get('cards');
    for (const id of debugCards ? debugCards.split(',') : []) this.applyPicked(id);

    this.hell = new HellDirector(this); // біом 6: портал, вихід з пекла, підпал
    this.physics.add.overlap(this.player, this.hazards, (p, h) => this.hurtPlayer(1, h) && h.burns && this.hell.burn()); // лава пекла підпалює
    this.physics.add.overlap(this.player, this.enemies, (player, enemy) => {
      if (this.paused || !enemy.active) return;
      enemy.onTouch?.(); // аура ведмедя сповільнює (етап 10)
      if (enemy.harmless) return; // Санта не б'є
      // отрута — лише коли удар справді пройшов (не під час невразливості)
      if (this.hurtPlayer(1, enemy) && enemy.poisons) this.poisonPlayer();
    });
    this.physics.add.overlap(this.player, this.pickups, (player, gift) => this.collectGift(gift));
    this.physics.add.overlap(this.player, this.enemyProjectiles, (player, bullet) => {
      if (this.paused || !bullet.active) return;
      bullet.isEnemyShot = true; // трофеї-5: «Голодний Коля» відрізняє снаряд від дотику (снаряд знищується до hurtPlayer)
      bullet.destroy();
      if (bullet.sticks) return this.stickPlayer(); // сітка павучихи (фідбек-14 4б): не б'є, лише тримає
      if (this.hurtPlayer(1, bullet) && bullet.burns) this.hell.burn(); // вогняна куля пекла підпалює (вигляд)
    });

    this.combat.bindHits();
    this.recorder = new RunRecorder(this); // статистика забігів (вимкнена під ботом і з параметрами URL)

    const onKilled = ({ type, x, y, obj, src }) => {
      if (this.dead) return;
      this.loot.onEnemyKilled({ type, x, y, obj, src, isBoss: Boolean(BOSS_OF_KILL[type] || obj?.isBoss) }); // трофеї-5: і частини боса (уламки Колі)
      if (type === 'spark') this.spawner.splitSpark(x, y);
      sfx('kill');
      this.killScore += killPoints(type);
      this.onMetaKill(type, BOSS_OF_KILL[type] ? 'boss' : 'kill');
      // Санта дає рівень: рівно стільки досвіду, скільки бракує до наступного
      const xp = type === 'santa' ? xpToLevelUp(this.progression.xp, xpToNext(this.progression.level)) : killXp(type, { biome: this.biomeIdx });
      if (BOSS_OF_KILL[type]) this.bosses.onBossKilled(type, obj, xp); // фідбек-14 Б2: досвід і трофей — після анімації смерті
      else this.gainXp(xp, false, type === 'santa' ? 'santa' : 'kill');
    };
    const onPicked = (id) => this.onCardPicked(id);
    const onRage = () => this.bosses.onRage();
    const onIntroClosed = () => this.bosses.onIntroClosed();
    this.events.on('intro:closed', onIntroClosed);
    this.buttons.bind(Phaser.Scenes.Events.SHUTDOWN); // невидимість і перемикання зброї
    this.forms.bind(Phaser.Scenes.Events.SHUTDOWN);
    this.events.on('enemy:killed', onKilled);
    this.events.on('levelup:picked', onPicked);
    this.events.on('boss:rage', onRage);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.events.off('enemy:killed', onKilled);
      this.events.off('levelup:picked', onPicked);
      this.events.off('boss:rage', onRage);
      this.events.off('intro:closed', onIntroClosed);
      this.scene.stop('LevelUp');
      this.scene.stop('BossIntro');
      stopMusic();
    });

    this.scene.launch('Hud');

    this.input.on('pointerdown', (pointer) => {
      if (this.paused || this.dead || this.game.loop.time < this.inputBlockedUntil) return;
      // кнопка паузи в правому верхньому куті (фідбек-6): малює HUD, ловимо тут — щоб тап не став стрибком
      if (inPauseButton(pointer.x, pointer.y, this.scale.width, this.scene.get('Hud').top ?? 0)) {
        this.pauseWithOverlay('button');
        return;
      }
      // тап по кнопці невидимості чи зброї не стрибок (кнопки малює і ловить HUD)
      if (this.buttons.blocksTap(pointer.x, pointer.y) || this.forms.blocksTap(pointer.x, pointer.y)) return;
      this.player.press();
    });
    // відпускання рахуємо завжди: інакше утримання «застрягне», якщо палець підняли під час паузи
    this.input.on('pointerup', () => this.player.release());
    this.player.on('jumped', () => sfx('jump'));
    this.player.on('landed', () => {
      this.landedAt = this.nowMs;
    });
    this.player.on('reversed', () => sfx('reverse'));
    this.player.on('chargeFired', () => sfx('charge'));

    if (this.seg.biome !== 'cave') this.enterBiome(this.seg.biome); // до перших шипів — щоб одразу були бурульки
    this.spawner.spawnSpikes(); // шипи видно з першого кадру

    this.pause = new PauseController(this);
    // ?intro=1 — представлення павучихи одразу після старту (перевірка §9.3)
    if (q.get('intro') === '1') this.bosses.showIntro('spider', { music: false });
    this.pause.watchVisibility();
    this.layoutWidth = this.scale.width;
    const onResize = () => this.relayout();
    this.scale.on(Phaser.Scale.Events.RESIZE, onResize);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.scale.off(Phaser.Scale.Events.RESIZE, onResize));
  }

  /** Досвід (вбивства, подарунки): нові рівні лікують і відкривають вікно карток. from — звідки, для статистики. */
  gainXp(amount, bossKill = false, from = 'kill') {
    const before = this.progression.level;
    const mul = from === 'santa' ? 1 : tuning().xp * this.loot.xpMul(from); // Санта — рівно до рівня, без множників; режим налаштувань; трофеї-5
    const gained = Math.max(1, Math.round(amount * mul));
    const r = addXp(this.progression, gained);
    this.events.emit('run:xp', gained, from);
    this.progression = r.progression;
    this.levelUpQueue += r.levelsGained;
    healForNewLevels(this, { fromLevel: before, levelsGained: r.levelsGained, bossKill }); // game/LevelHealing.js
    if ((this.levelUpQueue > 0 || this.lootCards) && !this.levelUpOpen && !this.introOpen) this.openLevelUp();
  }

  /** Пауза гри і вікно вибору картки (по одному на кожен набраний рівень). */
  openLevelUp() {
    this.levelUpOpen = true;
    this.setPaused(true);
    sfx('levelUp');
    this.launchLevelUp();
  }

  /**
   * Наступне вікно: спершу трофеї павучихи (якщо чекають), далі вікна рівня —
   * 2 звичайні картки + зброя (rollLevelUp запам'ятовує, яку зброю запропонували).
   */
  launchLevelUp() {
    const slotPick = this.buttons.slotWindow(); // етап 14: вкачана зброя чекає слота — спершу це
    if (slotPick) {
      this.scene.launch('LevelUp', slotPick);
      return;
    }
    if (this.lootCards) {
      this.scene.launch('LevelUp', { cards: [...this.lootCards, LOOT_SKIP], title: this.lootTitle ?? L(`Трофей: ${BALANCE.boss.name}`, `Trophy: ${tn(BALANCE.boss.name)}`) });
      return;
    }
    const r = rollLevelUp(this.progression, rand);
    this.progression = r.progression;
    const { picks, arsenal } = this.progression;
    this.scene.launch('LevelUp', { cards: r.cards, picks, arsenal });
  }

  /** Застосовує картку (звичайну, зброю, скіл чи трофей) і її наслідки в сцені. */
  applyPicked(id) {
    const mainBefore = this.progression.arsenal.main;
    this.progression = applyCard(this.progression, id);
    this.weapon = this.progression.weapon;
    const main = this.progression.arsenal.main;
    if (main !== mainBefore) this.combat.onMainWeapon(main);
    if (id === 'extraLife') {
      this.maxLives = maxLivesFor(this.progression.picks.extraLife, boneArmorBonus(this.progression.relics)); // трофеї-5: панцир не губиться
      this.health = heal(this.health, 2, this.maxLives); // фідбек-7: нове серце одразу активне (+1 макс, +2 життя)
    }
    this.combat.onSkill(id); // шляпи, сюрикени
    const up = cardUpgrade(id);
    if (up) this.combat.onWeaponUpgrade(up);
    const loot = cardLoot(id);
    if (loot) this.loot.onLoot(loot);
  }

  onCardPicked(id) {
    if (cardLoot(id) || id === LOOT_SKIP) this.lootCards = null;
    else if (cardSlot(id) === null) this.levelUpQueue = Math.max(this.levelUpQueue - 1, 0);
    if (id !== LOOT_SKIP) this.applyPicked(id);
    this.emitHud();
    if (this.levelUpQueue > 0 || this.lootCards || this.progression.arsenal.pending) {
      this.launchLevelUp();
      return;
    }
    this.levelUpOpen = false;
    this.health = levelUpGrace(this.health, this.nowMs); // фідбек-14 Б1: снаряд, що летів до вікна, не б'є одразу
    this.inputBlockedUntil = this.game.loop.time + BALANCE.tapGuardMs;
    // якщо застосунок згортали під час вибору — лишаємось на паузі з «Продовжити»
    if (!this.pause.overlayOpen) this.setPaused(false);
  }

  // Пауза живе в game/PauseController; ці три методи — зовнішній договір (main.js, HUD, сутності, бот).
  pauseWithOverlay(reason = 'app') {
    this.pause.openOverlay(reason);
  }

  quitToMenu() {
    this.pause.quitToMenu();
  }

  setPaused(paused) {
    this.pause.set(paused);
  }

  /** Зміна розміру екрана: стіни на всю висоту, слизак на своїй висоті й стіні. */
  relayout() {
    const { width, height } = this.scale;
    // усе, що прикріплене до правої стіни (шипи, рослини, лев на стіні), їде разом із нею
    const dx = width - (this.layoutWidth ?? width);
    this.layoutWidth = width;
    for (const group of [this.hazards, this.enemies]) {
      for (const obj of group.getChildren()) {
        if (obj.side === 'right' && !obj.lunging) obj.x += dx;
      }
    }
    this.biomes.relayout();
    this.player.relayout();
    this.pause.relayout();
  }

  /** Скільки біомів пройдено (етап 10): звичайні вороги міцніші ×1,15 за кожен (Enemy читає). */
  get biomeIdx() {
    return biomeIndex(this.seg);
  }

  /** Час гри в мс: не йде під час паузи, тож невразливість теж стоїть. */
  get nowMs() {
    return this.elapsedSec * 1000;
  }

  get score() {
    return heightPoints(this.distancePx) + this.killScore;
  }

  /** Удар по гравцю: amount — скільки життів (Пшикач — 3), src — хто вдарив (hitName). true — життя справді знято. */
  hurtPlayer(amount = 1, src = null) {
    // фізика може зробити ще кілька кроків у кадрі, де гру поставили на паузу (вікно рівня)
    if (this.dead || this.paused) return false;
    this.lastHurtSrc = hitName(src) ?? hitSource(this); // статистика й бот: джерело останнього удару
    if (isInvisible(this.invis, this.nowMs)) return false;
    if (this.nowMs >= this.health.invulnerableUntil && this.loot.blockHit(src)) return false; // трофеї-5: «Голодний Коля»…
    // «Кожух з павучихи»: першим знімається чорне життя-броня (з тією ж невразливістю)
    if (this.armor?.on && this.nowMs >= this.health.invulnerableUntil) {
      this.armor = breakArmor(this.armor, this.nowMs);
      this.health = { ...this.health, invulnerableUntil: this.nowMs + BALANCE.invulnerableMs };
      this.events.emit('player:hurt', 1, this.lastHurtSrc); // як у бота: броня — теж удар
      sfx('hurt');
      this.blink();
      this.loot.onHurt(src);
      return true;
    }
    // «Я КАЗАН» (етап 11): раз за рівень замість втрати життя — щит і кільце лави
    if (hasForm(this.progression, 'iamkazan') && this.nowMs >= this.health.invulnerableUntil && canBoil(this.kazanBoil, this.progression.level)) {
      this.kazanBoil = useBoil(this.kazanBoil, this.progression.level);
      this.loot.lavaRing();
      return false;
    }
    const r = applyDamage(this.health, this.nowMs, amount);
    this.health = r.health;
    if (!r.tookDamage) return false;
    this.events.emit('player:hurt', amount, this.lastHurtSrc); // статистика забігу: і удар, що вбив
    if (r.died && !this.loot.revive()) { // трофеї-5: «Останній шанс» (раз за біом)
      endRun(this, src);
      return true;
    }
    sfx('hurt');
    this.blink();
    this.loot.onHurt(src);
    return true;
  }

  /** Отруєння від павучка рою: слизак повільніший і болотного кольору. */
  poisonPlayer() {
    if (this.dead) return;
    this.status = poison(this.status, this.nowMs);
    sfx('poison');
  }

  /** Сітка павучихи (фідбек-14 4б): слизак прилипає й не стрибає stuckMs; невидимого сітка не бачить. */
  stickPlayer() {
    if (this.dead || isInvisible(this.invis, this.nowMs)) return;
    this.status = stick(this.status, this.nowMs);
    sfx('poison');
  }

  /** Слиз Колі на стіні (фідбек-14 4б): стрибок повільніший ще slowMs. */
  slimePlayer() {
    if (!this.dead) this.status = slime(this.status, this.nowMs);
  }

  /** Швидкість і колір слизака за станами (щокадру). */
  applyStatus() {
    const now = this.nowMs;
    const form = hasForm(this.progression, 'form'); // без «Полукровки» інша трансформація скасовує стрибок павука
    this.player.speedMul = playerSpeedMul(this.status, now) * jumpMul(weaponJumpMul(this.progression.arsenal.main), form);
    this.player.stuckUntil = this.status.stuckUntil;
    this.armor = stepArmor(this.armor, now);
    // невидимість: напівпрозорий; після неї — звичайна прозорість (блимання невразливості керує нею саме)
    const invisible = isInvisible(this.invis, now);
    if (invisible) this.player.setAlpha(BALANCE.skills.invisibility.alpha);
    else if (this.wasInvisible) this.player.setAlpha(1);
    this.wasInvisible = invisible;
    // ричання ведмедя важливіше за отруту: від нього стрибок утричі повільніший
    const tint = isStuck(this.status, now) ? STUCK_TINT : isRoared(this.status, now) ? ROAR_TINT : isSlimed(this.status, now) ? SLIME_TINT : isPoisoned(this.status, now) ? POISON_TINT : null;
    if (tint !== this.player.statusTint) {
      this.player.statusTint = tint;
      if (tint !== null) this.player.setTint(tint);
      else this.player.clearTint();
    }
  }

  blink() {
    const half = BALANCE.invulnerableBlinkMs;
    this.player.setAlpha(1);
    this.tweens.add({
      targets: this.player,
      alpha: 0.25,
      duration: half,
      yoyo: true,
      repeat: Math.ceil(BALANCE.invulnerableMs / (2 * half)) - 1,
      onComplete: () => this.player.setAlpha(1),
    });
  }

  // Бій живе в game/Combat; visibleEnemies лишився делегатом — його кличуть Familiar і LootEffects.
  visibleEnemies() {
    return this.combat.visibleEnemies();
  }

  // Спавн живе в game/SpawnDirector; spawnEnemies лишився делегатом — його глушить бот (playtest --no-enemies).
  spawnEnemies() {
    this.spawner.spawnEnemies();
  }

  spawnEnemy(enemy) {
    this.enemies.add(enemy);
    enemy.spawned();
    return enemy;
  }

  /** Іде бій з босом: світ сповільнений (scrollSpeed), шипів і звичайних ворогів немає. */
  get bossActive() {
    return this.stage === 'fight';
  }

  /** Об'єкт плавно зникає: без нагород і зіткнень, але ще їде зі світом, поки не розтане. */
  fadeOut(obj, group) {
    group.remove(obj);
    if (obj.body) obj.body.enable = false;
    obj.setActive(false); // зупиняє preUpdate: рослина не стріляє, лев не стрибає
    this.fading.add(obj);
    this.tweens.add({ targets: obj, alpha: 0, duration: FADE_MS, onComplete: () => obj.destroy() });
  }

  // Боси живуть у game/BossDirector; spawnBearBats лишився делегатом — його кличе BearBoss.
  spawnBearBats(biome) {
    this.bosses.spawnBearBats(biome);
  }

  /** Дотик до подарунка, сердечка, джерела чи м'яса (game/Gifts.js); бот і zombietest кличуть через сцену. */
  collectGift(gift) {
    pickUpGift(this, gift);
  }

  /** Бульбашка щита навколо слизака на ms (сам захист — невразливість у health). */
  showShield(ms) {
    this.shieldFx?.destroy();
    const r = BALANCE.playerSize * 0.8;
    const fx = this.add.circle(this.player.x, this.player.y, r, 0x9fe0ff, 0.18).setStrokeStyle(3, 0x9fe0ff, 0.8).setDepth(40);
    this.shieldFx = fx;
    this.shieldUntil = this.nowMs + ms;
  }

  /** Щокадру: бульбашка йде за слизаком і зникає, коли щит скінчився. */
  stepShield() {
    if (!this.shieldFx) return;
    this.shieldFx.setPosition(this.player.x, this.player.y);
    const left = this.shieldUntil - this.nowMs;
    if (left <= 0) {
      this.shieldFx.destroy();
      this.shieldFx = null;
    } else if (left < 600) this.shieldFx.setAlpha(Math.floor(left / 100) % 2 ? 1 : 0.3); // блимає перед кінцем
  }

  /** Ричання ведмедя дістало слизака (невидимого — ні). */
  roarPlayer() {
    if (this.dead || isInvisible(this.invis, this.nowMs)) return;
    this.status = roar(this.status, this.nowMs);
  }

  /** Перехід у новий біом: розклад ворогів, бурульки, плавна зміна фону й стін, сніг. */
  enterBiome(biome) {
    const from = this.biome;
    this.biome = biome;
    // після боса — перший ворог через enemiesSec від смерті боса (фідбек-13), решта — з проміжками розкладу біому
    const afterBoss = this.elapsedSec >= 0.5;
    const startSec = afterBoss ? (this.killedAtSec ?? this.elapsedSec) + (this.seg.after?.enemiesSec ?? BALANCE.boss.enemiesSec) : 0;
    this.spawner.onBiome(biome, startSec, afterBoss ? BALANCE.boss.afterFromMul : 1); // фідбек-8: перші вороги на 30% раніше
    const instant = from === biome || this.elapsedSec < 0.5;
    this.biomes.enter(biome, instant);
  }

  /** Шаги за забіг: у гаманець (meta) і в лічильник забігу; from (gift, boss, loot…) — для статистики. */
  gainSteps(n, from) {
    this.meta = { ...this.meta, steps: this.meta.steps + n };
    this.runSteps += n;
    saveMeta(this.storage, this.meta);
    this.events.emit('run:steps', n, from);
  }

  /** Вбивство для мета-прогресу: Шаги, лічильник, досягнення (тост у HUD). from — kill | boss (статистика). */
  onMetaKill(type, from = 'kill') {
    const r = recordKill(this.meta, type);
    this.meta = r.meta;
    this.runSteps += r.steps;
    saveMeta(this.storage, this.meta);
    this.events.emit('run:steps', r.steps, from);
    for (const a of r.unlocked) this.events.emit('hud:toast', a.title);
  }

  emitHud() {
    const s = {
      timeSec: this.elapsedSec,
      score: this.score,
      lives: this.health.lives,
      maxLives: this.maxLives,
      armor: this.armor ? (this.armor.on ? 'on' : 'off') : null,
      temp: tempHeartLeft(this.health, this.nowMs, BALANCE.zombie.flesh.tempMs), // біом 5: тимчасове серце
      invis: this.buttons.invisHud(),
      slots: this.buttons.switchHud(),
      forms: this.forms.hud(),
      level: this.progression.level,
      xp: this.progression.xp,
      xpToNext: xpToNext(this.progression.level),
      steps: this.runSteps,
    };
    const inv = s.invis ? `${s.invis.active}|${Math.floor(s.invis.charge * 40)}` : '';
    const key = `${Math.floor(s.timeSec)}|${s.score}|${s.lives}|${s.maxLives}|${s.armor}|${Math.ceil(s.temp * 15)}|${inv}|${s.level}|${s.xp}|${s.steps}|${s.slots?.active}|${s.forms?.map((f) => `${f.active}${Math.floor(f.charge * 40)}`).join()}`;
    if (key === this.lastHud) return;
    this.lastHud = key;
    this.events.emit('hud:update', s);
  }

  /** Зсуває все, що їде зі світом, вниз на dy і знищує те, що пішло за нижній край. */
  scrollObjects(dy) {
    const limit = this.scale.height + BALANCE.offscreenMarginPx;
    for (const group of this.scrollingGroups) {
      for (const obj of group.getChildren().slice()) {
        if (obj.scrollsWithWorld === false) continue;
        obj.y += dy;
        if (obj.y > limit) obj.destroy();
      }
    }
    this.biomes.scroll(dy);
  }

  update(time, delta) {
    if (this.paused || this.dead) return;
    const dt = clampDelta(delta);
    this.elapsedSec += dt / 1000;
    this.bosses.step(); // етап забігу, зміна біому, плашка й поява боса
    this.hell.step(); // портал після Мерця, вихід з пекла, полум'я на слизаку
    this.currentScroll = scrollSpeed(this.elapsedSec, this.bossActive);
    const dy = (this.currentScroll * dt) / 1000;
    this.distancePx += dy;
    this.applyStatus();
    this.forms.step(dt);
    this.player.step(dt);
    this.combat.weaponView.update();
    this.scrollObjects(dy);
    this.biomes.step(dt, dy);
    this.spawner.spawnSpikes();
    this.spawnEnemies();
    this.combat.autoFire(dt);
    this.combat.stepHelpers(dt); // шляпи, сюрикени
    this.loot.oksana?.step(dt);
    this.combat.stepMiniAxes(dt);
    this.loot.step();
    this.stepShield();
    this.emitHud();
  }

  // ---------- Скіли етапу 4b і трофеї павучихи ----------

  /** Короткий напис над слизаком, що спливає й тане. */
  floatText(text, color) {
    const t = this.add.text(this.player.x, this.player.y - 30, text, { fontFamily: 'monospace', fontSize: '22px', color, stroke: '#000', strokeThickness: 3 })
      .setOrigin(0.5).setDepth(50);
    this.tweens.add({ targets: t, y: t.y - 40, alpha: 0, duration: 900, onComplete: () => t.destroy() });
  }
}
