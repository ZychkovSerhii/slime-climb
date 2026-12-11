import { canOfferHalfblood } from './Forms.js';
import { BALANCE } from '../config/balance.js';
import { cardLoot, maxLivesFor } from './Skills.js';
import { cardSlot, createSlots, placePending, slotWeapons, weaponReady } from './Arsenal.js';

export const CARD_IDS = ['attackSpeed', 'damage', 'slow', 'invisibility', 'hat', 'shuriken', 'extraLife', 'halfblood'];
export const WEAPON_IDS = Object.keys(BALANCE.weapons);
const WEAPON_PREFIX = 'weapon:';
const UPGRADE_PREFIX = 'upgrade:';

/** id картки прокачки основної зброї: 'upgrade:axe'. */
export const upgradeCard = (weaponId) => UPGRADE_PREFIX + weaponId;

/** id зброї з картки прокачки або null. */
export function cardUpgrade(cardId) {
  return cardId.startsWith(UPGRADE_PREFIX) ? cardId.slice(UPGRADE_PREFIX.length) : null;
}

/** id картки зброї: 'weapon:axe'. */
export const weaponCard = (weaponId) => WEAPON_PREFIX + weaponId;

/** id зброї з id картки або null, якщо це звичайна картка. */
export function cardWeapon(cardId) {
  return cardId.startsWith(WEAPON_PREFIX) ? cardId.slice(WEAPON_PREFIX.length) : null;
}

/** Скільки досвіду треба, щоб з рівня level перейти на наступний. */
export function xpToNext(level) {
  const late = BALANCE.xpLateFrom;
  const early = Math.min(level, late) - 1;
  return Math.round(BALANCE.xpBase * BALANCE.xpGrowth ** early * BALANCE.xpGrowthLate ** Math.max(level - late, 0));
}

export function createProgression() {
  return {
    level: 1,
    xp: 0,
    weapon: { fireIntervalMs: BALANCE.fireIntervalMs, damage: BALANCE.projectileDamage, slow: null },
    picks: {},
    // зброя з прогресом: progress — кроки кожної, main — основна (null — стартовий постріл),
    // lastOffered — зброя з попереднього вікна рівня (не пропонується двічі поспіль)
    // upgrades — скільки разів прокачано кожну зброю, коли вона вже основна (фідбек-2)
    // етап 14: slots / active / pending — два слоти (systems/Arsenal.js); main — зброя активного слота
    arsenal: { progress: {}, main: null, lastOffered: null, lastTaken: null, upgrades: {}, ...createSlots() },
    // унікальні картки павучихи, взяті за забіг ('armor', 'venom', …)
    relics: [],
  };
}

/** Додає досвід; надлишок переходить на наступні рівні. Не змінює вхід. */
export function addXp(p, amount) {
  let { level, xp } = p;
  xp += amount;
  let levelsGained = 0;
  while (xp >= xpToNext(level)) {
    xp -= xpToNext(level);
    level += 1;
    levelsGained += 1;
  }
  return { progression: { ...p, level, xp }, levelsGained };
}

export function availableCards(p) {
  return CARD_IDS.filter((id) => {
    if (id === 'attackSpeed') return p.weapon.fireIntervalMs > BALANCE.minFireIntervalMs;
    if (id === 'extraLife') return maxLivesFor(p.picks.extraLife) < BALANCE.skills.extraLife.maxLives;
    if (id === 'hat') return (p.picks.hat ?? 0) < BALANCE.skills.hat.maxPicks;
    if (id === 'shuriken') return (p.picks.shuriken ?? 0) < BALANCE.skills.shuriken.maxPicks;
    if (id === 'halfblood') return canOfferHalfblood(p); // фідбек-8: лише коли вже є трансформація
    return true;
  });
}

/** Базові картки сили пострілу: одна з них завжди є у вікні рівня. */
export const CORE_CARD_IDS = ['attackSpeed', 'damage', 'slow'];

/**
 * n різних випадкових карток з доступних (rng повертає [0, 1)).
 * [рішення 4b] Перша — завжди з базових (CORE_CARD_IDS), решта — з усього пулу. Інакше скіли «розбавляли» пул:
 * бот за 5 вікон жодного разу не побачив «Урон» і не вбив боса.
 */
export function rollCards(p, rng, n = 3) {
  const pool = availableCards(p);
  const pick = (from) => {
    const i = Math.min(Math.floor(rng() * from.length), from.length - 1);
    const id = from[i];
    pool.splice(pool.indexOf(id), 1);
    return id;
  };
  const out = [];
  const core = pool.filter((id) => CORE_CARD_IDS.includes(id));
  if (n > 0 && core.length) out.push(pick(core));
  while (out.length < n && pool.length) out.push(pick(pool));
  return out;
}

export function weaponProgress(p, weaponId) {
  return p.arsenal.progress[weaponId] ?? 0;
}

export function isWeaponMaxed(p, weaponId) {
  return weaponProgress(p, weaponId) >= BALANCE.weapons[weaponId].steps;
}

/**
 * Зброя для 3-ї картки.
 * [рішення, правки після 4a] Якщо в минулому вікні гравець узяв зброю і вона ще не вкачана — пропонуємо її ж,
 * щоб вкачування йшло підряд. Відмовився — випадкова з не вкачаних, але не та, що була в попередньому вікні.
 * Якщо лишилась одна зброя — її пропонуємо й підряд.
 */
export function rollWeapon(p, rng) {
  const inSlots = p.arsenal.slots ?? [];
  const open = WEAPON_IDS.filter((id) => !isWeaponMaxed(p, id) && !inSlots.includes(id));
  if (!open.length) return null;
  if (p.arsenal.lastTaken && open.includes(p.arsenal.lastTaken)) return p.arsenal.lastTaken;
  const pool = open.length > 1 ? open.filter((id) => id !== p.arsenal.lastOffered) : open;
  return pool[Math.min(Math.floor(rng() * pool.length), pool.length - 1)];
}

/** Скільки разів прокачано зброю weaponId. */
export function weaponUpgrades(p, weaponId) {
  return p.arsenal.upgrades?.[weaponId] ?? 0;
}

/**
 * 3-тя картка вікна рівня (етап 14, два слоти). Узяв зброю й вона ще не вкачана — пропонуємо її ж.
 * Інакше, якщо в слотах уже є зброя: з імовірністю newWeaponChance — нова зброя (rollWeapon), решта часу —
 * прокачка однієї зі зброї в слотах. Без зброї в слотах — нова зброя. Повертає id картки або null.
 */
export function rollThird(p, rng) {
  const a = p.arsenal;
  const owned = slotWeapons(a);
  const continuing = a.lastTaken && !isWeaponMaxed(p, a.lastTaken) && !a.slots.includes(a.lastTaken);
  if (continuing || !owned.length || rng() < BALANCE.slots.newWeaponChance) {
    const w = rollWeapon(p, rng);
    if (w) return weaponCard(w);
  }
  if (!owned.length) return null;
  const w = owned[Math.min(Math.floor(rng() * owned.length), owned.length - 1)];
  return weaponUpgrades(p, w) < BALANCE.weaponUpgrades.max ? upgradeCard(w) : null;
}

/**
 * Вікно рівня: 2 звичайні випадкові картки + 3-тя — зброя чи прокачка (rollThird); якщо нічого — звичайна.
 * Повертає картки і прогресію із запам'ятованою запропонованою зброєю.
 */
export function rollLevelUp(p, rng) {
  const third = rollThird(p, rng);
  const weapon = third && cardWeapon(third);
  const regular = rollCards(p, rng, third ? 2 : 3);
  const cards = third ? [...regular, third] : regular;
  const arsenal = weapon ? { ...p.arsenal, lastOffered: weapon, lastTaken: null } : p.arsenal;
  return { cards, progression: { ...p, arsenal } };
}

/** Скільки шкоди додасть наступна картка «Урон»: перша +damageFirst, кожна наступна +damageNext. */
export function damageCardBonus(p) {
  return (p.picks.damage ?? 0) === 0 ? BALANCE.cards.damageFirst : BALANCE.cards.damageNext;
}

/**
 * «Крижана атака» після n взять (картка з id 'slow'): { factor, durationMs, dps, bossFactor }.
 * Фідбек-8: сповільнення 35% і +5% за взяття (не більше 60%), боса 5% і +1%; заморозка 0,5/с і +0,15; тривалість +0,2 с.
 */
export function iceStats(n) {
  if (!n) return null;
  const I = BALANCE.ice;
  return {
    factor: Math.max(I.factor - I.factorStep * (n - 1), I.minFactor),
    durationMs: I.durationMs + (I.durStepMs ?? 0) * (n - 1),
    dps: I.dps + I.dpsStep * (n - 1),
    bossFactor: I.bossFactor - (I.bossStep ?? 0) * (n - 1),
    ice: true,
  };
}

/** Застосовує картку до зброї. Не змінює вхід. */
export function applyCard(p, id) {
  const slot = cardSlot(id);
  if (slot !== null) return { ...p, arsenal: placePending(p.arsenal, slot) };
  const weaponId = cardWeapon(id);
  if (weaponId) return applyWeaponCard(p, weaponId, id);
  const upId = cardUpgrade(id);
  if (upId) {
    const upgrades = { ...p.arsenal.upgrades, [upId]: Math.min(weaponUpgrades(p, upId) + 1, BALANCE.weaponUpgrades.max) }; // max — Infinity (етап 10)
    return { ...p, arsenal: { ...p.arsenal, upgrades }, picks: { ...p.picks, [id]: (p.picks[id] ?? 0) + 1 } };
  }
  const loot = cardLoot(id);
  if (loot) return p.relics.includes(loot) ? p : { ...p, relics: [...p.relics, loot] };
  const w = { ...p.weapon };
  const c = BALANCE.cards;
  if (id === 'attackSpeed') {
    w.fireIntervalMs = Math.max(Math.round(w.fireIntervalMs * c.attackSpeedFactor), BALANCE.minFireIntervalMs);
  } else if (id === 'damage') {
    w.damage += damageCardBonus(p);
  } else if (id === 'slow') {
    w.slow = iceStats((p.picks.slow ?? 0) + 1);
  }
  return { ...p, weapon: w, picks: { ...p.picks, [id]: (p.picks[id] ?? 0) + 1 } };
}

/** Крок прогресу зброї; повний прогрес — у вільний слот або вибір слота (етап 14, Arsenal.weaponReady). */
function applyWeaponCard(p, weaponId, cardId) {
  const steps = BALANCE.weapons[weaponId].steps;
  const done = Math.min(weaponProgress(p, weaponId) + 1, steps);
  let arsenal = { ...p.arsenal, progress: { ...p.arsenal.progress, [weaponId]: done }, lastTaken: weaponId };
  if (done >= steps) arsenal = weaponReady(arsenal, weaponId);
  return { ...p, arsenal, picks: { ...p.picks, [cardId]: (p.picks[cardId] ?? 0) + 1 } };
}

/**
 * Досвід за вбивство ворога типу type ('boss' — павучиха, 'shkodko', 'kolya', 'bear').
 * Етап 10 (§10.1): ×biomeHpMul^biome, плавно по біомах (biome — Cycle.biomeIndex). Фідбек-17: з 2-го кола HP ворогів береться з таблиці й росте швидше за досвід — досвід від таблиці не залежить.
 */
export function killXp(type, { biome = 0 } = {}) {
  const BOSS_XP = { boss: BALANCE.boss.xp, shkodko: BALANCE.shkodko.xp, kolya: BALANCE.kolya.xp, bear: BALANCE.bearBoss?.xp, lavaBear: BALANCE.lavaBear?.xp, kazan: BALANCE.kazan.xp, zombie: BALANCE.zombie.xp, plaksiy: BALANCE.plaksiy.xp };
  const base = BOSS_XP[type] ?? BALANCE.enemies[type]?.xp ?? 0;
  return Math.round(base * BALANCE.scaling.biomeHpMul ** biome);
}
