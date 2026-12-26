// Тексти карток вікна рівня. Чисті функції без Phaser: їх читає і LevelUpScene, і довідник (етап 7).
import { BALANCE } from '../config/balance.js';
import { cardUpgrade, cardWeapon, damageCardBonus, iceStats } from './Progression.js';
import { LOOT_SKIP, cardLoot, hatStats, invisStats, maxLivesFor, shurikenStats } from './Skills.js';
import { critStats } from './Crit.js';
import { weaponTitle } from './Arsenal.js';
import { NEW_LOOT_TEXT } from './loot/index.js'; // трофеї-5: нові картки босів
import { L, isEn, ord, tn } from '../i18n/index.js'; // патч 2026-12-21: мова UK/EN

export const WEAPON_DESC = {
  axe: (w) => L(`розмах навколо: ×${w.damageMul} шкоди всім поруч,\nзокрема босу; лише ближній бій`, `spin around: ×${w.damageMul} damage to everyone close,\nbosses too; melee only`),
  chakra: (w) => L(`черга з ${w.burst} пострілів, перезарядка ×${w.reloadMul}\nстрибки на ${Math.round((w.jumpSpeedMul - 1) * 100)}% швидші`, `a burst of ${w.burst} shots, reload ×${w.reloadMul}\njumps ${Math.round((w.jumpSpeedMul - 1) * 100)}% faster`),
  shotgun: (w) => L(`3 кулі віялом ±${w.spreadDeg}°,\nкожна ×${num(w.damageMul)} шкоди`, `3 pellets in a ±${w.spreadDeg}° fan,\neach ×${num(w.damageMul)} damage`),
  // етап 14
  lightning: (w) => L(`розряд перескакує на ${w.targets} ворогів,\nкожен перескок слабший — проти натовпу`, `a bolt jumps to ${w.targets} enemies,\neach jump weaker — for crowds`),
  fire: (w) => L(`вогняна куля: ворог горить ${w.burnMs / 1000} с —\nпроти товстих і босів`, `fireball: the enemy burns for ${w.burnMs / 1000} s —\nfor tanks and bosses`),
  boomerang: (w) => L(`летить і повертається, пробиває\nвсіх на лінії туди й назад`, `flies out and back, piercing\neveryone in line both ways`),
  acid: (w) => L(`крапля з бризками (×${num(w.splashMul)} шкоди довкола);\nкожна ${w.markEvery}-тя мітить: наступна по ворогу ×2`, `a splashing drop (×${num(w.splashMul)} damage around);\nevery ${ord(w.markEvery)} marks: the next hit there is ×2`),
  star: (w) => L(`влучив — летить у сусіднього ворога\nз −${pct(1 - w.bounceMul)}% шкоди; темп не міняється`, `on hit it flies to another enemy\nfor −${pct(1 - w.bounceMul)}% damage; same attack rate`),
};

/** Картка зброї: назва з прогресом, опис і що станеться після взяття. */
function weaponText(weaponId, arsenal) {
  const w = BALANCE.weapons[weaponId];
  const done = arsenal?.progress?.[weaponId] ?? 0;
  const next = done + 1;
  const pips = '■'.repeat(next) + '□'.repeat(w.steps - next);
  const old = weaponTitle(arsenal?.main ?? null);
  // патч 2026-12-25: зброя в руках одна — картка каже, що саме зникне
  const ready = L(`★ замінить: ${old}`, `★ replaces: ${tn(old)}`);
  const outcome = next >= w.steps ? ready : `${pips} ${next}/${w.steps}`;
  return { title: `${tn(w.name)}  ${done}/${w.steps}`, desc: `${WEAPON_DESC[weaponId](w)}\n${outcome}` };
}

const pct = (x) => Math.round(x * 100);
const num = (x) => String(Math.round(x * 100) / 100).replace('.', isEn() ? '.' : ',');

/** Контент-18: скільки здібностей має кожна зброя (сторож — tests/weaponPerks.test.js). */
export const PERKS_PER_WEAPON = 5;
/** Винятки: патч 2026-12-26b додав Сокирі крит, а Жезлу блискавки — кульову блискавку окремими рубежами. */
export const PERKS_EXCEPT = { axe: 6, lightning: 6 };

/** Рубіж «зброя сама критує» (патч 2026-12-26b). */
const critPerk = (a) => [a.critAt, L(`${pct(a.critChance)}% шанс на +${pct(a.critBonus)}% шкоди`, `${pct(a.critChance)}% chance of +${pct(a.critBonus)}% damage`)];

/**
 * Фідбек-10: нові здібності зброї за рівнем прокачки — одне джерело для карток і довідника.
 * Повертає [{ at, text }] за зростанням at.
 */
export function weaponPerks(weaponId) {
  const U = BALANCE.weaponUpgrades;
  const a = U[weaponId];
  const list = {
    axe: () => [
      [a.heavyAt, L(`кожен ${a.heavyEvery}-й розмах — важкий (×${num(a.heavyMul)} шкоди)`, `every ${ord(a.heavyEvery)} swing is heavy (×${num(a.heavyMul)} damage)`)],
      [a.miniAxeAt, L(`міні-сокира-помічниця (${num(a.miniAxe.damage)} шкоди, +${num(a.miniAxe.perLevel)} за прокачку)`, `helper mini-axe (${num(a.miniAxe.damage)} damage, +${num(a.miniAxe.perLevel)} per upgrade)`)],
      [a.twinMiniAt, L('друга міні-сокира-помічниця', 'a second helper mini-axe')],
      [a.waveAt, L(`кожен ${a.waveEvery}-й розмах — ударна хвиля вдалину (×${num(a.waveMul)} шкоди розмаху, пробиває)`, `every ${ord(a.waveEvery)} swing sends a shockwave (×${num(a.waveMul)} swing damage, pierces)`)],
      [a.bloodAt, L(`кровожерність: ${a.bloodKills} вбивств сокирою — +1 життя (раз на ${a.bloodCdMs / 1000} с)`, `bloodlust: ${a.bloodKills} axe kills — +1 life (at most every ${a.bloodCdMs / 1000} s)`)],
      critPerk(a),
    ],
    shotgun: () => [
      [a.closeAt, L(`упритул (ближче ${a.closePx} px) ×${num(a.closeMul)} шкоди`, `point-blank (closer than ${a.closePx} px) ×${num(a.closeMul)} damage`)],
      [a.extraAt, L('ще 2 кулі ширшим віялом', '2 more pellets in a wider fan')],
      [a.ricochetAt, L(`рикошет від стін (×${num(a.ricochetMul)} шкоди)`, `ricochet off walls (×${num(a.ricochetMul)} damage)`)],
      [a.igniteAt, L(`кожна ${a.igniteEvery}-тя дробина підпалює (горіння вдвічі слабше за вогняне)`, `every ${ord(a.igniteEvery)} pellet sets on fire (half the Fire Staff's burn)`)],
      [a.doubleAt, L(`кожен ${a.doubleEvery}-й постріл — дуплет (другий через ${a.doubleGapMs} мс)`, `every ${ord(a.doubleEvery)} shot is a double (second after ${a.doubleGapMs} ms)`)],
      critPerk(a),
    ],
    lightning: () => [
      ...a.moreAt.map((at) => [at, L('ще один перескок', 'one more jump')]),
      [a.overloadAt, L(`перевантаження: кожен ${a.overloadEvery}-й розряд ×${num(a.overloadMul)} шкоди`, `overload: every ${ord(a.overloadEvery)} bolt ×${num(a.overloadMul)} damage`)],
      [a.blastAt, L(`вибух у кінці ланцюга (×${num(a.blastMul)} шкоди)`, `blast at the end of the chain (×${num(a.blastMul)} damage)`)],
      [a.rodAt, L(`громовідвід: проти однієї цілі другий удар (×${num(a.rodMul)})`, `lightning rod: a lone target is hit twice (×${num(a.rodMul)})`)],
      [a.ballAt, L(`кульова блискавка: кожен ${a.ballEvery}-й розряд лишає кулю на ${num(a.ballMs / 1000)} с, вона б'є найближчого (×${num(a.ballMul)} шкоди)`, `ball lightning: every ${ord(a.ballEvery)} bolt leaves a ball for ${num(a.ballMs / 1000)} s that zaps the nearest enemy (×${num(a.ballMul)} damage)`)],
    ],
    fire: () => [
      [a.spreadAt, L(`вогонь перекидається на сусіда (×${num(a.spreadMul)})`, `fire spreads to a neighbour (×${num(a.spreadMul)})`)],
      [a.stackAt, L(`горіння накопичується до ${a.stackMax} разів`, `burning stacks up to ${a.stackMax} times`)],
      [a.explodeAt, L('згорілі вороги вибухають', 'burned enemies explode')],
      [a.ballAt, L(`кожен ${a.ballEvery}-й постріл — куля, що вибухає при влучанні (${a.ballPx} px)`, `every ${ord(a.ballEvery)} shot is a ball that explodes on hit (${a.ballPx} px)`)],
      [a.bossBurnAt, L(`горіння на босах ×${num(a.bossBurnMul)}`, `burning on bosses ×${num(a.bossBurnMul)}`)],
      critPerk(a),
    ],
    boomerang: () => [
      [a.twinAt, L('два бумеранги', 'two boomerangs')],
      [a.backAt, L(`на зворотному шляху б'є ×${num(a.backMul)}`, `hits ×${num(a.backMul)} on the way back`)],
      [a.shieldAt, L('повернувшись, крутиться щитом над слизаком', 'after returning, spins as a shield around you')],
      [a.tripleAt, L('три бумеранги', 'three boomerangs')],
      [a.longShieldAt, L(`щит крутиться ×${num(a.longShieldMul)} довше`, `the shield spins ×${num(a.longShieldMul)} longer`)],
    ],
    acid: () => [
      [a.poisonAt, L(`отрута: −${pct(a.poison.slow)}% швидкості, ${num(a.poison.dps)} шкоди/с ${num(a.poison.durationMs / 1000)} с; кожна прокачка −${pct(a.poison.slowStep)}%, +${num(a.poison.dpsStep)}`, `poison: −${pct(a.poison.slow)}% speed, ${num(a.poison.dps)} damage/s for ${num(a.poison.durationMs / 1000)} s; each upgrade −${pct(a.poison.slowStep)}%, +${num(a.poison.dpsStep)}`)],
      [a.puddleAt, L(`калюжа на стіні ${a.puddleMs / 1000} с: ×${num(a.puddleDpsMul)} шкоди за секунду всім у ${a.puddlePx} px (боси ×${num(a.puddleBossMul)})`, `a puddle on the wall for ${a.puddleMs / 1000} s: ×${num(a.puddleDpsMul)} damage per second to all within ${a.puddlePx} px (bosses ×${num(a.puddleBossMul)})`)],
      [a.twinAt, L('дві краплі за раз', 'two drops at once')],
      [a.stickyAt, L(`липка калюжа: вороги в ній повільніші на ${pct(1 - a.stickySlow)}% (боси — на ${pct(1 - a.stickyBossSlow)}%)`, `sticky puddle: enemies in it are ${pct(1 - a.stickySlow)}% slower (bosses ${pct(1 - a.stickyBossSlow)}%)`)],
      [a.bigAt, L(`кожна ${a.bigEvery}-та крапля — велика (×${num(a.bigMul)} шкоди і бризок)`, `every ${ord(a.bigEvery)} drop is big (×${num(a.bigMul)} damage and splash)`)],
    ],
    // патч 2026-12-25: рівні — як у тексті Сергія, на masterAt одразу дві зміни
    star: () => [
      [a.bouncesAt, L(`відскакує до ${a.bounces} ворогів`, `bounces to up to ${a.bounces} enemies`)],
      [a.bigAt, L(`кожна ${a.bigEvery}-та атака — великий сюрикен: ×${num(a.bigMul)} шкоди, летить крізь ворогів`, `every ${ord(a.bigEvery)} attack is a big shuriken: ×${num(a.bigMul)} damage, flies through enemies`)],
      [a.fireAt, L(`вогняні сюрикени: ${num(a.burnDps)} шкоди/с ${num(a.burnMs / 1000)} с`, `fire shurikens: ${num(a.burnDps)} damage/s for ${num(a.burnMs / 1000)} s`)],
      [a.masterAt, L(`великий — кожна ${a.masterBigEvery}-та атака, відскоки до ${a.masterBounces} ворогів`, `a big one every ${ord(a.masterBigEvery)} attack, bounces to up to ${a.masterBounces} enemies`)],
      critPerk(a),
    ],
    chakra: () => [
      [a.splitAt, L(`кожна ${a.splitEvery}-та куля розколюється надвоє (×${num(a.splitMul)} шкоди)`, `every ${ord(a.splitEvery)} shot splits in two (×${num(a.splitMul)} damage)`)],
      [a.homingAt, L('кулі черги самонаводяться на ціль', 'burst shots home in on the target')],
      [a.parryAt, L('кулі збивають ворожі снаряди', 'shots knock down enemy projectiles')],
      [a.pierceAt, L('остання куля черги пробиває ворогів', 'the last shot of a burst pierces enemies')],
      [a.breathAt, L(`перезарядка черги на ${Math.round((1 - a.breathMul) * 100)}% швидша`, `burst reload ${Math.round((1 - a.breathMul) * 100)}% faster`)],
    ],
  }[weaponId];
  // дві здібності на одній прокачці — один рубіж: «перша; друга»
  const byAt = new Map();
  for (const [at, text] of list ? list() : []) byAt.set(at, byAt.has(at) ? `${byAt.get(at)}; ${text}` : text);
  return [...byAt].map(([at, text]) => ({ at, text })).sort((x, y) => x.at - y.at);
}

/** Здібність, що відкривається саме на прокачці n, або null. */
export function perkAt(weaponId, n) {
  return weaponPerks(weaponId).find((p) => p.at === n) ?? null;
}

/** Найближча здібність після прокачки n (ще не відкрита), або null. */
export function nextPerk(weaponId, n) {
  return weaponPerks(weaponId).find((p) => p.at > n) ?? null;
}

/** Що дасть кожна прокачка зброї (без здібностей) — 2 рядки. Фідбек-10: його ж показує довідник. */
export const UPGRADE_BASE = {
  axe: (U) => L(`+${num(U.axe.damageAdd ?? U.damageAdd)} шкоди, радіус +${pct(U.axe.radiusStep - 1)}%,\nрозмах частіше на ${pct(1 - U.axe.intervalStep)}%`, `+${num(U.axe.damageAdd ?? U.damageAdd)} damage, radius +${pct(U.axe.radiusStep - 1)}%,\nswings ${pct(1 - U.axe.intervalStep)}% more often`),
  shotgun: (U) => L(`+${num(U.shotgun.damageAdd ?? U.damageAdd)} шкоди кожній кулі,\nшвидкість атаки +${pct(U.shotgun.speedStep - 1)}%`, `+${num(U.shotgun.damageAdd ?? U.damageAdd)} damage per pellet,\nattack speed +${pct(U.shotgun.speedStep - 1)}%`),
  lightning: (U) => L(`+${num(U.lightning.damageAdd)} шкоди розряду,\nшвидкість атаки +${pct(U.lightning.speedStep - 1)}%`, `+${num(U.lightning.damageAdd)} bolt damage,\nattack speed +${pct(U.lightning.speedStep - 1)}%`),
  fire: (U) => L(`+${num(U.fire.damageAdd)} шкоди, горіння +${pct(U.fire.burnStep)}%\nі на ${num(U.fire.burnMsStep / 1000)} с довше, атака +${pct(U.fire.speedStep - 1)}%`, `+${num(U.fire.damageAdd)} damage, burning +${pct(U.fire.burnStep)}%\nand ${num(U.fire.burnMsStep / 1000)} s longer, attack +${pct(U.fire.speedStep - 1)}%`),
  boomerang: (U) => L(`+${num(U.boomerang.damageAdd)} шкоди, далі на ${pct(U.boomerang.rangeStep - 1)}%,\nшвидкість атаки +${pct(U.boomerang.speedStep - 1)}%`, `+${num(U.boomerang.damageAdd)} damage, ${pct(U.boomerang.rangeStep - 1)}% farther,\nattack speed +${pct(U.boomerang.speedStep - 1)}%`),
  acid: (U) => L(`+${num(U.acid.damageAdd)} шкоди, бризки +${pct(U.acid.splashStep - 1)}% (до ${U.acid.splashMaxPx} px),\nатака +${pct(U.acid.speedStep - 1)}%; після +${U.acid.poisonAt} отрута сильніша`, `+${num(U.acid.damageAdd)} damage, splash +${pct(U.acid.splashStep - 1)}% (up to ${U.acid.splashMaxPx} px),\nattack +${pct(U.acid.speedStep - 1)}%; after +${U.acid.poisonAt} the poison grows`),
  star: (U) => L(`+${num(U.star.damageAdd)} шкоди,\nшвидкість атаки +${pct(U.star.speedStep - 1)}%`, `+${num(U.star.damageAdd)} damage,\nattack speed +${pct(U.star.speedStep - 1)}%`),
  chakra: (U) => L(`+${num(U.damageAdd)} шкоди, швидкість атаки +${pct(U.chakra.speedStep - 1)}%,\n+1 постріл у черзі кожні ${U.chakra.burstEvery} прокачки (до ${U.chakra.burstMax})`, `+${num(U.damageAdd)} damage, attack speed +${pct(U.chakra.speedStep - 1)}%,\n+1 burst shot every ${U.chakra.burstEvery} upgrades (up to ${U.chakra.burstMax})`),
};

/**
 * Картка прокачки: { title, desc, perk, hint }. perk — нова здібність саме на цій прокачці (картка малює її золотом),
 * hint — коли наступна здібність (фідбек-10: «пиши на картці, коли буде додаткова здібність»).
 */
function upgradeText(weaponId, arsenal) {
  const U = BALANCE.weaponUpgrades;
  const n = (arsenal?.upgrades?.[weaponId] ?? 0) + 1;
  const perk = perkAt(weaponId, n);
  const next = nextPerk(weaponId, n);
  const looks = weaponId === 'axe' && U.axe.tiers.includes(n) ? L('новий вигляд сокири', 'new axe look') : null;
  let hint = next ? L(`нова здібність на +${next.at}`, `new ability at +${next.at}`) : null;
  if (looks) hint = hint ? `${looks}; ${hint}` : looks;
  return {
    title: `${tn(BALANCE.weapons[weaponId].name)} +${n}${perk ? ' ★' : ''}`,
    desc: UPGRADE_BASE[weaponId](U),
    perk: perk ? L(`★ Нова здібність: ${perk.text}`, `★ New ability: ${perk.text}`) : null,
    hint: perk ? null : hint,
  };
}

export const LOOT_TEXT = {
  armor: () => ({ title: 'Зробити кожух з павучихи', desc: L(`життя-броня знімається першим,\nвідновлюється через ${BALANCE.bossLoot.armor.regenMs / 1000} с`, `an armor life is lost first,\nrestores after ${BALANCE.bossLoot.armor.regenMs / 1000} s`) }),
  venom: () => {
    const v = BALANCE.bossLoot.venom;
    return { title: 'Отруйна морда', desc: L(`влучання: −${Math.round((1 - v.slowFactor) * 100)}% швидкості ворога\nі ${num(v.dps)} шкоди/с протягом ${v.durationMs / 1000} с`, `hits: −${Math.round((1 - v.slowFactor) * 100)}% enemy speed\nand ${num(v.dps)} damage/s for ${v.durationMs / 1000} s`) };
  },
  oksana: () => ({ title: 'Дитинча павучихи Оксанка', desc: L(`невмируща помічниця: кидається на ворога\nраз на ${num(BALANCE.bossLoot.oksana.intervalMs / 1000)} с, шкода ${BALANCE.bossLoot.oksana.damage},\nросте зі «Шкодою» і з кожним біомом`, `an undying helper: pounces on an enemy\nevery ${num(BALANCE.bossLoot.oksana.intervalMs / 1000)} s, damage ${BALANCE.bossLoot.oksana.damage},\ngrows with «Damage» and each biome`) }),
  web: () => {
    const w = BALANCE.bossLoot.web;
    return { title: 'Дупа павучихи', desc: L(`павутина раз приклеює ворога на ${num(w.rootMs / 1000)} с\n(боса — на ${num(w.bossRootMs / 1000)} с раз на ${num(w.bossCdMs / 1000)} с),\n${num(w.damage)} шкоди раз на ${num(w.tickMs / 1000)} с`, `web glues an enemy once for ${num(w.rootMs / 1000)} s\n(a boss for ${num(w.bossRootMs / 1000)} s every ${num(w.bossCdMs / 1000)} s),\n${num(w.damage)} damage every ${num(w.tickMs / 1000)} s`) };
  },
  form: () => ({ title: 'Ти став павуком', desc: L(`скін павука, стрибок на ${Math.round((BALANCE.bossLoot.form.jumpSpeedMul - 1) * 100)}% швидший;\nкнопка «Рій»: ${BALANCE.forms.swarm.count} павучків на ворогів, раз на ${BALANCE.forms.cdMs / 1000} с`, `spider skin, jumps ${Math.round((BALANCE.bossLoot.form.jumpSpeedMul - 1) * 100)}% faster;\n«Swarm» button: ${BALANCE.forms.swarm.count} spiderlings attack, every ${BALANCE.forms.cdMs / 1000} s`) }),
  sack: () => {
    const S = BALANCE.shkodkoLoot.sack;
    const B = BALANCE.shkodkoLoot.bomb.damage;
    const all = Object.values(S.weights).reduce((a, b) => a + b, 0);
    return {
      title: 'Мішок Шкодька', // патч 2026-12-26: точні числа; шанси кожного — у довіднику (CodexLoot.js)
      desc: L(`раз на ${S.everyMs / 1000} с: ${S.bombs} бомби по ${B} шкоди,\n+${S.xp} досвіду або +${S.steps} Шаг;\nзрідка (${pct(S.weights.skill / all)}%) — +1 рівень твоєї навички`, `every ${S.everyMs / 1000} s: ${S.bombs} bombs for ${B} damage,\n+${S.xp} XP or +${S.steps} gold;\nrarely (${pct(S.weights.skill / all)}%) — +1 level of your skill`),
    };
  },
  iam: () => {
    const I = BALANCE.shkodkoLoot.iam;
    return {
      title: 'Я ШКОДЬКО',
      desc: L(`скін Шкодька, бомба на ${I.bombDamage} шкоди кожні ${I.bombEveryMs / 1000} с;\nкнопка «Потяг»: ${BALANCE.forms.train.ms / 1000} с невразливий у паровозі`, `Shkodko skin, a ${I.bombDamage}-damage bomb every ${I.bombEveryMs / 1000} s;\n«Train» button: ${BALANCE.forms.train.ms / 1000} s invulnerable in a locomotive`),
    };
  },
  // етап 9 — трофеї Колі
  larva: () => {
    const LV = BALANCE.kolyaLoot.larva;
    return { title: 'Личинка-помічник', desc: L(`сидить на тобі й плює в ворога\nраз на ${num(LV.everyMs / 1000)} с, шкода ${LV.damage}`, `sits on you and spits at an enemy\nevery ${num(LV.everyMs / 1000)} s for ${LV.damage}`) };
  },
  iamkolya: () => {
    const C = BALANCE.forms.clones;
    return { title: 'Я КОЛЯ', desc: L(`скін слимака; кнопка «Клони»: дві твої копії\n${C.ms / 1000} с атакують, як ти, раз на ${BALANCE.forms.cdMs / 1000} с`, `slug skin; «Clones» button: two of you\nfor ${C.ms / 1000} s attack like you, every ${BALANCE.forms.cdMs / 1000} s`) };
  },
  // етап 11 — трофеї Казана
  ladle: () => {
    const LD = BALANCE.kazanLoot.ladle;
    return { title: 'Черпачок', desc: L(`кружляє довкола й хлюпає лавою\nраз на ${num(LD.everyMs / 1000)} с, шкода ${LD.damage}`, `circles around you, splashing lava\nevery ${num(LD.everyMs / 1000)} s for ${LD.damage}`) };
  },
  necro: () => {
    const A = BALANCE.zombieLoot.army;
    return { title: 'Армія мерців', desc: L(`кнопка «Мерці»: ${A.count} малих мерців раз на ${BALANCE.forms.cdMs / 1000} с,
б'ють ворогів по ${A.damage}, гинуть від ${A.hits} ударів
(бос — з одного) і лишають гнилу плоть`, `«Dead» button: ${A.count} little zombies every ${BALANCE.forms.cdMs / 1000} s,
hit enemies for ${A.damage}, die after ${A.hits} hits
(one from a boss) and leave rotten flesh`) };
  },
  iamkazan: () => {
    const I = BALANCE.kazanLoot.iam;
    return {
      title: 'Я КАЗАН',
      // фідбек-11: «зроби зрозуміліше» — було «Раз за рівень замість мінус життя: щит і кільце лави»
      desc: L(`скін казанчика. Перший удар по тобі на кожному\nрівні досвіду не знімає життя: ${num(I.invulnMs / 1000)} с щит\nі вибух лави довкола (${I.damage} шкоди ворогам)`, `cauldron skin. The first hit on you at each\nlevel takes no life: a ${num(I.invulnMs / 1000)} s shield\nand a lava blast around (${I.damage} damage to enemies)`),
    };
  },
  ...NEW_LOOT_TEXT, // трофеї-5: systems/loot/<бос>.js
};

/** Патч 2026-12-21: текст картки трофея поточною мовою (LOOT_TEXT тримає українські назви — ключі словника). */
export function lootText(id) {
  const t = LOOT_TEXT[id]();
  return { ...t, title: tn(t.title) };
}

export function cardText(id, picks, arsenal) {
  const weaponId = cardWeapon(id);
  if (weaponId) return weaponText(weaponId, arsenal);
  const upId = cardUpgrade(id);
  if (upId) return upgradeText(upId, arsenal);
  if (id === LOOT_SKIP) return { title: tn('Не брати'), desc: L('жодного трофея зараз,\nїх запропонують на наступному колі', 'no trophy now,\nthey will be offered next loop') };
  const loot = cardLoot(id);
  if (loot) return lootText(loot);
  const c = BALANCE.cards;
  const n = (picks[id] ?? 0) + 1; // яке це буде взяття
  switch (id) {
    case 'invisibility': {
      const st = invisStats(n);
      const head = n === 1 ? L('окрема кнопка справа внизу.\n', 'its own button at the bottom right.\n') : '';
      return { title: `${tn('Невидимість')}${n > 1 ? ` ${n}` : ''}`, desc: `${head}${L(`${st.durationMs / 1000} с невидимий і невразливий,\nперезарядка ${st.cooldownMs / 1000} с`, `${st.durationMs / 1000} s invisible and invulnerable,\ncooldown ${st.cooldownMs / 1000} s`)}` };
    }
    case 'hat': {
      const st = hatStats(n);
      const two = st.count > hatStats(n - 1).count && n > 1 ? L('другий капелюх!\n', 'a second hat!\n') : '';
      const name = tn(BALANCE.skills.hat.name);
      return { title: `${name}${n > 1 ? ` ${n}` : ''}`, desc: `${two}${L(`летить на ворога і завжди влучає:\n${num(st.damage)} шкоди за удар`, `flies at an enemy and never misses:\n${num(st.damage)} damage per hit`)}` };
    }
    case 'shuriken': {
      const st = shurikenStats(n);
      const more = n > 1 && st.count > shurikenStats(n - 1).count ? L(`${st.count}-й сюрикен!\n`, `shuriken #${st.count}!\n`) : '';
      return { title: `${tn(BALANCE.skills.shuriken.name)}${n > 1 ? ` ${n}` : ''}`, desc: `${more}${L(`${st.count} крутяться довкола тебе й ріжуть\nкожного, кого зачеплять: ${st.damage} шкоди`, `${st.count} spin around you and cut\nanyone they touch: ${st.damage} damage`)}` };
    }
    case 'crit': {
      const st = critStats(n);
      return { title: `${tn(BALANCE.skills.crit.name)}${n > 1 ? ` ${n}` : ''}`, desc: L(`${pct(st.chance)}% шанс на +${pct(st.mul - 1)}% шкоди:\nзброя, капелюх, кільце сюрикенів`, `${pct(st.chance)}% chance of +${pct(st.mul - 1)}% damage:\nweapon, hat, shuriken ring`) };
    }
    case 'halfblood':
      return { title: tn(BALANCE.skills.halfblood.name), desc: L('трансформації більше не скасовують\nодна одну: можна бути і павуком, і Шкодьком…', 'transformations no longer cancel\neach other: be a spider and Shkodko at once…') };
    case 'extraLife':
      return { title: tn('Додаткове життя'), desc: L(`+1 серце і +2 життя (до ${maxLivesFor(n)} з ${BALANCE.skills.extraLife.maxLives})`, `+1 heart and +2 lives (up to ${maxLivesFor(n)} of ${BALANCE.skills.extraLife.maxLives})`) };
    case 'attackSpeed':
      return { title: tn('Швидкість атаки'), desc: L(`постріл частіше на ${Math.round((1 - c.attackSpeedFactor) * 100)}%`, `shoot ${Math.round((1 - c.attackSpeedFactor) * 100)}% more often`) };
    case 'damage':
      return { title: tn('Шкода'), desc: L(`+${damageCardBonus({ picks })} шкоди кожним пострілом`, `+${damageCardBonus({ picks })} damage per shot`) };
    case 'slow': {
      const st = iceStats(n);
      const I = BALANCE.ice;
      return {
        title: `${tn('Крижана атака')}${n > 1 ? ` ${n}` : ''}`,
        desc: L(`заморожує на ${num(st.durationMs / 1000)} с: −${pct(1 - st.factor)}% швидкості\nі ${num(st.dps)} шкоди/с (боса лише −${pct(1 - st.bossFactor)}%)`, `freezes for ${num(st.durationMs / 1000)} s: −${pct(1 - st.factor)}% speed\nand ${num(st.dps)} damage/s (bosses only −${pct(1 - st.bossFactor)}%)`),
      };
    }
    default:
      return { title: id, desc: '' };
  }
}
