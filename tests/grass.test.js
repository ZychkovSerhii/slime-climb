import { describe, expect, test } from 'vitest';
import { BALANCE } from '../src/config/balance.js';
import { archerMayFire, dayNight, fleshDrops, fleshEffect, norytsiaBites, norytsiaSpot, puffBlastDamage, puffShouldFuse, riderSpiderDead, spiderShouldLunge } from '../src/systems/Grass.js';
import { BIOME_TYPES, createSpawnState } from '../src/systems/Spawner.js';
import { applyDamage, giveTempHeart, tempHeartLeft, tempHeartOn } from '../src/systems/Health.js';

const E = BALANCE.enemies;
const N = BALANCE.grass.night;

describe('біом 5: моби трави', () => {
  test('Волохань стрибає трохи нижче половини екрана', () => {
    expect(spiderShouldLunge(1280 * 0.5, 1280)).toBe(false);
    expect(spiderShouldLunge(1280 * E.hairySpider.lungeYFrac, 1280)).toBe(true);
    expect(E.hairySpider.lungeYFrac).toBeGreaterThan(0.5);
    expect(E.hairySpider.lungeYFrac).toBeLessThan(BALANCE.playerYRatio); // стрибок — згори на гравця
  });

  test('ТЗ: HP і швидкості мобів', () => {
    expect(E.hairySpider).toMatchObject({ hp: 30, speed: 359 });
    expect(E.archer).toMatchObject({ hp: 25, speed: 240, fireMs: 3000 }); // фідбек-14
    expect(E.rider).toMatchObject({ hp: 60, spiderHp: 30 });
    expect(E.puffball).toMatchObject({ hp: 60, speed: 550, contactDamage: 3 }); // фідбек-14; фідбек-17: hp 40 → 60
    expect(BALANCE.grass.from.rider).toBe(30);
  });

  test('лучник стріляє лише згори — від стріли рятує стрибок', () => {
    expect(archerMayFire(900 - E.archer.minAbovePx, 900)).toBe(true);
    expect(archerMayFire(900 - E.archer.minAbovePx + 1, 900)).toBe(false);
  });

  test('вершник: після 30 шкоди (з 60) павук гине, лучник лишається', () => {
    const maxHp = Math.round(60 * 1.75); // з множником біому HP масштабується разом
    expect(riderSpiderDead(maxHp, maxHp)).toBe(false);
    expect(riderSpiderDead(maxHp / 2 + 1, maxHp)).toBe(false);
    expect(riderSpiderDead(maxHp / 2, maxHp)).toBe(true);
  });

  test('Пшикач: ґніт за fusePx; впритул −3, у радіусі −1, далі 0', () => {
    expect(puffShouldFuse(E.puffball.fusePx)).toBe(true);
    expect(puffShouldFuse(E.puffball.fusePx + 1)).toBe(false);
    expect(puffBlastDamage(10)).toBe(3);
    expect(puffBlastDamage(E.puffball.contactPx + 1)).toBe(1);
    expect(puffBlastDamage(E.puffball.radiusPx + 1)).toBe(0);
    // з іншої стіни (коридор 600 px) вибух не дістає — рятує стрибок
    expect(puffBlastDamage(720 - 2 * BALANCE.wallWidth - BALANCE.playerSize)).toBe(0);
    // за час ґнота він підповзає з fusePx у радіус: стояти на місці — отримати
    expect(E.puffball.fusePx - (E.puffball.creepSpeed * E.puffball.fuseMs) / 1000).toBeLessThan(E.puffball.radiusPx);
    // а стрибок (380 мс) коротший за ґніт
    expect(BALANCE.jumpDurationMs).toBeLessThan(E.puffball.fuseMs);
  });
});

describe('біом 5: день → ніч', () => {
  test('сонце йде зліва направо, потім ніч без світанку', () => {
    expect(dayNight(0)).toEqual({ sunT: 0, dark: 0, moon: false });
    expect(dayNight(N.dayMs / 2).sunT).toBeCloseTo(0.5);
    expect(dayNight(N.dayMs).moon).toBe(true);
    expect(dayNight(N.dayMs + N.fadeMs / 2).dark).toBeCloseTo(N.alpha / 2);
    expect(dayNight(N.dayMs * 10)).toEqual({ sunT: null, dark: N.alpha, moon: true });
  });

  test('ніч не «нічого не видно»: темний шар не густіший за 0,5', () => {
    expect(N.alpha).toBeLessThanOrEqual(0.5);
  });
});

describe('біом 5: гнила плоть і тимчасове серце', () => {
  test('падає з шансом 40%', () => {
    expect(fleshDrops(() => 0.39)).toBe(true);
    expect(fleshDrops(() => 0.4)).toBe(false);
  });

  test('90% — тимчасове серце, 10% — життя; з повними життями не підбирається', () => {
    expect(fleshEffect(() => 0.5, false)).toBe('temp');
    expect(fleshEffect(() => 0.95, false)).toBe('life');
    expect(fleshEffect(() => 0.5, true)).toBe(null);
  });

  test('тимчасове серце знімається першим, а нове лише оновлює таймер', () => {
    const ms = BALANCE.zombie.flesh.tempMs;
    let h = giveTempHeart({ lives: 2, invulnerableUntil: 0 }, 1000, ms);
    expect(tempHeartOn(h, 1000 + ms - 1)).toBe(true);
    expect(tempHeartLeft(h, 1000 + ms / 2, ms)).toBeCloseTo(0.5);
    h = giveTempHeart(h, 5000, ms);
    expect(h.tempUntil).toBe(5000 + ms);
    const r = applyDamage(h, 6000);
    expect(r.health.lives).toBe(2);
    expect(tempHeartOn(r.health, 6001)).toBe(false);
    expect(applyDamage(r.health, 6000 + BALANCE.invulnerableMs).health.lives).toBe(1);
  });

  test('тимчасове серце згасає через 15 с і більше не рятує', () => {
    const h = giveTempHeart({ lives: 2, invulnerableUntil: 0 }, 0, 15000);
    expect(applyDamage(h, 15000).health.lives).toBe(1);
  });

  test('вибух Пшикача знімає 3: з тимчасовим серцем — 2 життя й серце', () => {
    expect(applyDamage({ lives: 3, invulnerableUntil: 0 }, 0, 3)).toMatchObject({ died: true });
    const h = giveTempHeart({ lives: 3, invulnerableUntil: 0 }, 0, 15000);
    expect(applyDamage(h, 100, 3).health.lives).toBe(1);
  });
});

describe('контент-18: Нориця', () => {
  test('числа з брифу', () => {
    expect(E.norytsia).toMatchObject({ hp: 22, xp: 4, points: 40, warnMs: 600, upMs: 1200, aboveMinPx: 120, aboveMaxPx: 640, maxAlive: 1 });
    expect(BALANCE.grass.spawnBaseMs.norytsia).toBe(13000);
    expect(BALANCE.grass.from.norytsia).toBe(20);
    expect(BALANCE.traits.norytsia.emerges).toBe(2);
    expect(BALANCE.meta.stepsPerKill.norytsia).toBe(1);
    expect(BALANCE.meta.achievements.find((a) => a.id === 'norytsia50')).toMatchObject({ stat: 'norytsia', count: 50, reward: 50, title: '50 нориць' });
  });

  test('розклад трави містить нориць', () => {
    expect(BIOME_TYPES.grass).toContain('norytsia');
    expect(createSpawnState('grass', 0).nextAt.norytsia).toBe(20);
  });

  test('норить на стіні гравця й вище за нього в [aboveMinPx, aboveMaxPx]', () => {
    for (const r of [0, 0.25, 0.5, 0.999]) {
      for (const side of ['left', 'right']) {
        for (const scroll of [BALANCE.scrollBase, 300, BALANCE.maxScrollSpeed]) {
          const spot = norytsiaSpot(900, side, () => r, scroll);
          expect(spot.side).toBe(side);
          expect(900 - spot.y).toBeGreaterThanOrEqual(E.norytsia.aboveMinPx - 1e-9);
          expect(900 - spot.y).toBeLessThanOrEqual(E.norytsia.aboveMaxPx + 1e-9);
        }
      }
    }
  });

  test('нора їде зі світом і в стадії up проходить повз гравця на відстані biteReachPx (старт і макс. прокрутка)', () => {
    for (const scroll of [BALANCE.scrollBase, 200, 300, 400, BALANCE.maxScrollSpeed]) {
      for (const playerY of [560, 700, 900]) {
        for (const r of [0, 0.25, 0.5, 0.75, 1]) {
          const spot = norytsiaSpot(playerY, 'left', () => r, scroll);
          let closest = Infinity;
          for (let t = E.norytsia.warnMs; t <= E.norytsia.warnMs + E.norytsia.upMs; t += 10) {
            const dy = spot.y + (scroll * t) / 1000 - playerY; // нора їде вниз, гравець стоїть на playerY
            closest = Math.min(closest, Math.abs(dy));
          }
          expect(closest).toBeLessThanOrEqual(E.norytsia.biteReachPx);
        }
      }
    }
  });

  test('кусає лише на стадії up, на тій самій стіні й поруч по висоті', () => {
    expect(norytsiaBites('warn', true, 0)).toBe(false);
    expect(norytsiaBites('up', true, 0)).toBe(true);
    expect(norytsiaBites('up', false, 0)).toBe(false);
    expect(norytsiaBites('hide', true, 0)).toBe(false);
    expect(norytsiaBites('up', true, 500)).toBe(false);
  });
});
