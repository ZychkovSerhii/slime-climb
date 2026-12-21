import { BALANCE } from '../config/balance.js';
import { abilityCharge, abilityReady, cloneHop, formAbilities, useAbility } from '../systems/Forms.js';
import { inFormButton } from '../systems/Layout.js';
import { sfx } from '../systems/Audio.js';
import FriendlySpider from '../entities/FriendlySpider.js';
import RideTrain from '../entities/RideTrain.js';
import AllyDead from '../entities/AllyDead.js';
import { L } from '../i18n/index.js';

const LABELS = { swarm: ['РІЙ', 'SWARM'], train: ['ПОТЯГ', 'TRAIN'], clones: ['КЛОНИ', 'CLONES'], raise: ['МЕРЦІ', 'DEAD'] };
const GRACE_MS = 500; // після поїздки — ще трохи невразливості, щоб зорієнтуватись

/**
 * Кнопки трансформацій (фідбек-8, scene.forms): рій павучків («Ти став павуком»), паровоз («Я ШКОДЬКО»),
 * клони («Я КОЛЯ»). Кнопки малює й ловить HUD (подія 'skill:form' з id). Клонів читає Combat (стріляють як ти).
 * Від сцени бере: progression, player, health, nowMs, paused, dead, scale, enemies, enemyProjectiles, events,
 * visibleEnemies, emitHud, add, tweens.
 */
export default class FormSkills {
  constructor(scene) {
    this.scene = scene;
    this.cd = {};
    this.spiders = [];
    this.ride = null;
    this.clones = null; // { until, sprites }
    this.army = []; // фідбек-13: «Армія мерців» (кнопка raise)
  }

  bind(shutdownEvent) {
    const scene = this.scene;
    const onForm = (id) => this.use(id);
    scene.events.on('skill:form', onForm);
    scene.events.once(shutdownEvent, () => scene.events.off('skill:form', onForm));
  }

  /** Кнопки трансформацій і (фідбек-13) «МЕРЦІ» з трофея Мерця-Велетня — вона не трансформація, діє завжди. */
  abilities() {
    const p = this.scene.progression;
    const list = formAbilities(p);
    return p.relics.includes('necro') ? [...list, 'raise'] : list;
  }

  /** Стан кнопок для HUD: [{ id, label, charge, active }] або null. */
  hud() {
    const list = this.abilities();
    if (!list.length) return null;
    const now = this.scene.nowMs;
    return list.map((id) => ({ id, label: L(...LABELS[id]), charge: abilityCharge(this.cd, id, now), active: this.isActive(id) }));
  }

  isActive(id) {
    if (id === 'swarm') return this.spiders.length > 0;
    if (id === 'train') return Boolean(this.ride);
    if (id === 'raise') return this.army.length > 0;
    return Boolean(this.clones);
  }

  use(id) {
    const scene = this.scene;
    if (scene.paused || scene.dead || !this.abilities().includes(id)) return;
    if (!abilityReady(this.cd, id, scene.nowMs)) return;
    this.cd = useAbility(this.cd, id, scene.nowMs);
    scene.events.emit('skill:used', id); // статистика забігу: форма справді спрацювала (натиск — 'skill:form')
    if (id === 'swarm') this.startSwarm();
    if (id === 'train') this.startRide();
    if (id === 'clones') this.startClones();
    if (id === 'raise') this.startArmy();
    scene.emitHud();
  }

  startSwarm() {
    const s = this.scene;
    const p = s.player;
    for (const sp of this.spiders) sp.destroy();
    this.spiders = [];
    for (let i = 0; i < BALANCE.forms.swarm.count; i++) {
      const a = (i * Math.PI * 2) / BALANCE.forms.swarm.count;
      this.spiders.push(new FriendlySpider(s, p.x + Math.cos(a) * 30, p.y + Math.sin(a) * 30, i));
    }
    sfx('swarm');
    s.floatText(L('Рій!', 'Swarm!'), '#9cff57');
  }

  /** Фідбек-13: count малих мерців довкола слизака; попередні (якщо ще живі) розсипаються. */
  startArmy() {
    const s = this.scene;
    const p = s.player;
    const A = BALANCE.zombieLoot.army;
    for (const d of this.army) d.destroy();
    this.army = [];
    for (let i = 0; i < A.count; i++) {
      const a = (i * Math.PI * 2) / A.count;
      this.army.push(new AllyDead(s, p.x + Math.cos(a) * 50, p.y + Math.sin(a) * 40, i));
    }
    sfx('swarm');
    s.floatText(L('Мерці, вперед!', 'Rise, dead!'), '#a8ff9a');
  }

  startRide() {
    const s = this.scene;
    this.ride?.destroy();
    this.ride = new RideTrain(s, s.player.texture.key);
    s.tweens.killTweensOf(s.player); // блимання після удару інакше перекриває прозорість на час поїздки
    s.health = { ...s.health, invulnerableUntil: Math.max(s.health.invulnerableUntil, s.nowMs + BALANCE.forms.train.ms + GRACE_MS) };
    s.floatText(L('Чух-чух!', 'Choo-choo!'), '#ffd84a');
  }

  startClones() {
    const s = this.scene;
    const C = BALANCE.forms.clones;
    this.clearClones();
    const p = s.player;
    const sprites = [-C.dyPx, C.dyPx].map((dy) => {
      const c = s.add.sprite(p.x, p.y + dy, p.texture.key, p.frame.name).setDepth(p.depth - 0.5).setAlpha(C.alpha);
      c.dy = dy;
      return c;
    });
    this.clones = { until: s.nowMs + C.ms, startAt: s.nowMs, sprites };
    sfx('squelch');
    s.floatText(L('Я КОЛЯ: клони!', 'I AM KOLYA: clones!'), '#ffb0c8');
  }

  clearClones() {
    for (const c of this.clones?.sprites ?? []) c.destroy();
    this.clones = null;
  }

  /** Хто ще стріляє разом зі слизаком (Combat.autoFire). */
  shooters() {
    return this.clones ? this.clones.sprites : [];
  }

  riding() {
    return Boolean(this.ride);
  }

  /** Щокадру (після applyStatus: прозорість слизака під час поїздки задаємо тут). */
  step(dt) {
    const s = this.scene;
    if (this.spiders.length) {
      const targets = s.visibleEnemies();
      this.spiders = this.spiders.filter((sp) => sp.step(dt, targets));
    }
    if (this.army.length) {
      const targets = s.visibleEnemies();
      this.army = this.army.filter((d) => d.step(dt, targets));
    }
    if (this.ride) {
      const going = this.ride.step(dt, s.enemies.getChildren());
      s.player.setAlpha(going ? 0 : 1);
      if (!going) this.ride = null;
    }
    if (this.clones) {
      if (s.nowMs >= this.clones.until) this.clearClones();
      else {
        // патч 2026-12-21: клони стрибають між стінами самі (cloneHop), по висоті тримаються біля слизака
        const p = s.player;
        const C = BALANCE.forms.clones;
        const left = p.wallX('left');
        const right = p.wallX('right');
        this.clones.sprites.forEach((c, i) => {
          const h = cloneHop(s.nowMs - this.clones.startAt, i, C);
          c.setTexture(p.texture.key, p.frame.name).setScale(p.scaleX, p.scaleY).setFlip(h.side === 'right', p.flipY);
          c.setPosition(left + (right - left) * h.frac, p.y + c.dy - h.lift * C.arcPx);
          c.setAlpha(C.alpha);
        });
      }
    }
  }

  /** Тап по кнопці трансформації — не стрибок; у паровозі слизак не стрибає взагалі. */
  blocksTap(x, y) {
    if (this.ride) return true;
    const { width, height } = this.scene.scale;
    return this.abilities().some((_, i) => inFormButton(i, x, y, width, height));
  }
}
