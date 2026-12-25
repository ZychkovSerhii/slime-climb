import { activateInvis, invisCharge, invisStats, isInvisible } from '../systems/Skills.js';
import { inInvisButton } from '../systems/Layout.js';
import { sfx } from '../systems/Audio.js';

/**
 * Кнопки скілів на екрані (scene.buttons): невидимість (кнопки трансформацій — game/FormSkills.js).
 * Кнопку малює й ловить HUD (подія 'skill:invis' у сцені Game); тут — стан для HUD,
 * дія кнопки і blocksTap (тап по кнопці — не стрибок). Поле scene.invis лишилось у сцені: його читають
 * удари по гравцю, прозорість слизака й щит.
 * Від сцени бере: progression, invis, nowMs, paused, dead, scale, events, emitHud.
 */
export default class SkillButtons {
  constructor(scene) {
    this.scene = scene;
  }

  /** Підписатись на кнопки HUD; відписка — коли сцена зупиняється. */
  bind(shutdownEvent) {
    const scene = this.scene;
    const onInvis = () => this.useInvisibility();
    scene.events.on('skill:invis', onInvis);
    scene.events.once(shutdownEvent, () => scene.events.off('skill:invis', onInvis));
  }

  invisStats() {
    return invisStats(this.scene.progression.picks.invisibility ?? 0);
  }

  /** Стан кнопки невидимості для HUD або null, якщо скіла немає. */
  invisHud() {
    const st = this.invisStats();
    if (!st) return null;
    const { invis, nowMs } = this.scene;
    return { active: isInvisible(invis, nowMs), charge: invisCharge(invis, st, nowMs) };
  }

  /** Кнопка невидимості. */
  useInvisibility() {
    const scene = this.scene;
    if (scene.paused || scene.dead) return;
    const before = scene.invis;
    scene.invis = activateInvis(scene.invis, this.invisStats(), scene.nowMs);
    if (scene.invis !== before) {
      sfx('weaponReady');
      scene.events.emit('skill:used', 'invis'); // статистика забігу: невидимість справді ввімкнулась
    }
    scene.emitHud();
  }

  /** Тап по кнопці — не стрибок. */
  blocksTap(x, y) {
    const { width, height } = this.scene.scale;
    return Boolean(this.invisStats()) && inInvisButton(x, y, width, height);
  }
}
