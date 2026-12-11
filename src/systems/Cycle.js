// Коло біомів (етап 6b, 9, 11, біоми 5–6): печера (павучиха) → зима (ведмідь, Шкодько) → бамбук (Коля) → лава (Казан) → трава (Мрець)
// → портал → пекло (Плаксій) → печера наступного кола → …
// Чисті функції без Phaser. Відрізок — один біом з одним босом наприкінці.
import { BALANCE } from '../config/balance.js';
import { bossHpTuning, tuning } from './Tuning.js';
import { afterBossTimes } from './BossPlanner.js';

const B = BALANCE.boss;

/**
 * Перший відрізок забігу. start: 'cave' (звичайно), 'winter' (?winter=1 — зима без боса),
 * 'shkodko' (?shkodko=1 — зима і Шкодько на shkodko.debugAtSec), 'spider' (?boss=1 — павучиха на boss.debugAtSec),
 * 'bamboo' (?bamboo=1 — бамбук без боса), 'kolya' (?kolya=1 — бамбук і Коля на kolya.debugAtSec),
 * 'bear' (?bear=1 — зима і ведмідь на bearBoss.debugAtSec, далі Шкодько),
 * 'lavabear' (?lavabear=1 — лава і Вулканічний ведмідь на lavaBear.debugAtSec, далі Казан), 'lava' (?lava=1 — лава без боса), 'kazan' (?kazan=1 — лава і Казан на kazan.debugAtSec),
 * 'grass' (?grass=1 — трава без боса), 'zombie' (?zombie=1 — трава і Мрець-Велетень на zombie.debugAtSec),
 * 'hell' (?hell=1 — пекло без боса й без кінця), 'plaksiy' (?plaksiy=1 — пекло і Плаксій на plaksiy.debugAtSec),
 * 'portal' (?portal=1 — трава, портал на portal.afterSec).
 * loop — з якого кола почати (?loop=N, етап 11: перевірка контуру й посилень).
 */
export function firstSegment(start = 'cave', loop = 0) {
  return { ...firstSegmentAt(start), loop };
}

function firstSegmentAt(start) {
  if (start === 'winter') return { biome: 'winter', boss: null, atSec: Infinity, loop: 0, startSec: 0 };
  if (start === 'shkodko') return { biome: 'winter', boss: 'shkodko', atSec: BALANCE.shkodko.debugAtSec, loop: 0, startSec: 0 };
  if (start === 'bamboo') return { biome: 'bamboo', boss: null, atSec: Infinity, loop: 0, startSec: 0 };
  if (start === 'kolya') return { biome: 'bamboo', boss: 'kolya', atSec: BALANCE.kolya.debugAtSec, loop: 0, startSec: 0 };
  if (start === 'bear') return { biome: 'winter', boss: 'bear', atSec: BALANCE.bearBoss.debugAtSec, loop: 0, startSec: 0 };
  if (start === 'lavabear') return { biome: 'lava', boss: 'lavaBear', atSec: BALANCE.lavaBear.debugAtSec, loop: 0, startSec: 0 }; // фідбек-13
  if (start === 'lava') return { biome: 'lava', boss: null, atSec: Infinity, loop: 0, startSec: 0 };
  if (start === 'kazan') return { biome: 'lava', boss: 'kazan', atSec: BALANCE.kazan.debugAtSec, loop: 0, startSec: 0 };
  if (start === 'grass') return { biome: 'grass', boss: null, atSec: Infinity, loop: 0, startSec: 0 };
  if (start === 'zombie') return { biome: 'grass', boss: 'zombie', atSec: BALANCE.zombie.debugAtSec, loop: 0, startSec: 0 };
  if (start === 'hell') return { biome: 'hell', boss: null, atSec: Infinity, loop: 0, startSec: 0 };
  if (start === 'plaksiy') return { biome: 'hell', boss: 'plaksiy', atSec: BALANCE.plaksiy.debugAtSec, loop: 0, startSec: 0 };
  if (start === 'portal') return { biome: 'grass', boss: null, atSec: Infinity, loop: 0, startSec: 0, portalAtSec: BALANCE.portal.afterSec };
  const atSec = start === 'spider' ? B.debugAtSec : B.atSec;
  return { biome: 'cave', boss: 'spider', atSec, loop: 0, startSec: 0 };
}

/**
 * Відрізок після смерті боса seg.boss на секунді killSec. Після Мерця-Велетня (біом 5) — трава без боса з порталом
 * (portalAtSec); вхід — hellSegment (пекло з Плаксієм); після Плаксія — печера наступного кола (останній return).
 * Етап 10: зима ділиться на два відрізки — ведмідь (через bearBoss.afterSec після павучихи) і Шкодько
 * (через shkodko.afterSec після павучихи, але не раніше shkodkoGapSec після ведмедя). startSec — початок зими.
 */
export function nextSegment(seg, killSec) {
  return { ...nextSegmentAt(seg, killSec), after: afterBossTimes(seg.boss) }; // фідбек-13: паузи після саме цього боса
}

function nextSegmentAt(seg, killSec) {
  if (seg.boss === 'spider') {
    return { biome: 'winter', boss: 'bear', atSec: killSec + BALANCE.bearBoss.afterSec, loop: seg.loop, startSec: killSec };
  }
  if (seg.boss === 'bear') {
    const atSec = Math.max(seg.startSec + BALANCE.shkodko.afterSec, killSec + BALANCE.bearBoss.shkodkoGapSec);
    return { biome: 'winter', boss: 'shkodko', atSec, loop: seg.loop, startSec: seg.startSec };
  }
  if (seg.boss === 'shkodko') {
    return { biome: 'bamboo', boss: 'kolya', atSec: killSec + BALANCE.kolya.afterSec, loop: seg.loop, startSec: killSec };
  }
  if (seg.boss === 'kolya') {
    // фідбек-13: у надрах спершу Вулканічний ведмідь (через lavaBear.afterSec), потім Пан Казан (через kazanGapSec після ведмедя)
    return { biome: 'lava', boss: 'lavaBear', atSec: killSec + BALANCE.lavaBear.afterSec, loop: seg.loop, startSec: killSec };
  }
  if (seg.boss === 'lavaBear') {
    return { biome: 'lava', boss: 'kazan', atSec: killSec + BALANCE.lavaBear.kazanGapSec, loop: seg.loop, startSec: seg.startSec };
  }
  if (seg.boss === 'kazan') {
    return { biome: 'grass', boss: 'zombie', atSec: killSec + BALANCE.zombie.afterSec, loop: seg.loop, startSec: killSec };
  }
  if (seg.boss === 'zombie') {
    // біом 6: трава триває далі без боса, доки гравець не торкнеться порталу (portalAtSec — коли він з'являється)
    return { biome: 'grass', boss: null, atSec: Infinity, loop: seg.loop, startSec: seg.startSec, portalAtSec: killSec + BALANCE.portal.afterSec };
  }
  return { biome: 'cave', boss: 'spider', atSec: killSec + B.atSec, loop: seg.loop + 1, startSec: killSec };
}

/** Гравець увійшов у портал на секунді tSec: пекло, через plaksiy.afterSec — бос Плаксій. */
export function hellSegment(seg, tSec) {
  return { biome: 'hell', boss: 'plaksiy', atSec: tSec + BALANCE.plaksiy.afterSec, loop: seg.loop, startSec: tSec, after: afterBossTimes() };
}

/**
 * Етап відносно боса поточного відрізка:
 * 'calm' (calmSec після смерті попереднього боса) → 'before'/'after' → 'prep' (prepSec до боса) → 'fight'.
 * lastKillSec — секунда смерті попереднього боса або null.
 */
export function runStage(tSec, seg, lastKillSec = null) {
  if (lastKillSec !== null && tSec < lastKillSec + (seg.after?.calmSec ?? B.calmSec)) return 'calm';
  if (seg.boss && tSec >= seg.atSec) return 'fight';
  if (seg.boss && tSec >= seg.atSec - B.prepSec) return 'prep';
  return lastKillSec === null ? 'before' : 'after';
}

// біоми 5–6: у колі 6 біомів — печера 2-го кола тепер біом 6 (пекло — теж пройдений біом)
const BIOME_ORDER = { cave: 0, winter: 1, bamboo: 2, lava: 3, grass: 4, hell: 5 };
const BIOMES_PER_LOOP = Object.keys(BIOME_ORDER).length;
const SC = BALANCE.scaling;

/** Скільки біомів уже пройдено (етап 10, §10.1; етап 11 — 4 у колі): печера кола 0 → 0, …, лава → 3, печера кола 1 → 4… */
export function biomeIndex(seg) {
  return (seg?.loop ?? 0) * BIOMES_PER_LOOP + (BIOME_ORDER[seg?.biome] ?? 0);
}

/** Множник швидкості кола loop (з 0): ×speedMul^loop. HP — enemyHp / bossHp. */
export function loopMul(loop) {
  return { speed: BALANCE.cycle.speedMul ** loop * tuning().enemySpeed };
}

/**
 * Фідбек-17: HP з таблиці 2-го кола (BALANCE.loop2Hp) для кола loop ≥ 1: таблиця × mul^(loop−1); 0 — коло 0 або ключа немає.
 */
function tableHp(key, loop, mul) {
  if (loop < 1 || key == null || !Object.hasOwn(BALANCE.loop2Hp, key)) return 0;
  return BALANCE.loop2Hp[key] * mul ** (loop - 1);
}

/**
 * HP звичайного ворога: ×biomeHpMul^biome (і множник режиму налаштувань), округлено, не менше 1.
 * Фідбек-17: з 2-го кола — не менше таблиці BALANCE.loop2Hp[key] (×biomeHpMul^6 за кожне наступне коло).
 * key — тип ворога (Enemy.type) або біомний варіант (winterBat, bambooLion, lavaBall…); без ключа — лише формула.
 */
export function enemyHp(baseHp, biome, key = null) {
  const formula = baseHp * SC.biomeHpMul ** biome;
  const table = tableHp(key, Math.floor(biome / BIOMES_PER_LOOP), SC.biomeHpMul ** BIOMES_PER_LOOP);
  return Math.max(1, Math.round(Math.max(table, formula) * tuning().enemyHp));
}

/** Шкода помічника (Оксанка): база + бонус «Урону», ×biomeHpMul^biome — росте разом з біомом (не з таблицею HP 2-го кола: у печері/зимі 2-го кола ворог міцніший за неї). */
export function familiarDamage(base, weaponDamage, biome) {
  return (base + (weaponDamage - BALANCE.projectileDamage)) * SC.biomeHpMul ** biome;
}

/**
 * HP боса (і ведмедя-міні-боса): ×bossHpMul^loop і множник режиму налаштувань для type ('boss', 'bear'…).
 * Фідбек-17: з 2-го кола — не менше таблиці BALANCE.loop2Hp[key] (×bossHpMul за кожне наступне коло).
 * key — ключ таблиці, за замовчуванням type (курка Мерця передає свій, щоб не взяти HP Мерця).
 */
export function bossHp(baseHp, loop, type = null, key = type) {
  const formula = baseHp * SC.bossHpMul ** loop;
  return Math.max(1, Math.round(Math.max(tableHp(key, loop, SC.bossHpMul), formula) * bossHpTuning(type)));
}

/**
 * Фідбек-17 (рішення координатора): HP помічника боса, що росте разом з босом, — зараз лише курка Мерця.
 * Частка від боса, задумана на 1-му колі, тримається й далі (інакше на 2-му колі курка — дрібниця проти таблиці боса).
 * baseHp — HP помічника на колі 0 до «Складності»; далі ×bossHpMul^loop і × (HP боса за таблицею / HP боса за формулою)
 * на тому самому колі, якщо таблиця більша.
 * type — тип боса для множника «Складності» (курка — 'zombie'); null — множник «HP ворогів».
 * Аури ведмедів тут не рахуються: див. auraHp (аура — таймбокс, ріст із таблицею боса робив її нерозбивною).
 */
export function bossPartHp(baseHp, loop, bossBaseHp, bossKey, type = null) {
  const bossFormula = bossBaseHp * SC.bossHpMul ** loop;
  const lift = Math.max(1, tableHp(bossKey, loop, SC.bossHpMul) / bossFormula);
  const mul = type ? bossHpTuning(type) : tuning().enemyHp;
  return Math.max(1, Math.round(baseHp * SC.bossHpMul ** loop * lift * mul));
}

/**
 * Фідбек-17: HP аури ведмедя (білого й Вулканічного) на колі loop: HP на колі 0 (aura.hp × biomeHpMul^біом_у_колі,
 * множник «HP ворогів») × aura.loopMul^loop. Аура живе фіксовані aura.ms, тож росте повільно й не за таблицею боса.
 * aura — BALANCE.bearBoss.aura або BALANCE.lavaBear.aura; inLoopBiome — biomeInLoop біому ведмедя.
 */
export function auraHp(aura, inLoopBiome, loop) {
  const base = aura.hp * SC.biomeHpMul ** inLoopBiome * tuning().enemyHp;
  return Math.max(1, Math.round(base * (aura.loopMul ?? 1) ** loop));
}

/** Номер біому всередині кола (0 — печера … 5 — пекло) з наскрізного biomeIndex. */
export function biomeInLoop(biome) {
  return biome % BIOMES_PER_LOOP;
}

/** З якого кола вороги мають властивості, а боси — +1 атаку. */
export function enhanced(loop) {
  return loop >= SC.enhancedFromLoop;
}
