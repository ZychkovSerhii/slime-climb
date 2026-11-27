import { BALANCE } from '../config/balance.js';
import { afterHell, hellSegment } from '../systems/Cycle.js';
import { hellEnded, portalDue } from '../systems/Hell.js';
import { sfx } from '../systems/Audio.js';
import { animKey } from '../art/sprites/index.js';
import Portal from '../entities/Portal.js';

const P = BALANCE.portal;
const BURN = BALANCE.hell.burn;

/**
 * Біом 6 (scene.hell): портал після Мерця-Велетня, вхід у пекло, вихід з пекла (PR 1 — за durationSec, без боса)
 * і підпал слизака (лава й вогняні кулі: лише вигляд — полум'я на слизаку і червоний спалах екрана).
 * Стан кола (seg, loop, killedAtSec) лишається в сцені; зміну біому робить BossDirector.step (seg.biome ≠ scene.biome).
 * Від сцени бере: seg, loop, killedAtSec, elapsedSec, player, dead, paused, scrollingGroups, physics, add, tweens,
 * cameras, scale, events.
 */
export default class HellDirector {
  constructor(scene) {
    this.scene = scene;
    this.portals = scene.physics.add.group();
    scene.scrollingGroups.push(this.portals);
    this.portal = null;
    this.goneAtSec = null; // коли попередній портал пролетів повз
    this.flame = null;
    this.burnUntil = 0;
    scene.physics.add.overlap(scene.player, this.portals, () => this.enter());
  }

  /** Щокадру (після BossDirector.step): портал, вихід з пекла, полум'я на слизаку. */
  step() {
    const scene = this.scene;
    const t = scene.elapsedSec;
    if (this.portal && !this.portal.active) {
      this.portal = null; // поїхав за нижній край (scrollObjects знищив) — новий за againSec
      this.goneAtSec = t;
    }
    if (portalDue(scene.seg, t, { alive: !!this.portal, goneAtSec: this.goneAtSec })) this.spawnPortal();
    if (hellEnded(scene.seg, t)) this.leave();
    this.stepFlame();
  }

  spawnPortal() {
    const scene = this.scene;
    const h = scene.textures.getFrame('portal').height * P.scale;
    this.portal = new Portal(scene, -h / 2);
    this.portals.add(this.portal);
    this.portal.fitBody();
    sfx('portalHum');
    scene.events.emit('hud:banner', { text: 'Портал! Стрибай!', ms: 2200 });
  }

  /** Слизак торкнувся порталу: білий спалах і пекло (зміну біому зробить BossDirector.step). */
  enter() {
    const scene = this.scene;
    if (!this.portal?.active || scene.dead || scene.paused) return;
    this.portal.destroy();
    this.portal = null;
    this.goneAtSec = null;
    scene.cameras.main.flash(P.flashMs, 255, 255, 255);
    sfx('portalEnter');
    scene.seg = hellSegment(scene.seg, scene.elapsedSec);
    scene.killedAtSec = scene.elapsedSec; // тиша calmSec, як після боса: перші секунди пекла без лави й ворогів
    // спалах сліпить — коротка невразливість, щоб не отримати удар наосліп
    scene.health = { ...scene.health, invulnerableUntil: Math.max(scene.health.invulnerableUntil, scene.nowMs + P.flashMs) };
  }

  /** PR 1: пекло скінчилось — печера наступного кола; тиша й плавне повернення ворогів, як після боса. */
  leave() {
    const scene = this.scene;
    scene.seg = afterHell(scene.seg, scene.elapsedSec);
    scene.loop = scene.seg.loop;
    scene.killedAtSec = scene.elapsedSec;
    scene.events.emit('hud:banner', { text: `Пекло позаду · Коло ${scene.loop + 1}`, ms: 2200 });
  }

  /** Підпал: полум'я на слизаку burnMs і червоний спалах екрана (знімає життя сам удар, тут лише вигляд). */
  burn() {
    const scene = this.scene;
    sfx('burn');
    this.burnUntil = scene.nowMs + BURN.burnMs;
    if (!this.flame) this.flame = scene.add.sprite(scene.player.x, scene.player.y, 'playerFlame').setDepth(45).play(animKey('playerFlame', 'burn'));
    const { width, height } = scene.scale;
    const red = scene.add.rectangle(width / 2, height / 2, width, height, BURN.color, BURN.screenAlpha).setDepth(60);
    scene.tweens.add({ targets: red, alpha: 0, duration: BURN.screenMs, onComplete: () => red.destroy() });
  }

  stepFlame() {
    if (!this.flame) return;
    const scene = this.scene;
    const left = this.burnUntil - scene.nowMs;
    if (left <= 0) {
      this.flame.destroy();
      this.flame = null;
      return;
    }
    this.flame.setPosition(scene.player.x, scene.player.y - 12).setAlpha(Math.min(1, left / 400));
  }
}
