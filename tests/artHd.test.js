// Апскейл графіки ×2, етап 0 (docs/art-upscale/PLAN.md): HD-версії спрайтів і фонів, перемикач старе/нове.
import { afterEach, describe, expect, test } from 'vitest';
import { validateSprite, gridOrigin, outline } from '../src/art/grid.js';
import { SPRITES } from '../src/art/sprites/index.js';
import { HD_SPRITES } from '../src/art/sprites_hd/index.js';
import { BACKGROUNDS } from '../src/art/backgrounds/index.js';
import { HD_BACKGROUNDS } from '../src/art/backgrounds_hd/index.js';
import {
  activeBackgrounds, activeSprite, activeSprites, bgCompatErrors, hdAvailable, isArtHd, mergeArt, setArtHd, spriteCompatErrors, wantHd,
} from '../src/art/artMode.js';
import { defaultSettings, loadSettings } from '../src/systems/Settings.js';

const old = { key: 'blob', w: 8, h: 8, cell: 4, palette: { a: 1 }, frames: { one: ['aa', 'aa'], two: ['a.', '.a'] }, anims: { idle: { frames: ['one', 'two'], fps: 2 } } };
const hd = { ...old, cell: 2, frames: { one: ['aaaa', 'aaaa', 'aaaa', 'aaaa'], two: ['a...', '.a..', '..a.', '...a'] } };

afterEach(() => setArtHd(false));

describe('HD-спрайти з реєстру sprites_hd', () => {
  const byKey = new Map(SPRITES.map((s) => [s.key, s]));

  test('ключі унікальні', () => {
    const keys = HD_SPRITES.map((s) => s.key);
    expect(new Set(keys).size).toBe(keys.length);
  });

  test.each(HD_SPRITES.map((s) => [s.key, s]))('%s: валідний і сумісний зі старим (key, w, h, кадри, анімації)', (key, sprite) => {
    expect(validateSprite(sprite)).toEqual([]);
    expect(byKey.has(key), `немає старого спрайта ${key}`).toBe(true);
    expect(spriteCompatErrors(byKey.get(key), sprite)).toEqual([]);
  });

  test.each(HD_BACKGROUNDS.map((b) => [b.key, b]))('фон %s: є старий з тим самим розміром плитки й паралаксом', (key, bg) => {
    const base = BACKGROUNDS.find((b) => b.key === key);
    expect(base, `немає старого фону ${key}`).toBeDefined();
    expect(bgCompatErrors(base, bg)).toEqual([]);
  });
});

describe('spriteCompatErrors', () => {
  test('сумісний — порожньо', () => {
    expect(spriteCompatErrors(old, hd)).toEqual([]);
  });
  test('ловить інший розмір полотна, порядок/назви кадрів і анімації', () => {
    const bad = { ...hd, w: 10, frames: { two: hd.frames.two, one: hd.frames.one }, anims: { run: { frames: ['one'], fps: 2 } } };
    const errs = spriteCompatErrors(old, bad).join('\n');
    expect(errs).toMatch(/w×h/);
    expect(errs).toMatch(/кадри/);
    expect(errs).toMatch(/анімації/);
  });
  test('інший key — помилка', () => {
    expect(spriteCompatErrors(old, { ...hd, key: 'x' }).join()).toMatch(/key/);
  });
});

describe('bgCompatErrors', () => {
  const bg = { key: 'bg', tileW: 600, tileH: 512, parallax: 0.3, draw() {} };
  test('інша плитка чи паралакс — помилка', () => {
    expect(bgCompatErrors(bg, { ...bg })).toEqual([]);
    expect(bgCompatErrors(bg, { ...bg, tileW: 300, parallax: 0.5 }).join('\n')).toMatch(/плитк[\s\S]*паралакс/);
  });
});

describe('mergeArt', () => {
  test('HD замінює старий спрайт за key, порядок той самий, решта — старі', () => {
    const other = { key: 'z', w: 4, h: 4, cell: 4, palette: {}, frames: { f: ['.'] } };
    expect(mergeArt([old, other], [hd], spriteCompatErrors)).toEqual([hd, other]);
  });
  test('несумісний HD не підміняє (як PNG не того розміру) — лишається старий', () => {
    const warn = [];
    expect(mergeArt([old], [{ ...hd, h: 16 }], spriteCompatErrors, (m) => warn.push(m))).toEqual([old]);
    expect(warn.join()).toMatch(/blob/);
  });
});

describe('перемикач', () => {
  test('за замовчуванням — стара графіка', () => {
    expect(isArtHd()).toBe(false);
    expect(activeSprites()).toBe(SPRITES);
    expect(activeBackgrounds()).toBe(BACKGROUNDS);
    expect(defaultSettings().artHd).toBe(false);
  });
  test('HD-режим: кожен спрайт з HD-реєстру підмінено, кількість і порядок ключів ті самі', () => {
    setArtHd(true);
    expect(isArtHd()).toBe(true);
    expect(activeSprites().map((s) => s.key)).toEqual(SPRITES.map((s) => s.key));
    for (const s of HD_SPRITES) expect(activeSprite(s.key)).toBe(s);
    expect(activeBackgrounds().map((b) => b.key)).toEqual(BACKGROUNDS.map((b) => b.key));
  });
  test('hdAvailable — чи є що перемикати', () => {
    expect(hdAvailable()).toBe(HD_SPRITES.length + HD_BACKGROUNDS.length > 0);
  });
  test('wantHd: ?hd=1 / ?hd=0 перемагає налаштування', () => {
    expect(wantHd({ artHd: false }, '?hd=1')).toBe(true);
    expect(wantHd({ artHd: true }, '?x=2&hd=0')).toBe(false);
    expect(wantHd({ artHd: true }, '')).toBe(true);
    expect(wantHd({ artHd: false }, '?seed=4')).toBe(false);
  });
  test('налаштування зберігає artHd, зламане значення → false', () => {
    const st = (v) => ({ getItem: () => JSON.stringify(v) });
    expect(loadSettings(st({ snow: true, artHd: true })).artHd).toBe(true);
    expect(loadSettings(st({ artHd: 'так' })).artHd).toBe(false);
  });
});

describe('сітка cell 2 працює так само, як cell 4', () => {
  test('24×24 при cell 2 займає все полотно 48×48', () => {
    const rows = Array(24).fill('a'.repeat(24));
    const s = { key: 't', w: 48, h: 48, cell: 2, palette: { a: 1 }, frames: { f: rows } };
    expect(validateSprite(s)).toEqual([]);
    expect(gridOrigin(s, rows)).toEqual({ x: 0, y: 0 });
  });
  test('сітка 25×24 при cell 2 не влазить у 48×48', () => {
    const rows = Array(24).fill('a'.repeat(25));
    expect(validateSprite({ key: 't', w: 48, h: 48, cell: 2, palette: { a: 1 }, frames: { f: rows } }).join()).toMatch(/не влазить/);
  });
  test('60×50 при cell 2 = павук 120×100; менша сітка — по центру', () => {
    expect(gridOrigin({ w: 120, h: 100, cell: 2 }, Array(50).fill('.'.repeat(60)))).toEqual({ x: 0, y: 0 });
    expect(gridOrigin({ w: 120, h: 100, cell: 2 }, Array(49).fill('.'.repeat(59)))).toEqual({ x: 1, y: 1 });
  });
  test('outline не залежить від cell', () => {
    expect(outline(['....', '.aa.', '....'])).toEqual(['.kk.', 'kaak', '.kk.']);
  });
});
