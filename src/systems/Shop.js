// Патч 2026-12-21, етап Г: логіка магазину без Phaser. Дві вкладки: скіни й аксесуари.
// Тап по картці — примірка (вибір); кнопка під примірочною — дія над вибраним (shopAction).
import { BALANCE } from '../config/balance.js';
import { ACC_SLOTS } from './Accessories.js';
import { buyAccessory, buySkin, equipSkin, isWorn, toggleAccessory } from './Meta.js';

export const SHOP_TABS = ['skins', 'acc'];

/** Підкатегорії аксесуарів (патч 2026-12-26): slots — які слоти входять; icon — спрайт на кнопці. */
export const ACC_GROUPS = [
  { id: 'all', slots: ACC_SLOTS, icon: 'iconShop' },
  { id: 'hats', slots: ['hat'], icon: 'accTopHat' },
  { id: 'glasses', slots: ['eyes'], icon: 'accFire' },
  { id: 'ears', slots: ['phones', 'ears'], icon: 'accPhonesWhite' },
  { id: 'scarves', slots: ['scarf'], icon: 'accScarfSlime' },
  { id: 'noses', slots: ['nose'], icon: 'accNose' },
];

/** Товари вкладки: { id, name, price, sprite }. group — підкатегорія аксесуарів (ACC_GROUPS); на скіни не діє. */
export function shopItems(tab, group = 'all') {
  if (tab !== 'acc') return BALANCE.meta.skins;
  const { slots } = ACC_GROUPS.find((g) => g.id === group);
  return BALANCE.meta.accessories.filter((a) => slots.includes(a.slot));
}

/** Стан товару: 'worn' (вдягнено), 'owned' (куплено), 'locked' (не куплено). */
export function itemState(meta, tab, id) {
  if (tab === 'acc') {
    if (isWorn(meta, id)) return 'worn';
    return (meta.ownedAcc ?? []).includes(id) ? 'owned' : 'locked';
  }
  if (meta.skin === id) return 'worn';
  return meta.owned.includes(id) ? 'owned' : 'locked';
}

/**
 * Що зробить кнопка під примірочною для вибраного товару:
 * 'buy' (вистачає Шагів), 'poor' (не вистачає), 'wear' (куплене — вдягнути), 'off' (вдягнутий аксесуар — зняти),
 * 'worn' (вдягнутий скін — нічого).
 */
export function shopAction(meta, tab, id) {
  const st = itemState(meta, tab, id);
  if (st === 'worn') return tab === 'acc' ? 'off' : 'worn';
  if (st === 'owned') return 'wear';
  const item = shopItems(tab).find((i) => i.id === id);
  return item && meta.steps >= item.price ? 'buy' : 'poor';
}

/** Виконати дію над вибраним товаром. Повертає { meta, ok } (ok: false — нічого не змінилось). */
export function applyShop(meta, tab, id) {
  const action = shopAction(meta, tab, id);
  if (action === 'buy') {
    const r = tab === 'acc' ? buyAccessory(meta, id) : buySkin(meta, id);
    return { meta: r.meta, ok: r.ok };
  }
  if (action === 'wear' || action === 'off') {
    const next = tab === 'acc' ? toggleAccessory(meta, id) : equipSkin(meta, id);
    return { meta: next, ok: next !== meta };
  }
  return { meta, ok: false };
}
