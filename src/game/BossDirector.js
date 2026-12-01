import { BALANCE } from '../config/balance.js';
import { bannerVisible } from '../systems/BossPlanner.js';
import { nextSegment, runStage } from '../systems/Cycle.js';
import { rollLoot } from '../systems/Skills.js';
import { saveMeta, stepsForKill } from '../systems/Meta.js';
import { playMusic, sfx } from '../systems/Audio.js';
import { SHKODKO_LOOT_IDS } from '../systems/ShkodkoLoot.js';
import { KOLYA_LOOT_IDS, lootStepsBonus } from '../systems/KolyaLoot.js';
import { KAZAN_LOOT_IDS } from '../systems/KazanLoot.js';
import { ZOMBIE_LOOT_IDS } from '../systems/ZombieLoot.js';
import { bossIntroInfo } from '../systems/BossIntro.js';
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


// Боси (етап 9 — третій): тип у події 'enemy:killed' → ключ відрізка, ім'я, клас, трофеї
export const BOSS_OF_KILL = { boss: 'spider', shkodko: 'shkodko', kolya: 'kolya', bear: 'bear', lavaBear: 'lavaBear', kazan: 'kazan', zombie: 'zombie', plaksiy: 'plaksiy' };
const BOSSES = {
  spider: { name: BALANCE.boss.name, make: (s) => new SpiderBoss(s), loot: (relics) => rollLoot(relics, rand) },
  shkodko: { name: BALANCE.shkodko.name, make: (s) => new ShkodkoBoss(s), loot: (relics) => rollLoot(relics, rand, SHKODKO_LOOT_IDS, BALANCE.shkodkoLoot.offer) },
  kolya: { name: BALANCE.kolya.name, make: (s) => new KolyaBoss(s), loot: (relics) => rollLoot(relics, rand, KOLYA_LOOT_IDS, BALANCE.kolyaLoot.offer) },
  // етап 10: міні-бос без трофеїв (і без бонусу Шагів «трофеї вже твої»)
  bear: { name: BALANCE.bearBoss.name, make: (s) => new BearBoss(s), loot: null },
  lavaBear: { name: BALANCE.lavaBear.name, make: (s) => new BearBoss(s, 'lavaBear'), loot: null }, // фідбек-13: міні-бос лави
  kazan: { name: BALANCE.kazan.name, make: (s) => new KazanBoss(s), loot: (relics) => rollLoot(relics, rand, KAZAN_LOOT_IDS, BALANCE.kazanLoot.offer) }, // етап 11
  // фідбек-13: унікальна картка «Армія мерців» (була без трофеїв)
  zombie: { name: BALANCE.zombie.name, make: (s) => new ZombieBoss(s), loot: (relics) => rollLoot(relics, rand, ZOMBIE_LOOT_IDS, BALANCE.zombieLoot.offer) },
  // біом 6: без трофеїв (рішення користувача 2026-11-28) — лише Шаги й очки
  plaksiy: { name: BALANCE.plaksiy.name, make: (s) => new PlaksiyBoss(s), loot: null },
};

/**
 * Боси забігу (scene.bosses): етапи навколо боса (тиша → підготовка → бій), плашка, поява й представлення,
 * смерть боса з трофеями й наступним відрізком кола, очищення його атак, миші ведмедя.
 * Тут живуть лише bossSpawned, bannerShown, introMusic. Стан кола (seg, loop, stage, killedAtSec), introOpen,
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
  }

  /** Щокадру (на початку GameScene.update): етап забігу, зміна біому, плашка й поява боса. */
  step() {
    const scene = this.scene;
    const stage = runStage(scene.elapsedSec, scene.seg, scene.killedAtSec);
    if (stage !== scene.stage) this.onStage(stage);
    if (scene.seg.biome !== scene.biome) scene.enterBiome(scene.seg.biome);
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
   * Перед босом: шипи, підбирачки й бомби плавно зникають (без нагород, без зіткнень). Звичайні вороги та їхні кулі
   * лишаються (фідбек-6, п.11) — нових до кінця тиші після боса не буде (hazardsSuppressed у SpawnDirector).
   */
  clearMap() {
    const scene = this.scene;
    scene.spawner.pendingPlants = 0;
    for (const group of [scene.hazards, scene.pickups, scene.bombs]) {
      for (const obj of group.getChildren().slice()) scene.fadeOut(obj, group);
    }
  }

  showBossBanner() {
    const scene = this.scene;
    this.bannerShown = true;
    sfx('bossAppear');
    const kind = scene.seg.boss === 'bear' || scene.seg.boss === 'lavaBear' ? 'МІНІ-БОС' : 'БОС';
    scene.events.emit('hud:banner', { text: `${kind}: ${BOSSES[scene.seg.boss].name}`, ms: BALANCE.boss.bannerSec * 1000 });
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
    scene.events.emit('hud:boss', { hp: 0, maxHp: obj?.maxHp ?? 1, name: boss.name, defeated: true }); // фідбек-14 Б2
    scene.killedAtSec = scene.elapsedSec;
    scene.seg = nextSegment(scene.seg, scene.elapsedSec);
    scene.loop = scene.seg.loop;
    this.bossSpawned = false;
    this.bannerShown = false;
    this.clearBossAttacks();
    if (scene.seg.biome === scene.biome) scene.spawner.resumeAfterBoss(); // фідбек-13: ведмеді — вороги того ж біому одразу після паузи
    playMusic('victory', { next: biomeMusic(scene.seg.biome) }); // після фанфари — музика біому наступного відрізка
    // фідбек-14 Б2: спершу анімація смерті (гравець бачить, що бос загинув), трофей і досвід — після неї.
    // Таймер сцени стоїть на паузі разом із грою; bossKillGraceMs > bossDeathMs — у цей час гравця ніщо не б'є.
    playBossDeath(scene, obj);
    scene.time.delayedCall(BALANCE.bossDeathMs, () => {
      if (scene.dead) return;
      scene.events.emit('hud:boss', null);
      this.offerLoot(type, boss);
      scene.gainXp(xp, true);
    });
  }

  /**
   * Унікальні картки боса: 2 з ще не взятих (кожна — раз за забіг). У Шкодька й Колі їх лише 2, тож на наступному колі
   * пропонується та, яку не взяли. Усе вже взято — +50% Шагів боса (§0). Ведмідь (етап 10) трофеїв не має.
   */
  offerLoot(type, boss) {
    const scene = this.scene;
    if (boss.loot) {
      const loot = boss.loot(scene.progression.relics);
      scene.lootCards = loot.length ? loot : null;
      scene.lootTitle = `Трофей: ${boss.name}`;
      const bonus = lootStepsBonus(stepsForKill(type), loot);
      if (bonus) {
        scene.meta = { ...scene.meta, steps: scene.meta.steps + bonus };
        scene.runSteps += bonus;
        saveMeta(scene.storage, scene.meta);
        scene.floatText(`+${bonus} Шагів: трофеї вже твої`, '#f2c440');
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
