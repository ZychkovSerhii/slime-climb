// Трофеї-5: чиста логіка нових карток Казана (steam, ember, borscht).
import { describe, expect, test } from 'vitest';
import { BALANCE } from '../src/config/balance.js';
import { borschtHeal, emberShouldSplash, emberVictims, steamVictims } from '../src/systems/KazanLoot.js';

const t = (x, y, extra = {}) => ({ x, y, active: true, hp: 5, ...extra });

describe('Пара з казана', () => {
  test('б\'є лише тих, хто в радіусі, і живих', () => {
    const R = BALANCE.kazanLoot.steam.radiusPx;
    const near = t(R - 1, 0);
    const edge = t(0, R);
    const far = t(R + 1, 0);
    const dead = t(10, 0, { hp: 0 });
    const gone = t(10, 0, { active: false });
    expect(steamVictims({ x: 0, y: 0 }, [near, edge, far, dead, gone])).toEqual([near, edge]);
  });
  test('бос теж жертва', () => {
    const boss = t(20, 20, { isBoss: true });
    expect(steamVictims({ x: 0, y: 0 }, [boss])).toEqual([boss]);
  });
});

describe('Жаринки', () => {
  test('звичайний ворог від будь-чого, крім жаринок, бризкає', () => {
    expect(emberShouldSplash({ isBoss: false, src: 'axe' })).toBe(true);
    expect(emberShouldSplash({ isBoss: false, src: undefined })).toBe(true);
  });
  test('бос не бризкає', () => {
    expect(emberShouldSplash({ isBoss: true, src: 'axe' })).toBe(false);
  });
  test('смерть від жаринок бризок не дає (без ланцюга)', () => {
    expect(emberShouldSplash({ isBoss: false, src: 'ember' })).toBe(false);
  });
  test('поки бризки йдуть, вкладена смерть (навіть без src) не бризкає', () => {
    expect(emberShouldSplash({ isBoss: false, src: undefined }, true)).toBe(false);
    expect(emberShouldSplash({ isBoss: false, src: 'axe' }, false)).toBe(true);
  });
  test('загиблий obj не жертва власних бризок', () => {
    const rider = t(100, 100);
    const a = t(110, 100);
    expect(emberVictims({ x: 100, y: 100 }, [rider, a], undefined, rider)).toEqual([a]);
  });
  test('жертви: живі в радіусі, без самого загиблого', () => {
    const R = BALANCE.kazanLoot.ember.radiusPx;
    const dying = t(100, 100, { hp: 0 });
    const a = t(100 + R - 1, 100);
    const far = t(100 + R + 1, 100);
    const boss = t(100, 100 + 10, { isBoss: true });
    expect(emberVictims({ x: 100, y: 100 }, [dying, a, far, boss])).toEqual([a, boss]);
  });
});

describe('Борщ з казана', () => {
  test('лікує на heal, не понад максимум', () => {
    expect(borschtHeal(2, 5)).toEqual({ lives: 2 + BALANCE.kazanLoot.borscht.heal, healed: BALANCE.kazanLoot.borscht.heal });
    expect(borschtHeal(5, 5)).toEqual({ lives: 5, healed: 0 });
  });
  test('після боса — усі втрачені життя (патч 2026-12-26b)', () => {
    expect(borschtHeal(1, 7, 7)).toEqual({ lives: 7, healed: 6 });
    expect(borschtHeal(7, 7, 7)).toEqual({ lives: 7, healed: 0 });
  });
  test('на межі — лікує лише різницю', () => {
    expect(borschtHeal(4, 5, 3)).toEqual({ lives: 5, healed: 1 });
  });
});
