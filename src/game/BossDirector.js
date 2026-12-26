import { BALANCE } from '../config/balance.js';
import { bannerVisible } from '../systems/BossPlanner.js';
import { nextSegment, runStage } from '../systems/Cycle.js';
import { rollLoot } from '../systems/Skills.js';
import { skinSprite, stepsForKill, stepsWord, wornSprites } from '../systems/Meta.js';
import { playMusic, sfx } from '../systems/Audio.js';
import { lootStepsBonus } from '../systems/KolyaLoot.js';
import { BOSS_LOOT_IDS, lootOffer } from '../systems/BossLoot.js';
import { bossIntroInfo, bossName } from '../systems/BossIntro.js';
import { FINALE_BOSS } from '../systems/Finale.js';
import { biomeMusic, bossMusic, rageMusic } from '../systems/Music.js';
import Bat from '../entities/Bat.js';
import SpiderBoss from '../entities/SpiderBoss.js';
import ShkodkoBoss from '../entities/ShkodkoBoss.js';
import KolyaBoss from '../entities/KolyaBoss.js';
import BearBoss from '../entities/BearBoss.js';
import KazanBoss from '../entities/KazanBoss.js';
import ZombieBoss from '../entities/ZombieBoss.js';
import PlaksiyBoss from '../entities/PlaksiyBoss.js';
import { rand } from '../systems/Rng.js';
import { playBossDeath } from './BossDeathFx.js';
import { L, tn } from '../i18n/index.js';


// Боси (етап 9 — третій): тип у події 'enemy:killed' → ключ відрізка, клас, трофеї. Ім'я — bossName (залежить від кола).
export const BOSS_OF_KILL = { boss: 'spider', shkodko: 'shkodko', kolya: 'kolya', bear: 'bear', lavaBear: 'lavaBear', kazan: 'kazan', zombie: 'zombie', plaksiy: 'plaksiy' };
// трофеї-5: у кожного боса з трофеями 5 карток (systems/BossLoot.js), вибір 1 з lootOffer
const lootOf = (boss) => (relics) => rollLoot(relics, rand, BOSS_LOOT_IDS[boss], lootOffer(boss));
const BOSSES = {
  spider: { make: (s) => new SpiderBoss(s), loot: lootOf('spider') },
  shkodko: { make: (s) => new ShkodkoBoss(s), loot: lootOf('shkodko') },
  kolya: { make: (s) => new KolyaBoss(s), loot: lootOf('kolya') },
  // етап 10: міні-бос без трофеїв (і без бонусу Шагів «трофеї вже твої»)
  bear: { make: (s) => new BearBoss(s), loot: null },
  lavaBear: { make: (s) => new BearBoss(s, 'lavaBear'), loot: null }, // фідбек-13: міні-бос лави
  kazan: { make: (s) => new KazanBoss(s), loot: lootOf('kazan') }, // етап 11
  // фідбек-13: унікальна картка «Армія мерців» (була без трофеїв)
  zombie: { make: (s) => new ZombieBoss(s), loot: lootOf('zombie') },
  // біом 6: був без трофеїв (рішення 2026-11-28); трофеї-5 (прохання користувача 2026-12-18) — 5 карток, як у всіх
  plaksiy: { make: (s) => new PlaksiyBoss(s), loot: lootOf('plaksiy') },
};

/**
 * Боси забігу (scene.bosses): етапи навколо боса (тиша → підготовка → бій), плашка, поява й представлення,
 * смерть боса з трофеями й наступним відрізком кола, очищення його атак, миші ведмедя.
 * Катсцена після Плаксія (finale: null → 'wait' → 'ready' → 'open' → null): поки вона не скінчилась, гра лишається в пеклі.
 * Тут живуть лише bossSpawned, bannerShown, introMusic, finale. Стан кола (seg, loop, stage, killedAtSec), introOpen,
 * bossActive, lootCards / lootTitle і fadeOut лишились у сцені: їх читають сутності, спавн, пауза й бот.
 * Від сцени бере: ці поля, elapsedSec, nowMs, health, biome, progression, meta, storage, runSteps, levelUpQueue,
 * pause, spawner, групи hazards / enemies / enemyProjectiles / pickups / bombs, методи spawnEnemy, fadeOut, setPaused,
 * openLevelUp, enterBiome, floatText, а також scale, scene, events, game.
 */
export default class BossDirector {
  constructor(scene) {
    this.scene = scene;
    this.bossSpawned = false;
    this.bannerShown = false;
    this.introMusic = true;
    this.finale = null;
  }

  /** Щокадру (на початку GameScene.update): етап забігу, зміна біому, плашка й поява боса. */
  step() {
    const scene = this.scene;
    // трофеї й рівні вже розібрано (вікна ставлять паузу, і step не йде) — можна починати
    if (this.finale === 'ready' && !scene.levelUpQueue && !scene.lootCards) {
      this.startFinale();
      return;
    }
    const stage = runStage(scene.elapsedSec, scene.seg, scene.killedAtSec);
    if (stage !== scene.stage) this.onStage(stage);
    if (scene.seg.biome !== scene.biome && !this.finale) scene.enterBiome(scene.seg.biome);
    if (scene.seg.boss && !this.bannerShown && bannerVisible(scene.elapsedSec, scene.seg.atSec)) this.showBossBanner();
    if (stage === 'fight' && !this.bossSpawned) this.startBoss();
  }

  /** Пауза і сцена BossIntro. music — false для ?intro=1 (боса немає, бойова музика не потрібна). */
  showIntro(boss, { music = true } = {}) {
    const scene = this.scene;
    const info = bossIntroInfo(boss, scene.loop);
    scene.introOpen = true;
    this.introMusic = music;
    scene.setPaused(true);
    playMusic(info.music);
    scene.scene.launch('BossIntro', info);
  }

  /** Представлення закрилось: graceMs без шкоди, бойова музика, гра йде (якщо не згорнута й не вікно рівня). */
  onIntroClosed() {
    const scene = this.scene;
    if (!scene.introOpen) return;
    scene.introOpen = false;
    scene.health = { ...scene.health, invulnerableUntil: Math.max(scene.health.invulnerableUntil, scene.nowMs + BALANCE.bossIntro.graceMs) };
    scene.inputBlockedUntil = scene.game.loop.time + BALANCE.tapGuardMs; // дотик, що закрив представлення, — не стрибок
    if (this.introMusic) playMusic(bossMusic(scene.seg.boss)); // звук v2: у кожного боса своя тема
    else playMusic(biomeMusic(scene.biome)); // ?intro=1: боса немає — грає біом
    if (scene.levelUpQueue > 0 || scene.lootCards) {
      scene.openLevelUp();
      return;
    }
    if (!scene.pause.overlayOpen) scene.setPaused(false);
  }

  /** Катсцена після пекла: гра на паузі, сцена Finale поверх неї. */
  startFinale() {
    const scene = this.scene;
    const p = scene.player;
    this.finale = 'open';
    scene.introOpen = true;
    scene.setPaused(true);
    scene.scene.launch('Finale', {
      hero: { x: p.x, y: p.y, flipX: p.flipX, texture: skinSprite(scene.meta), scale: Math.abs(p.scaleX), worn: wornSprites(scene.meta) },
    });
  }

  /**
   * Катсцена скінчилась. Біому «Випробування» ще немає (заглушка — напис у самій катсцені), тож далі, як і раніше,
   * печера наступного кола — одразу, без проявлення: під катсценою пекло вже лишилось унизу.
   */
  onFinaleClosed() {
    const scene = this.scene;
    if (this.finale !== 'open') return;
    this.finale = null;
    scene.introOpen = false;
    if (scene.seg.biome !== scene.biome) {
      for (const group of [scene.enemies, scene.hazards, scene.enemyProjectiles]) for (const o of group.getChildren().slice()) scene.fadeOut(o, group);
      scene.enterBiome(scene.seg.biome, true);
      scene.events.emit('hud:banner', { text: L(`Коло ${scene.loop + 1}`, `Loop ${scene.loop + 1}`), ms: 1800 });
    }
    scene.health = { ...scene.health, invulnerableUntil: Math.max(scene.health.invulnerableUntil, scene.nowMs + BALANCE.bossIntro.graceMs) };
    scene.inputBlockedUntil = scene.game.loop.time + BALANCE.tapGuardMs;
    if (!scene.pause.overlayOpen) scene.setPaused(false);
  }

  /** Лють боса (подія 'boss:rage'): та сама тема швидше; у павучихи — своя. */
  onRage() {
    playMusic(rageMusic(this.scene.seg.boss));
  }

  /** Перехід між етапами забігу навколо боса. */
  onStage(stage) {
    const scene = this.scene;
    scene.stage = stage;
    if (stage === 'prep') this.clearMap();
  }

  /**
   * Перед босом: шипи й бомби плавно зникають (без нагород, без зіткнень). Підбирачки (подарунок, сердечко, джерело, плоть)
   * лишаються: вони корисні, і гравець уже летить по них (патч 2026-12-26). Звичайні вороги та їхні кулі теж
   * лишаються (фідбек-6, п.11) — нових до кінця тиші після боса не буде (hazardsSuppressed у SpawnDirector).
   */
  clearMap() {
    const scene = this.scene;
    scene.spawner.pendingPlants = 0;
    for (const group of [scene.hazards, scene.bombs]) {
      for (const obj of group.getChildren().slice()) scene.fadeOut(obj, group);
    }
  }

  showBossBanner() {
    const scene = this.scene;
    this.bannerShown = true;
    sfx('bossAppear');
    const kind = scene.seg.boss === 'bear' || scene.seg.boss === 'lavaBear' ? L('МІНІ-БОС', 'MINI-BOSS') : L('БОС', 'BOSS');
    scene.events.emit('hud:banner', { text: `${kind}: ${tn(bossName(scene.seg.boss, scene.loop))}`, ms: BALANCE.boss.bannerSec * 1000 });
  }

  startBoss() {
    const scene = this.scene;
    this.bossSpawned = true;
    const boss = scene.spawnEnemy(BOSSES[scene.seg.boss].make(scene));
    boss.emitHud();
    this.showIntro(scene.seg.boss);
  }

  /**
   * Після боса: calmSec нічого небезпечного, далі вороги повертаються поступово. Наступний відрізок кола:
   * після павучихи — зима і Шкодько, після Шкодька — печера наступного кола (вороги й боси міцніші).
   */
  onBossKilled(type, obj = null, xp = 0) {
    const scene = this.scene;
    const boss = BOSSES[BOSS_OF_KILL[type]];
    const name = bossName(BOSS_OF_KILL[type], scene.loop); // до переходу на наступне коло
    scene.events.emit('hud:boss', { hp: 0, maxHp: obj?.maxHp ?? 1, name, defeated: true }); // фідбек-14 Б2
    scene.killedAtSec = scene.elapsedSec;
    scene.seg = nextSegment(scene.seg, scene.elapsedSec);
    scene.loop = scene.seg.loop;
    this.bossSpawned = false;
    this.bannerShown = false;
    if (BOSS_OF_KILL[type] === FINALE_BOSS) this.finale = 'wait';
    this.clearBossAttacks();
    if (scene.seg.biome === scene.biome) scene.spawner.resumeAfterBoss(); // фідбек-13: ведмеді — вороги того ж біому одразу після паузи
    playMusic('victory', { next: biomeMusic(this.finale ? scene.biome : scene.seg.biome) }); // після фанфари — музика біому наступного відрізка
    // фідбек-14 Б2: спершу анімація смерті (гравець бачить, що бос загинув), трофей і досвід — після неї.
    // Таймер сцени стоїть на паузі разом із грою; bossKillGraceMs > bossDeathMs — у цей час гравця ніщо не б'є.
    playBossDeath(scene, obj);
    scene.time.delayedCall(BALANCE.bossDeathMs, () => {
      if (scene.dead) return;
      scene.events.emit('hud:boss', null);
      scene.loot.onBossKilled(type); // трофеї-5: «Борщ з казана» тощо (і на міні-босах)
      this.offerLoot(type, boss, name);
      if (this.finale === 'wait') this.finale = 'ready';
      scene.gainXp(xp, true, 'boss');
    });
  }

  /**
   * Унікальні картки боса: 2 з ще не взятих (кожна — раз за забіг). У Шкодька й Колі їх лише 2, тож на наступному колі
   * пропонується та, яку не взяли. Усе вже взято — +50% Шагів боса (§0). Ведмідь (етап 10) трофеїв не має.
   */
  offerLoot(type, boss, name) {
    const scene = this.scene;
    if (boss.loot) {
      const loot = boss.loot(scene.progression.relics);
      scene.lootCards = loot.length ? loot : null;
      scene.lootTitle = L(`Трофей: ${name}`, `Trophy: ${tn(name)}`);
      const bonus = lootStepsBonus(stepsForKill(type), loot);
      if (bonus) {
        scene.gainSteps(bonus, 'boss');
        scene.floatText(L(`+${bonus} ${stepsWord(bonus)}: трофеї вже твої`, `+${bonus} gold: you own all trophies`), '#f2c440');
      }
    }
  }

  /**
   * Смерть боса (етап 10, §10.4, для всіх): зникають усі ворожі снаряди, бомби й прислужники боса (рій, малі слимаки,
   * миші й аура ведмедя), і bossKillGraceMs гравця нічого не б'є. Звичайні вороги лишаються.
   */
  clearBossAttacks() {
    const scene = this.scene;
    for (const b of scene.bombs.getChildren().slice()) b.destroy();
    for (const e of scene.enemies.getChildren().slice()) if (e.kolyaMinion || e.bossMinion || e.kazanMinion) scene.fadeOut(e, scene.enemies);
    for (const p of scene.enemyProjectiles.getChildren().slice()) scene.fadeOut(p, scene.enemyProjectiles);
    const until = scene.nowMs + BALANCE.bossKillGraceMs;
    scene.health = { ...scene.health, invulnerableUntil: Math.max(scene.health.invulnerableUntil, until) };
  }

  /** Ведмідь на 20% HP: 2 летючі миші біому biome (зимові; у Вулканічного — надрові) з верхніх кутів (прислужники — зникають разом з ним). */
  spawnBearBats(biome = 'winter') {
    const scene = this.scene;
    const { width } = scene.scale;
    const m = BALANCE.wallWidth + 30;
    for (let i = 0; i < BALANCE.bearBoss.bats; i++) {
      const bat = scene.spawnEnemy(new Bat(scene, { biome, x: i % 2 ? width - m : m, y: -20 }));
      bat.bossMinion = true;
    }
    sfx('bossAppear');
  }
}
