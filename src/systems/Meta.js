// Мета-прогрес між забігами (етап 5): Кроки, куплені скіни, лічильники вбивств, досягнення.
// Чисті функції: стан — звичайний об'єкт, сховище передається ззовні (localStorage або підробка в тестах).
import { BALANCE } from '../config/balance.js';
import { isEn } from '../i18n/index.js';

const KEY = 'slime-climb.meta';
const M = BALANCE.meta;

/** Порожній стан нового гравця. */
export function emptyMeta() {
  // ownedAcc — куплені аксесуари; acc — вдягнуті: { слот: id } (патч 2026-12-25; слоти — systems/Accessories.js)
  return { steps: 0, owned: ['slime'], skin: 'slime', ownedAcc: [], acc: {}, kills: {}, achievements: {} };
}

const isCount = (n) => Number.isInteger(n) && n >= 0;

/** Вдягнуте: лише куплене й лише у свій слот. До патча 2026-12-25 acc був одним id окулярів — переносимо в слот. */
function normalizeWorn(raw, owned) {
  const ids = typeof raw === 'string' ? [raw] : Object.values(raw && typeof raw === 'object' ? raw : {});
  const worn = {};
  for (const id of ids) if (owned.includes(id)) worn[accessoryById(id).slot] = id;
  return worn;
}

/** Приводить будь-що (зламаний JSON, старі версії, підроблені значення) до коректного стану. */
export function normalizeMeta(raw) {
  const m = emptyMeta();
  if (!raw || typeof raw !== 'object') return m;
  if (isCount(raw.steps)) m.steps = raw.steps;
  const skinIds = new Set(M.skins.map((s) => s.id));
  if (Array.isArray(raw.owned)) m.owned = [...new Set(['slime', ...raw.owned.filter((id) => skinIds.has(id))])];
  if (m.owned.includes(raw.skin)) m.skin = raw.skin;
  const accIds = new Set(M.accessories.map((a) => a.id));
  if (Array.isArray(raw.ownedAcc)) m.ownedAcc = [...new Set(raw.ownedAcc.filter((id) => accIds.has(id)))];
  m.acc = normalizeWorn(raw.acc, m.ownedAcc);
  if (raw.kills && typeof raw.kills === 'object') {
    for (const [k, v] of Object.entries(raw.kills)) if (isCount(v)) m.kills[k] = v;
  }
  if (raw.achievements && typeof raw.achievements === 'object') {
    const ids = new Set(M.achievements.map((a) => a.id));
    for (const [id, v] of Object.entries(raw.achievements)) {
      if (ids.has(id) && v && typeof v === 'object') m.achievements[id] = { claimed: v.claimed === true };
    }
  }
  return m;
}

/** Стан зі сховища. Будь-яка помилка → стан нового гравця. */
export function loadMeta(storage) {
  try {
    return normalizeMeta(JSON.parse(storage?.getItem(KEY) ?? 'null'));
  } catch {
    return emptyMeta();
  }
}

/** Зберігає стан. Повертає true, якщо сховище прийняло запис. Ніколи не кидає. */
export function saveMeta(storage, meta) {
  try {
    if (!storage) return false;
    storage.setItem(KEY, JSON.stringify(meta));
    return true;
  } catch {
    return false;
  }
}

/** «Крок / Кроки / Кроків» за числом n (фідбек-14: подарунок 4–10, мішок 1). */
export function stepsWord(n) {
  if (isEn()) return 'gold'; // патч 2026-12-21: англійською Кроки = gold, без відмінків
  const d = n % 10;
  if (n % 100 >= 11 && n % 100 <= 14) return 'Кроків';
  if (d === 1) return 'Крок';
  return d >= 2 && d <= 4 ? 'Кроки' : 'Кроків';
}

/** Скільки Кроків дає вбивство ворога типу type. */
export function stepsForKill(type) {
  return M.stepsPerKill[type] ?? 0;
}

/** Id досягнень, умова яких виконана, але які ще не отримані. */
function newlyEarned(meta) {
  return M.achievements.filter((a) => !meta.achievements[a.id] && (meta.kills[a.stat] ?? 0) >= a.count).map((a) => a.id);
}

/**
 * Вбивство: +Кроки, +1 до лічильника типу, перевірка досягнень.
 * Повертає { meta, steps, unlocked } — unlocked: щойно отримані досягнення (для тосту).
 */
export function recordKill(meta, type) {
  const steps = stepsForKill(type);
  const next = { ...meta, steps: meta.steps + steps, kills: { ...meta.kills, [type]: (meta.kills[type] ?? 0) + 1 }, achievements: { ...meta.achievements } };
  const unlocked = newlyEarned(next);
  for (const id of unlocked) next.achievements[id] = { claimed: false };
  return { meta: next, steps, unlocked: unlocked.map(achievementById) };
}

export function achievementById(id) {
  return M.achievements.find((a) => a.id === id);
}

export function skinById(id) {
  return M.skins.find((s) => s.id === id);
}

/** Ключ спрайта вдягненого скіна. */
export function skinSprite(meta) {
  return (skinById(meta.skin) ?? M.skins[0]).sprite;
}

/** Ключ текстури пострілу для вдягнутого скіна. */
export function shotSprite(meta) {
  return (skinById(meta.skin) ?? M.skins[0]).shot;
}

/** Купівля скіна. Купленого одразу вдягаємо. Повертає { meta, ok, reason } (reason: 'owned' | 'poor' | 'unknown'). */
export function buySkin(meta, id) {
  const skin = skinById(id);
  if (!skin) return { meta, ok: false, reason: 'unknown' };
  if (meta.owned.includes(id)) return { meta, ok: false, reason: 'owned' };
  if (meta.steps < skin.price) return { meta, ok: false, reason: 'poor' };
  return { meta: { ...meta, steps: meta.steps - skin.price, owned: [...meta.owned, id], skin: id }, ok: true };
}

/** Вдягнути куплений скін. Некуплений — стан без змін. */
export function equipSkin(meta, id) {
  return meta.owned.includes(id) ? { ...meta, skin: id } : meta;
}

export function accessoryById(id) {
  return M.accessories.find((a) => a.id === id);
}

/** Чи вдягнуто аксесуар id. */
export function isWorn(meta, id) {
  return meta.acc?.[accessoryById(id)?.slot] === id;
}

/** Спрайти вдягнутого: { слот: ключ спрайта }. */
export function wornSprites(meta) {
  return Object.fromEntries(Object.entries(meta.acc ?? {}).map(([slot, id]) => [slot, accessoryById(id).sprite]));
}

/** Купівля аксесуара (патч 2026-12-21). Купленого одразу вдягаємо замість того, що було в його слоті. Повертає { meta, ok, reason }, як buySkin. */
export function buyAccessory(meta, id) {
  const acc = accessoryById(id);
  if (!acc) return { meta, ok: false, reason: 'unknown' };
  const owned = meta.ownedAcc ?? [];
  if (owned.includes(id)) return { meta, ok: false, reason: 'owned' };
  if (meta.steps < acc.price) return { meta, ok: false, reason: 'poor' };
  return { meta: { ...meta, steps: meta.steps - acc.price, ownedAcc: [...owned, id], acc: { ...meta.acc, [acc.slot]: id } }, ok: true };
}

/** Вдягнути куплений аксесуар; той самий ще раз — зняти. Некуплений — стан без змін. */
export function toggleAccessory(meta, id) {
  if (!(meta.ownedAcc ?? []).includes(id)) return meta;
  const { slot } = accessoryById(id);
  const { [slot]: before, ...rest } = meta.acc;
  return { ...meta, acc: before === id ? rest : { ...rest, [slot]: id } };
}

/** Забрати нагороду отриманого досягнення. Повертає { meta, reward } (0 — нічого забирати). */
export function claimAchievement(meta, id) {
  const a = achievementById(id);
  const st = meta.achievements[id];
  if (!a || !st || st.claimed) return { meta, reward: 0 };
  return {
    meta: { ...meta, steps: meta.steps + a.reward, achievements: { ...meta.achievements, [id]: { claimed: true } } },
    reward: a.reward,
  };
}

/** Скільки нагород чекає в меню досягнень. */
export function unclaimedCount(meta) {
  return Object.values(meta.achievements).filter((v) => !v.claimed).length;
}

/**
 * Список для меню досягнень. Неотримане — приховане: { hidden: true } без назви й підпису.
 * Отримане — { title, caption, reward, claimed }.
 */
export function achievementList(meta) {
  return M.achievements.map((a) => {
    const st = meta.achievements[a.id];
    if (!st) return { id: a.id, hidden: true };
    return { id: a.id, hidden: false, title: a.title, caption: a.caption, reward: a.reward, claimed: st.claimed };
  });
}
