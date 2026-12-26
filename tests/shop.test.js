// Патч 2026-12-21, етап Г: магазин — вкладки скінів і аксесуарів, примірка й одна кнопка дії.
import { describe, expect, test } from 'vitest';
import { emptyMeta } from '../src/systems/Meta.js';
import { ACC_GROUPS, applyShop, itemState, shopAction, shopItems } from '../src/systems/Shop.js';

const rich = () => ({ ...emptyMeta(), steps: 1000 });

describe('магазин', () => {
  test('вкладки: скіни й аксесуари (окуляри, ніс, шарфи, капелюхи)', () => {
    expect(shopItems('skins').length).toBeGreaterThan(10);
    expect(shopItems('acc').map((a) => a.id)).toEqual(['nerd', 'fashion', 'power', 'fire', 'clown', 'scarfSlime', 'scarfSnow', 'scarfBolt', 'fedora', 'topHat', 'cap', 'phonesBlack', 'phonesWhite', 'phonesPink', 'elfEars']);
  });
  test('патч 2026-12-26: підкатегорії ділять аксесуари без втрат і повторів', () => {
    const split = ACC_GROUPS.filter((g) => g.id !== 'all').flatMap((g) => shopItems('acc', g.id).map((a) => a.id));
    expect([...split].sort()).toEqual(shopItems('acc').map((a) => a.id).sort());
    expect(shopItems('acc', 'ears').map((a) => a.id)).toEqual(['phonesBlack', 'phonesWhite', 'phonesPink', 'elfEars']);
    expect(shopItems('skins', 'ears')).toBe(shopItems('skins'));
  });
  test('нові скіни Санта 500, Ельф 300, Олень 500 є у вкладці скінів', () => {
    const price = Object.fromEntries(shopItems('skins').map((s) => [s.id, s.price]));
    expect(price).toMatchObject({ santa: 500, elf: 300, deer: 500 });
  });
  test('дії: купити / не вистачає / вдягнути / вже вдягнено', () => {
    expect(shopAction(rich(), 'skins', 'elf')).toBe('buy');
    expect(shopAction(emptyMeta(), 'skins', 'elf')).toBe('poor');
    expect(shopAction(emptyMeta(), 'skins', 'slime')).toBe('worn');
    const bought = applyShop(rich(), 'skins', 'elf').meta;
    expect(itemState(bought, 'skins', 'elf')).toBe('worn');
    expect(bought.steps).toBe(700);
    expect(shopAction(bought, 'skins', 'slime')).toBe('wear');
    expect(applyShop(bought, 'skins', 'slime').meta.skin).toBe('slime');
  });
  test('окуляри: купити, потім та сама кнопка знімає й знову вдягає', () => {
    const m1 = applyShop(rich(), 'acc', 'power').meta;
    expect(m1.acc).toEqual({ eyes: 'power' });
    expect(shopAction(m1, 'acc', 'power')).toBe('off');
    const m2 = applyShop(m1, 'acc', 'power').meta;
    expect(m2.acc).toEqual({});
    expect(shopAction(m2, 'acc', 'power')).toBe('wear');
  });
  test('бідному нічого не змінюється', () => {
    const m = emptyMeta();
    expect(applyShop(m, 'acc', 'nerd')).toEqual({ meta: m, ok: false });
  });
});
