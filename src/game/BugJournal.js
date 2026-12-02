// Журнал останніх 30 с забігу і знімок стану для звіту про баг (фідбек-14, етап 0б).
// Сам підписується на події сцени гри (як RunRecorder), але працює завжди: журнал живе лише в пам'яті
// й нікуди не йде, доки гравець сам не натисне «Баг?». Жоден обробник не кидає: збій журналу не ламає гру.
// Від сцени бере: elapsedSec, health, maxLives, progression, biome, stage, loop, seg, bossActive, enemies, dead, paused, pause.
import * as Phaser from 'phaser';
import { createLog, logEvent, recentEvents } from '../systems/EventLog.js';
import { activeForms, hasHalfblood } from '../systems/Forms.js';
import { presetName, tuning } from '../systems/Tuning.js';
import { SHOT_WIDTH } from '../systems/BugReportRules.js';
import { hitSource } from './hitSource.js';

const SHOT_QUALITY = 0.6;

export default class BugJournal {
  constructor(scene) {
    this.scene = scene;
    this.log = createLog();
    this.last = { lives: null, level: null, biome: null, boss: null, paused: null };
    const safe = (f) => (...a) => {
      try {
        f(...a);
      } catch { /* журнал не важливіший за гру */ }
    };
    const add = (kind, fields) => {
      this.log = logEvent(this.log, scene.elapsedSec ?? 0, kind, fields);
    };
    this.add = add;
    const on = {
      // удар записуємо з джерелом; скільки життів реально знято — побачить step() як 'lives'
      'player:hurt': safe((n, src) => add('hit', { src: src ?? hitSource(scene), n: n ?? 1 })),
      'enemy:killed': safe((e) => add('kill', { type: e?.type ?? '?' })),
      'levelup:picked': safe((id) => add('card', { id })),
      'weapon:switch': safe(() => add('swap')),
      'skill:form': safe((id) => add('form', { id })),
      'skill:invis': safe(() => add('invis')),
      postupdate: safe(() => this.step()),
    };
    for (const [e, f] of Object.entries(on)) scene.events.on(e, f);
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      for (const [e, f] of Object.entries(on)) scene.events.off(e, f);
    });
  }

  /** Зміни, на які подій немає (лікування з різних місць, рівень, біом, поява боса, пауза): ловимо порівнянням. */
  step() {
    const sc = this.scene;
    const now = {
      lives: sc.health?.lives ?? null,
      level: sc.progression?.level ?? null,
      biome: sc.biome ?? null,
      boss: sc.bossActive ? sc.seg?.boss ?? null : null,
      paused: Boolean(sc.pause?.overlayOpen),
    };
    const was = this.last;
    if (was.lives !== null && now.lives !== was.lives) this.add('lives', { v: now.lives, max: sc.maxLives });
    if (was.level !== null && now.level !== was.level) this.add('level', { v: now.level });
    if (was.biome !== null && now.biome !== was.biome) this.add('biome', { id: now.biome });
    if (now.boss && now.boss !== was.boss) this.add('boss', { id: now.boss, hp: this.bossHp() });
    if (was.paused !== null && now.paused !== was.paused) this.add(now.paused ? 'pause' : 'resume');
    if (sc.dead && !this.deadLogged) {
      this.deadLogged = true;
      this.add('dead');
    }
    this.last = now;
  }

  bossHp() {
    const boss = this.scene.enemies?.getChildren?.().find((e) => e.isBoss && e.active);
    return boss ? Math.round(boss.hp) : null;
  }

  /** Стан забігу зараз + журнал останніх 30 с — для systems/BugReportRules.sanitizeReport. */
  snapshot() {
    const sc = this.scene;
    const p = sc.progression ?? {};
    const boss = this.scene.enemies?.getChildren?.().find((e) => e.isBoss && e.active);
    let forms = [];
    try {
      forms = activeForms(p.relics ?? [], hasHalfblood(p));
    } catch { /* без форм */ }
    let variant = null;
    try {
      variant = presetName(tuning());
    } catch { /* без набору */ }
    return {
      state: {
        t: sc.elapsedSec, biome: sc.biome, stage: sc.stage, loop: sc.loop, variant,
        boss: boss ? { type: boss.type, hp: Math.round(boss.hp) } : null,
        lives: sc.health?.lives, maxLives: sc.maxLives, level: p.level,
        slots: [...(p.arsenal?.slots ?? [])], picks: { ...(p.picks ?? {}) }, forms,
        paused: Boolean(sc.paused), dead: Boolean(sc.dead), params: globalThis.location?.search ?? '',
      },
      log: recentEvents(this.log, sc.elapsedSec ?? 0),
    };
  }

  /**
   * Скриншот гри без оверлею паузи: ховаємо його на один кадр, знімаємо, повертаємо.
   * Проміс → JPEG data URL шириною до SHOT_WIDTH або null (WebGL не дав пікселів, таймаут).
   */
  screenshot(hide = []) {
    const game = this.scene.game;
    return new Promise((resolve) => {
      const shown = hide.filter((o) => o?.visible);
      for (const o of shown) o.setVisible(false);
      let done = false;
      const finish = (url) => {
        if (done) return;
        done = true;
        for (const o of shown) o.setVisible(true);
        resolve(url);
      };
      setTimeout(() => finish(null), 1500);
      try {
        game.renderer.snapshot((img) => {
          try {
            finish(shrink(img));
          } catch {
            finish(null);
          }
        });
      } catch {
        finish(null);
      }
    });
  }
}

/** Зменшує знімок до SHOT_WIDTH і стискає в JPEG (знімок Phaser — Image, у якого може ще не бути розмірів). */
function shrink(img) {
  const w0 = img?.naturalWidth || img?.width;
  const h0 = img?.naturalHeight || img?.height;
  if (!w0 || !h0) return null;
  const k = Math.min(1, SHOT_WIDTH / w0);
  const c = document.createElement('canvas');
  c.width = Math.round(w0 * k);
  c.height = Math.round(h0 * k);
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', SHOT_QUALITY);
}
