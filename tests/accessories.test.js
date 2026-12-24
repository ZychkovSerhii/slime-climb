// Патч 2026-12-21, етап Г: аксесуари (окуляри) — купівля, вдягання, збереження і зсув під очі скіна.
import { describe, expect, test } from 'vitest';
import { BALANCE } from '../src/config/balance.js';
import { accessorySprite, buyAccessory, emptyMeta, normalizeMeta, toggleAccessory } from '../src/systems/Meta.js';
import { ACCESSORY_EYES, accessoryOffset } from '../src/systems/Accessories.js';
import { SPRITES } from '../src/art/sprites/index.js';

const rich = () => ({ ...emptyMeta(), steps: 2000 });

describe('аксесуари в мета-прогресі', () => {
  test('ціни з фідбеку: Модні 500, Ботан 300, Потужні 500, Вогняні 500', () => {
    const price = Object.fromEntries(BALANCE.meta.accessories.map((a) => [a.id, a.price]));
    expect(price).toEqual({ fashion: 500, nerd: 300, power: 500, fire: 500 });
  });
  test('новий гравець — без окулярів', () => {
    expect(emptyMeta().acc).toBe(null);
    expect(accessorySprite(emptyMeta())).toBe(null);
  });
  test('купівля знімає Кроки і вдягає; вдруге — owned; бідному — poor', () => {
    const r = buyAccessory(rich(), 'nerd');
    expect(r.ok).toBe(true);
    expect(r.meta.steps).toBe(1700);
    expect(r.meta.acc).toBe('nerd');
    expect(accessorySprite(r.meta)).toBe('accNerd');
    expect(buyAccessory(r.meta, 'nerd').reason).toBe('owned');
    expect(buyAccessory({ ...emptyMeta(), steps: 299 }, 'nerd').reason).toBe('poor');
    expect(buyAccessory(rich(), 'monocle').reason).toBe('unknown');
  });
  test('повторний тап знімає окуляри, некуплені не вдягаються', () => {
    const m = buyAccessory(rich(), 'fire').meta;
    expect(toggleAccessory(m, 'fire').acc).toBe(null);
    expect(toggleAccessory(toggleAccessory(m, 'fire'), 'fire').acc).toBe('fire');
    expect(toggleAccessory(m, 'power')).toBe(m);
  });
  test('збереження: сміття й чужі id відкидаються, старий стан без поля — без окулярів', () => {
    expect(normalizeMeta({ ownedAcc: ['nerd', 'x', 'nerd'], acc: 'nerd' })).toMatchObject({ ownedAcc: ['nerd'], acc: 'nerd' });
    expect(normalizeMeta({ ownedAcc: ['nerd'], acc: 'power' }).acc).toBe(null);
    expect(normalizeMeta({ owned: ['slime'] })).toMatchObject({ ownedAcc: [], acc: null });
  });
  test('спрайт кожного аксесуара є', () => {
    const keys = new Set(SPRITES.map((s) => s.key));
    expect(BALANCE.meta.accessories.filter((a) => !keys.has(a.sprite))).toEqual([]);
  });
});

describe('окуляри сідають на очі', () => {
  test('є зсув для кожного скіна і кожної трансформації', () => {
    const forms = ['slimeSpider', 'slimeShkodko', 'slimeKolya', 'slimeKazan'];
    const keys = [...BALANCE.meta.skins.map((s) => s.sprite), ...forms];
    expect(keys.filter((k) => !ACCESSORY_EYES[k])).toEqual([]);
  });
  test('дзеркало: на правій стіні (flipX) зсув по x міняє знак, по y — ні', () => {
    const a = accessoryOffset('slime', 'idle1', false);
    const b = accessoryOffset('slime', 'idle1', true);
    expect(b.dx).toBe(-a.dx);
    expect(b.dy).toBe(a.dy);
  });
  test('у стрибку свій зсув; невідомий скін — як у слизака', () => {
    expect(accessoryOffset('slime', 'jump', false)).toEqual(ACCESSORY_EYES.slime.jump);
    expect(accessoryOffset('nope', 'idle2', false)).toEqual(accessoryOffset('slime', 'idle2', false));
  });
});

test('номер кадру Phaser = назва: 0 idle1, 1 idle2, 2 jump', () => {
  expect(accessoryOffset('slime', 2, false)).toEqual(accessoryOffset('slime', 'jump', false));
  expect(accessoryOffset('slime', 1, true)).toEqual(accessoryOffset('slime', 'idle2', true));
});
