// Довідник (етап 7, специфікація §7). Чисті функції без Phaser і без DOM.
// Усі числа беруться з BALANCE і текстів карток (CardText.js), тож довідник не застаріває, коли міняється баланс.
// Новий ворог / зброя / скін: додай запис у відповідний список нижче. Тест перевіряє, що нічого з BALANCE не забуто.
// Досягнення в довідник не входять: вони приховані за задумом.
import { withLoopAttack } from './CodexBossLoop.js';
import { BALANCE } from '../config/balance.js';
import { auraHp, bossHp } from './Cycle.js';
import { enemyLoop2Fact, plural } from './CodexFacts.js';
import { cardText, LOOT_TEXT, UPGRADE_BASE, WEAPON_DESC, weaponPerks } from './CardText.js';
import { CARD_IDS, weaponCard } from './Progression.js';
import { invisStats, lootCard } from './Skills.js';
import { critStats } from './Crit.js';
import { BOSS_LOOT_IDS, lootBossName, lootOffer } from './BossLoot.js'; // трофеї-5
import { NEW_LOOT_CODEX } from './loot/index.js';
import { lootFacts } from './CodexLoot.js'; // патч 2026-12-26: точні числа мішка й бомб
import { ENEMIES } from './CodexEnemies.js';
import { HELL_HAZARDS, hellBiome, lavaBearBoss, plaksiyBoss } from './CodexHell.js';
import { WALL_ITEMS, winterXpPct } from './CodexItems.js';
import { looks } from './CodexLooks.js'; // скіни й аксесуари
import { TRAIT_TEXT } from './CodexTraits.js';
import { L, isEn, tn } from '../i18n/index.js';

export const CATEGORIES = [
  { id: 'character', name: 'Персонаж' },
  { id: 'weapon', name: 'Зброя' },
  { id: 'skill', name: 'Скіли' },
  { id: 'loot', name: 'Унікальні картки' },
  { id: 'enemy', name: 'Вороги' },
  { id: 'boss', name: 'Боси' },
  { id: 'biome', name: 'Біоми' },
  { id: 'skin', name: 'Скіни' },
];

export const BIOMES = { cave: 'Печера', winter: 'Зима', bamboo: 'Туманний бамбук', lava: 'Лавові надра', grass: "Трав'яні пагорби", hell: 'Пекло' };

export const SORTS = [
  { id: 'category', name: 'Категорія' }, // порядок buildCodex: персонаж, зброя, … скіни
  { id: 'name', name: 'Назва' },
  { id: 'hp', name: 'HP' },
  { id: 'damage', name: 'Шкода' },
  { id: 'speed', name: 'Швидкість' },
  { id: 'biome', name: 'Біом' },
];

const E = BALANCE.enemies;
const W = BALANCE.winter;
const sep = () => (isEn() ? '.' : ',');
const sec = (ms) => String(Math.round(ms / 10) / 100).replace('.', sep());
const num = (x) => String(Math.round(x * 100) / 100).replace('.', sep());
const pct = (x) => Math.round(x * 100);

/** Фідбек-14 етап 3: рядок довідника про подарунок біому (BALANCE.biomeGift) — досвід, щит або рідко життя, без Шагів. */
export function biomeGiftFact(biome) {
  const kind = BALANCE.biomeGift.kinds[biome];
  return L(`${kind.name}: випадково досвід (${pct(W.gift.xpShare)}% рівня), щит на ${sec(W.gift.shieldMs)} с або рідко +1 життя`, `${tn(kind.name)}: random XP (${pct(W.gift.xpShare)}% of a level), a ${sec(W.gift.shieldMs)} s shield or rarely +1 life`);
}
// тексти карток у грі місцями з крапкою (1.2 с) — у довіднику кома, як в українській
const oneLine = (s) => s.replace(/\n/g, ' ').replace(/(\d)\.(\d)/g, isEn() ? '$1.$2' : '$1,$2');

/**
 * Запис: { id, category, name, sprite (ключ спрайта або null), biome (cave|winter|null),
 *          hp, damage, speed (числа або null — тоді в сортуванні йдуть у кінець), desc, facts: [рядки] }.
 */
function entry(e) {
  return { sprite: null, biome: null, hp: null, damage: null, speed: null, facts: [], ...e };
}

function character() {
  return [
    entry({
      id: 'slime',
      category: 'character',
      name: 'Слизак',
      sprite: 'slime',
      hp: BALANCE.maxLives,
      desc: L('Стрибає між стінами вгору й стріляє сам. Тап — стрибок, утримання — довший і вищий стрибок.', 'Jumps between the walls upward and shoots on its own. Tap to jump, hold for a longer, higher jump.'),
      facts: [
        L(`Життя: ${BALANCE.maxLives} (картками — до ${BALANCE.skills.extraLife.maxLives})`, `Lives: ${BALANCE.maxLives} (with cards up to ${BALANCE.skills.extraLife.maxLives})`),
        L(`Після удару невразливий ${sec(BALANCE.invulnerableMs)} с`, `Invulnerable for ${sec(BALANCE.invulnerableMs)} s after a hit`),
        L(`До ${BALANCE.healLateFrom} рівня кожен новий рівень повертає ${BALANCE.healPerLevel} життя, далі — кожен другий`, `Until level ${BALANCE.healLateFrom} each new level restores ${BALANCE.healPerLevel} life, then every second one`),
        L(`Стрибок: ${sec(BALANCE.jumpDurationMs)} с, з утриманням ×${num(BALANCE.holdDurationMul)} довше`, `Jump: ${sec(BALANCE.jumpDurationMs)} s, ×${num(BALANCE.holdDurationMul)} longer when held`),
        ...(BALANCE.charge.enabled
          ? [L(`Заряджений стрибок (утримай палець до зеленого кільця): сідає на ${BALANCE.charge.liftPx} px вище й сповзає на місце; раз на ${sec(BALANCE.charge.cooldownMs)} с — шкала під слизаком`, `Charged jump (hold until the green ring): lands ${BALANCE.charge.liftPx} px higher and slides back; once per ${sec(BALANCE.charge.cooldownMs)} s — the bar under the slime`)]
          : []),
      ],
    }),
    ...WALL_ITEMS.map((item) => entry(item())), // сердечко, гаряче джерело — CodexItems.js
  ];
}

function weapons() {
  const start = entry({
    id: 'weapon:start',
    category: 'weapon',
    name: 'Стартовий постріл',
    sprite: 'projectile',
    damage: BALANCE.projectileDamage,
    speed: BALANCE.projectileSpeed,
    desc: L('Куля в найближчого ворога. З нею починається кожен забіг.', 'A bullet at the nearest enemy. Every run starts with it.'),
    facts: [L(`Постріл раз на ${sec(BALANCE.fireIntervalMs)} с (картками — до ${sec(BALANCE.minFireIntervalMs)} с)`, `A shot every ${sec(BALANCE.fireIntervalMs)} s (with cards down to ${sec(BALANCE.minFireIntervalMs)} s)`)],
  });
  const sprites = { axe: 'axe', chakra: 'chakraVeins', shotgun: 'shotgun', lightning: 'staffBolt', fire: 'staffFire', boomerang: 'boomerang', acid: 'staffAcid', star: 'starShuriken' };
  const damage = Object.fromEntries(Object.entries(BALANCE.weapons).map(([id, w]) => [id, BALANCE.projectileDamage * (w.damageMul ?? 1)]));
  // фідбек-10: у довіднику була лише шкода прокачки — тепер усе, що дає кожна прокачка, і всі здібності за рівнями
  const U = BALANCE.weaponUpgrades;
  const tempo = (w) => {
    const m = w.intervalMul ?? 1;
    return m === 1 ? L('Темп атаки — як у стартового пострілу', 'Same attack rate as the starter shot') : L(`Атака в ${num(m)} раза рідше за стартовий постріл`, `Attacks ${num(m)}× less often than the starter shot`);
  };
  const extraFacts = (id, w) => {
    const out = [];
    if (id === 'lightning') out.push(L(`Б'є ворогів ближче ${w.rangePx} px; перескок до ${w.chainPx} px, кожен ×${num(w.falloff)} від попереднього`, `Hits enemies closer than ${w.rangePx} px; jumps up to ${w.chainPx} px, each ×${num(w.falloff)} of the previous`));
    if (id === 'boomerang') out.push(L(`Дальність ${w.rangePx} px (з прокачкою — до ${U.boomerang.rangeMaxPx} px); перший на лінії ×1, решта ×${num(w.pierceMul)}`, `Range ${w.rangePx} px (upgraded up to ${U.boomerang.rangeMaxPx} px); the first in line ×1, the rest ×${num(w.pierceMul)}`));
    if (id === 'axe') out.push(L(`Радіус ${pct(w.radiusFrac)}% ширини екрана (з прокачкою — до ${pct(U.axe.radiusMaxFrac)}%); новий вигляд з ${U.axe.tiers.filter(Boolean).join(', ')}-ї прокачки`, `Radius ${pct(w.radiusFrac)}% of the screen width (upgraded up to ${pct(U.axe.radiusMaxFrac)}%); new look at upgrades ${U.axe.tiers.filter(Boolean).join(', ')}`));
    if (id === 'chakra') out.push(L(`Пауза між пострілами черги ${sec(w.burstGapMs)} с`, `Pause between burst shots ${sec(w.burstGapMs)} s`));
    if (id === 'acid') out.push(L(`Крапля летить ${w.speed} px/с; бризки в радіусі ${w.splashPx} px (з прокачкою — до ${U.acid.splashMaxPx} px) ×${num(w.splashMul)} шкоди`, `The drop flies at ${w.speed} px/s; splash radius ${w.splashPx} px (upgraded up to ${U.acid.splashMaxPx} px) ×${num(w.splashMul)} damage`));
    if (id === 'acid') out.push(L(`Мітка — зелений вогник над ворогом: наступне влучання краплею по ньому критичне (+${pct(critStats().mul - 1)}% шкоди)`, `The mark is a green flame above the enemy: the next drop that hits it is critical (+${pct(critStats().mul - 1)}% damage)`));
    if (id === 'star') out.push(L(`Відскакує в найближчого ще не влученого до ${w.bouncePx} px; кожен відскок ×${num(w.bounceMul)} від попереднього`, `Bounces to the nearest enemy not hit yet within ${w.bouncePx} px; each bounce ×${num(w.bounceMul)} of the previous`));
    if (id === 'fire') out.push(L(`Горіння: ×${num(w.burnMul)} удару щосекунди`, `Burning: ×${num(w.burnMul)} of the hit every second`));
    return out;
  };
  const list = Object.entries(BALANCE.weapons).map(([id, w]) =>
    entry({
      id: weaponCard(id),
      category: 'weapon',
      name: w.name,
      sprite: sprites[id] ?? null,
      damage: damage[id] ?? null,
      speed: id === 'axe' || id === 'lightning' ? null : id === 'boomerang' || id === 'acid' ? w.speed : BALANCE.projectileSpeed,
      desc: oneLine(WEAPON_DESC[id](w)),
      facts: [
        L(`Відкривається за ${w.steps} ${plural(w.steps, 'картку', 'картки', 'карток')}`, `Unlocks after ${w.steps} card${w.steps === 1 ? '' : 's'}`),
        ...(id === 'chakra' ? [] : [tempo(w)]),
        ...extraFacts(id, w),
        L('Зброя в руках одна: вкачана до кінця замінює стару (стартовий постріл теж)', 'You hold one weapon: a fully unlocked one replaces the old one (the starter shot too)'),
        id === 'chakra'
          ? L(`Кожна прокачка (без межі): +${num(U.damageAdd)} шкоди, швидкість атаки +${pct(U.chakra.speedStep - 1)}%; рівень зберігається, навіть якщо зброю викинули`, `Each upgrade (no cap): +${num(U.damageAdd)} damage, attack speed +${pct(U.chakra.speedStep - 1)}%; the level is kept even if the weapon is dropped`)
          : L(`Кожна прокачка (без межі): ${oneLine(UPGRADE_BASE[id](U))}; рівень зберігається, навіть якщо зброю викинули`, `Each upgrade (no cap): ${oneLine(UPGRADE_BASE[id](U))}; the level is kept even if the weapon is dropped`),
        ...(id === 'chakra' ? [L(`Черга: +1 постріл на кожній ${U.chakra.burstEvery}-й прокачці, до ${U.chakra.burstMax}`, `Burst: +1 shot every ${U.chakra.burstEvery} upgrades, up to ${U.chakra.burstMax}`)] : []),
        ...weaponPerks(id).map((p) => L(`З ${p.at}-ї прокачки — ${p.text}`, `From upgrade ${p.at} — ${p.text}`)),
      ],
    }),
  );
  return [start, ...list];
}

const SKILL_SPRITES = { slow: 'frost', hat: 'hat', shuriken: 'orbitShuriken', crit: 'critStar', extraLife: 'heart', invisibility: 'slime', halfblood: 'slimeSpider' };

function skills() {
  return CARD_IDS.map((id) => {
    const t = cardText(id, {}, null);
    const facts = [];
    let damage = null;
    if (id === 'hat') {
      const H = BALANCE.skills.hat;
      damage = H.damage[0];
      facts.push(L(`До ${H.maxPicks} взять, з ${H.secondAt}-го — другий капелюх`, `Up to ${H.maxPicks} picks, a second hat from pick ${H.secondAt}`));
      facts.push(L(`Шкода росте: ${H.damage.map(num).join(' → ')}`, `Damage grows: ${H.damage.map(num).join(' → ')}`));
    }
    if (id === 'shuriken') {
      const R = BALANCE.skills.shuriken;
      damage = R.damage[0];
      facts.push(L(`До ${R.maxPicks} взять: сюрикенів ${R.counts.join(' → ')}, шкода ${R.damage.join(' → ')}`, `Up to ${R.maxPicks} picks: shurikens ${R.counts.join(' → ')}, damage ${R.damage.join(' → ')}`));
      facts.push(L(`Шкода росте з біомом, як HP ворогів; картка «Шкода» її не посилює`, `Damage grows with the biome, like enemy HP; «Damage» does not boost it`));
      facts.push(L(`Одного ворога ріже не частіше ніж раз на ${sec(R.hitCdMs)} с${R.bossMul < 1 ? '; боса — слабше' : ', боса — так само'}`, `Cuts one enemy at most once per ${sec(R.hitCdMs)} s${R.bossMul < 1 ? '; bosses weaker' : ', bosses the same'}`));
    }
    if (id === 'crit') {
      const C = BALANCE.skills.crit;
      facts.push(L(`До ${C.maxPicks} взять: кожне +${pct(C.chanceStep)}% шансу і +${pct(C.bonusStep)}% критичної шкоди`, `Up to ${C.maxPicks} picks: each +${pct(C.chanceStep)}% chance and +${pct(C.bonusStep)}% critical damage`));
      facts.push(L('Критують лише прямі влучання: горіння, отрута, калюжі, бризки й вибухи — ні', 'Only direct hits can crit: burning, poison, puddles, splash and blasts cannot'));
    }
    if (id === 'damage') {
      damage = BALANCE.cards.damageFirst;
      facts.push(L(`Перше взяття +${BALANCE.cards.damageFirst}, кожне наступне +${BALANCE.cards.damageNext}`, `First pick +${BALANCE.cards.damageFirst}, each next +${BALANCE.cards.damageNext}`));
    }
    if (id === 'slow') {
      damage = BALANCE.ice.dps;
      facts.push(L(`Кожне наступне взяття сильніше: до −${pct(1 - BALANCE.ice.minFactor)}% швидкості`, `Each next pick is stronger: up to −${pct(1 - BALANCE.ice.minFactor)}% speed`));
    }
    if (id === 'invisibility') {
      const best = invisStats(99);
      facts.push(L(`Кожне взяття: +${sec(BALANCE.skills.invisibility.durStepMs)} с дії і −${sec(BALANCE.skills.invisibility.cdStepMs)} с перезарядки (не менше ${sec(best.cooldownMs)} с)`, `Each pick: +${sec(BALANCE.skills.invisibility.durStepMs)} s of effect and −${sec(BALANCE.skills.invisibility.cdStepMs)} s of cooldown (no less than ${sec(best.cooldownMs)} s)`));
    }
    if (id === 'halfblood') facts.push(L('Раз за забіг; з\'являється, коли вже є хоч одна трансформація', 'Once per run; appears when you already have a transformation'));
    if (id === 'attackSpeed') facts.push(L(`Не частіше ніж раз на ${sec(BALANCE.minFireIntervalMs)} с`, `At most once per ${sec(BALANCE.minFireIntervalMs)} s`));
    return entry({ id, category: 'skill', name: t.title, sprite: SKILL_SPRITES[id] ?? null, damage, desc: oneLine(t.desc), facts });
  });
}

const LOOT_SPRITES = { oksana: 'smallSpider', web: 'webShot', form: 'slimeSpider', sack: 'sack', iam: 'slimeShkodko', larva: 'larva', iamkolya: 'slimeKolya', ladle: 'ladle', iamkazan: 'slimeKazan', necro: 'zombie' };

function loot() {
  const make = (id, from) => {
    const t = LOOT_TEXT[id]();
    let damage = null;
    if (id === 'oksana') damage = BALANCE.bossLoot.oksana.damage;
    if (id === 'venom') damage = BALANCE.bossLoot.venom.dps;
    if (id === 'sack') damage = BALANCE.shkodkoLoot.bomb.damage;
    if (id === 'iam') damage = BALANCE.shkodkoLoot.iam.bombDamage;
    if (id === 'larva') damage = BALANCE.kolyaLoot.larva.damage;
    if (id === 'ladle') damage = BALANCE.kazanLoot.ladle.damage;
    if (id === 'iamkazan') damage = BALANCE.kazanLoot.iam.damage;
    if (id === 'necro') damage = BALANCE.zombieLoot.army.damage;
    const extra = NEW_LOOT_CODEX[id]; // трофеї-5: шкода й спрайт нових карток — systems/loot/<бос>.js
    if (extra?.damage) damage = extra.damage();
    return entry({
      id: lootCard(id),
      category: 'loot',
      name: t.title,
      sprite: extra?.sprite ?? LOOT_SPRITES[id] ?? null,
      damage,
      desc: oneLine(t.desc),
      facts: [...lootFacts(id), from],
    });
  };
  return [
    // трофеї-5: у кожного боса 5 карток, вибір 1 з offer; невзяті пропонують на наступному колі
    ...Object.entries(BOSS_LOOT_IDS).flatMap(([boss, ids]) => ids.map((id) => make(id,
      L(`Трофей боса «${lootBossName(boss)}»: 1 з ${lootOffer(boss)} (усього ${ids.length}), кожна раз за забіг; невзяті — на наступному колі`, `Trophy from «${tn(lootBossName(boss))}»: 1 of ${lootOffer(boss)} (${ids.length} in total), each once per run; the rest come next loop`)))),
  ];
}

const BB = BALANCE.bearBoss;
const Z = BALANCE.kazan;

function enemies() {
  const list = Object.entries(ENEMIES).map(([id, info]) => {
    const i = info();
    const facts = [...(i.facts ?? [])];
    if (TRAIT_TEXT[id]) facts.push(L(`З 2-го кола — посилення (контур): ${TRAIT_TEXT[id]()}`, `Empowered from loop 2 (outline): ${TRAIT_TEXT[id]()}`));
    if (id !== 'santa' && id !== 'puffball' && id !== 'pigZombie' && id !== 'norytsia') facts.unshift(L('Дотик — мінус 1 життя', 'Touch — minus 1 life'));
    facts.push(L(`Досвід: ${E[id].xp}, Шаги: ${BALANCE.meta.stepsPerKill[id] ?? 0}`, `XP: ${E[id].xp}, gold: ${BALANCE.meta.stepsPerKill[id] ?? 0}`));
    if (id !== 'santa') facts.push(enemyLoop2Fact(E[id].hp, i.biome, id)); // фідбек-17: Санта — не бій
    const sprite = { wagon: 'wagon', slugBiter: 'slug', slugSpitter: 'slug', rider: 'hairySpider', zombieMini: 'zombie' }[id] ?? id;
    return entry({ id: `enemy:${id}`, category: 'enemy', sprite, hp: i.hp ?? E[id].hp, ...i, facts });
  });
  const hazards = [
    entry({
      id: 'enemy:winterBat',
      category: 'enemy',
      name: W.bat.name,
      sprite: W.bat.sprite,
      biome: 'winter',
      hp: W.bat.hp,
      speed: Math.round(E.bat.speed * W.bat.speedMul),
      desc: L('Крижаний кажан, увесь у снігу. Летить прямо на тебе згори, міцніший за печерного.', 'An icy bat dusted with snow. Flies straight at you from above, tougher than the cave one.'),
      facts: [L('Дотик — мінус 1 життя', 'Touch — minus 1 life'), L(`Прилітає парою на допомогу міні-босу «${BALANCE.bearBoss.name}»`, `Comes in a pair to help «${tn(BALANCE.bearBoss.name)}»`), L(`З 2-го кола посилена (контур): ${TRAIT_TEXT.bat()}`, `Empowered from loop 2 (outline): ${TRAIT_TEXT.bat()}`), enemyLoop2Fact(W.bat.hp, 'winter', 'winterBat')],
    }),
    // фідбек-9: свої миші бамбуку й лави
    ...[['bambooBat', 'bamboo', L('Зелена, з листочками бамбуку на крилах. Швидша й міцніша за зимову.', 'Green, with bamboo leaves on its wings. Faster and tougher than the winter one.')],
      ['lavaBat', 'lava', L('Розпечена миша надр. Найшвидша й найміцніша з мишей.', 'A red-hot bat of the depths. The fastest and toughest bat.')]].map(([id, biome, desc]) => entry({
      id: `enemy:${id}`,
      category: 'enemy',
      name: BALANCE[biome].bat.name,
      sprite: BALANCE[biome].bat.sprite,
      biome,
      hp: BALANCE[biome].bat.hp,
      speed: BALANCE[biome].bat.speed,
      desc: L(`${desc} Летить прямо на тебе згори.`, `${desc} Flies straight at you from above.`),
      facts: [L('Дотик — мінус 1 життя', 'Touch — minus 1 life'), L(`З 2-го кола посилена (контур): ${TRAIT_TEXT.bat()}`, `Empowered from loop 2 (outline): ${TRAIT_TEXT.bat()}`), enemyLoop2Fact(BALANCE[biome].bat.hp, biome, id)],
    })),
    // фідбек-11: левиця в бамбуку й лавова куля — ті самі вороги, свій колір і HP
    entry({
      id: 'enemy:bambooLion',
      category: 'enemy',
      name: BALANCE.bamboo.lion.name,
      sprite: BALANCE.bamboo.lion.sprite,
      biome: 'bamboo',
      hp: BALANCE.bamboo.lion.hp,
      speed: BALANCE.bamboo.lion.speed,
      desc: L(`Смугаста, наче тигриця, родичка печерної левиці. Міцніша за неї. ${ENEMIES.lion().desc}`, `A striped, tiger-like cousin of the cave lioness, only tougher. ${ENEMIES.lion().desc}`),
      facts: [L('Дотик — мінус 1 життя', 'Touch — minus 1 life'), ...ENEMIES.lion().facts, L(`Досвід: ${E.lion.xp}, Шаги: ${BALANCE.meta.stepsPerKill.lion}`, `XP: ${E.lion.xp}, gold: ${BALANCE.meta.stepsPerKill.lion}`), enemyLoop2Fact(BALANCE.bamboo.lion.hp, 'bamboo', 'bambooLion')],
    }),
    entry({
      id: 'enemy:lavaBall',
      category: 'enemy',
      name: BALANCE.lava.ball.name,
      sprite: BALANCE.lava.ball.sprite,
      biome: 'lava',
      hp: BALANCE.lava.ball.hp,
      speed: E.snowball.speed,
      desc: L(`Розпечена сестра снігової кулі. ${ENEMIES.snowball().desc}`, `A red-hot sister of the snowball. ${ENEMIES.snowball().desc}`),
      facts: [L('Дотик — мінус 1 життя', 'Touch — minus 1 life'), L('Не котиться, поки на стіні лавова крапля чи саламандра', 'Does not roll while a lava drop or salamander is on the wall'), L(`Досвід: ${E.snowball.xp}, Шаги: ${BALANCE.meta.stepsPerKill.snowball}`, `XP: ${E.snowball.xp}, gold: ${BALANCE.meta.stepsPerKill.snowball}`), enemyLoop2Fact(BALANCE.lava.ball.hp, 'lava', 'lavaBall')],
    }),
    entry({
      id: 'enemy:spike',
      category: 'enemy',
      name: 'Шип',
      sprite: 'spike',
      biome: 'cave',
      desc: L('Стирчить зі стіни. Не вбивається: перестрибни на іншу стіну.', 'Sticks out of the wall. Cannot be killed: jump to the other wall.'),
      facts: [L('Дотик — мінус 1 життя', 'Touch — minus 1 life'), L('Інколи кілька шипів поспіль на одній стіні — тоді лишайся на протилежній', 'Sometimes several spikes in a row on one wall — stay on the other one')],
    }),
    entry({
      id: 'enemy:icicle',
      category: 'enemy',
      name: 'Бурулька',
      sprite: 'icicle',
      biome: 'winter',
      desc: L('Зимовий шип: так само стирчить зі стіни.', 'A winter spike: sticks out of the wall the same way.'),
      facts: [L('Дотик — мінус 1 життя', 'Touch — minus 1 life')],
    }),
    entry({
      id: 'enemy:stake',
      category: 'enemy',
      name: 'Бамбуковий кілок',
      sprite: 'stake',
      biome: 'bamboo',
      desc: L('Шип бамбукових стін: так само стирчить зі стіни.', 'A bamboo wall spike: sticks out of the wall the same way.'),
      facts: [L('Дотик — мінус 1 життя', 'Touch — minus 1 life')],
    }),
    entry({
      id: 'enemy:shuriken',
      category: 'enemy',
      name: 'Сюрикен',
      sprite: 'shuriken',
      biome: 'bamboo',
      speed: E.ninja.shurikenSpeed,
      desc: L('Його кидає ніндзя. Летить по прямій туди, де ти був.', 'Thrown by ninjas. Flies straight to where you were.'),
      facts: [L('Дотик — мінус 1 життя', 'Touch — minus 1 life')],
    }),
    entry({
      id: 'enemy:spit',
      category: 'enemy',
      name: 'Крапля слизу',
      sprite: 'slimeSpit',
      biome: 'bamboo',
      speed: BALANCE.kolya.spit.speed,
      desc: L(`Нею плюються «${BALANCE.kolya.name}», його уламки й личинки-стрільці. Летить туди, де ти був.`, `Spat by «${tn(BALANCE.kolya.name)}», its pieces and spitter larvae. Flies to where you were.`),
      facts: [L('Дотик — мінус 1 життя', 'Touch — minus 1 life')],
    }),
    entry({
      id: 'enemy:basalt',
      category: 'enemy',
      name: 'Базальтовий кілок',
      sprite: 'basalt',
      biome: 'lava',
      desc: L('Шип лавових стін: так само стирчить зі стіни.', 'A lava wall spike: sticks out of the wall the same way.'),
      facts: [L('Дотик — мінус 1 життя', 'Touch — minus 1 life')],
    }),
    entry({
      id: 'enemy:lavaDrop',
      category: 'enemy',
      name: 'Лавова крапля',
      sprite: 'lavaDrop',
      biome: 'lava',
      speed: BALANCE.lava.drop.speed,
      desc: L(`Набухає ${sec(BALANCE.lava.drop.swellMs)} с на верхньому краю стіни і стікає нею вниз. Не вбивається: перестрибни на іншу стіну.`, `Swells for ${sec(BALANCE.lava.drop.swellMs)} s at the top of the wall and flows down it. Cannot be killed: jump to the other wall.`),
      facts: [L('Дотик — мінус 1 життя', 'Touch — minus 1 life'), L('На обох стінах одночасно не буває', 'Never on both walls at once'), L('Під час бою з Казаном не падає', 'Does not fall during the Cauldron fight')],
    }),
    entry({
      id: 'enemy:magma',
      category: 'enemy',
      name: 'Крапля магми',
      sprite: 'magma',
      biome: 'lava',
      speed: BALANCE.kazan.magma.speed,
      desc: L(`Нею плюється «${BALANCE.kazan.name}». Летить дугою туди, де ти був.`, `Spat by «${tn(BALANCE.kazan.name)}». Flies in an arc to where you were.`),
      facts: [L('Дотик — мінус 1 життя', 'Touch — minus 1 life')],
    }),
    entry({
      id: 'enemy:lid',
      category: 'enemy',
      name: 'Кришка Казана',
      sprite: 'lid',
      biome: 'lava',
      desc: L(`«${BALANCE.kazan.name}» кидає її бумерангом через коридор на твоїй висоті. Перед кидком ${sec(BALANCE.kazan.lid.warnMs)} с видно лінію.`, `«${tn(BALANCE.kazan.name)}» throws it like a boomerang across the corridor at your height. A line shows for ${sec(BALANCE.kazan.lid.warnMs)} s before the throw.`),
      facts: [L('Дотик — мінус 1 життя', 'Touch — minus 1 life'), L('Повертається тим самим шляхом — рятує стрибок', 'Returns the same way — a jump saves you')],
    }),
    entry({
      id: 'enemy:thornBush',
      category: 'enemy',
      name: 'Колючий кущ',
      sprite: 'thornBush',
      biome: 'grass',
      desc: L("Шип трав'яних стін. Не вбивається: перестрибни на іншу стіну.", 'A grass wall spike. Cannot be killed: jump to the other wall.'),
      facts: [L('Дотик — мінус 1 життя', 'Touch — minus 1 life')],
    }),
    entry({
      id: 'enemy:flesh',
      category: 'enemy',
      name: 'Гнила плоть',
      sprite: 'flesh',
      biome: 'grass',
      desc: L(`Падає з малого мерця й лежить на стіні. З неповними життями: ${pct(BALANCE.zombie.flesh.tempChance)}% — тимчасове зелене серце на ${sec(BALANCE.zombie.flesh.tempMs)} с, інакше +1 життя.`, `Drops from a little zombie and lies on the wall. With lives missing: ${pct(BALANCE.zombie.flesh.tempChance)}% — a temporary green heart for ${sec(BALANCE.zombie.flesh.tempMs)} s, otherwise +1 life.`),
      facts: [L('З повними життями її не підібрати — лежить далі', 'Not picked up with full lives — it stays'), L('Тимчасове серце одне: нове лише оновлює таймер', 'Only one temporary heart: a new one just resets the timer'), L('Удар спершу знімає його', 'A hit removes it first')],
    }),
    entry({
      id: 'enemy:candy',
      category: 'enemy',
      name: 'Льодяник',
      sprite: 'candy',
      biome: 'winter',
      speed: E.elf.candySpeed,
      desc: L('Його кидають ельфи і Шкодько. Летить по прямій туди, де ти був.', 'Thrown by elves and Shkodko. Flies straight to where you were.'),
      facts: [L('Дотик — мінус 1 життя', 'Touch — minus 1 life')],
    }),
  ];
  return [...list, ...hazards, ...HELL_HAZARDS().map(entry)]; // біом 6 — systems/CodexHell.js
}

function bosses() {
  const B = BALANCE.boss;
  const S = BALANCE.shkodko;
  const c = BALANCE.cycle;
  // фідбек-17: з 2-го кола HP — таблиця BALANCE.loop2Hp (не менше формули ×bossHpMul^коло), далі ×bossHpMul за коло
  const m = num(BALANCE.scaling.bossHpMul);
  // base — HP боса на колі 0; type — тип для bossHp (ключ таблиці = тип)
  const cyc = (base, type) => L(`На 2-му колі: ${bossHp(base, 1, type)} HP, далі ×${m} за коло; швидкість ×${num(c.speedMul)} за коло; з 2-го кола — додаткова атака`, `On loop 2: ${bossHp(base, 1, type)} HP, then ×${m} per loop; speed ×${num(c.speedMul)} per loop; an extra attack from loop 2`);
  return [
    entry({
      id: 'boss:spider',
      category: 'boss',
      name: B.name,
      sprite: 'spider',
      biome: 'cave',
      hp: B.hp,
      speed: B.dropSpeed,
      desc: L('Павучиха. Падає на павутині туди, де тінь, і плюється грудками павутини. Потім випускає рій павучків.', 'A she-spider. Drops on her web where the shadow is and spits web balls. Then releases a swarm of spiderlings.'),
      facts: [
        L(`Приходить на ${Math.floor(B.atSec / 60)}:${String(B.atSec % 60).padStart(2, '0')} гри`, `Arrives at ${Math.floor(B.atSec / 60)}:${String(B.atSec % 60).padStart(2, '0')} of the game`),
        L(`З 2-го рівня її звуть «${B.nameLater}»`, `From level 2 she is called «${tn(B.nameLater)}»`),
        L(`На ${pct(B.swarmAt)}% HP — рій: поки він живий, павучиха невразлива`, `At ${pct(B.swarmAt)}% HP — the swarm: while it lives, she is invulnerable`),
        L(`З 2-го кола в рою +${B.swarm.loopExtra} павучки, і кожен міцніший`, `From loop 2 the swarm has +${B.swarm.loopExtra} spiderlings, each tougher`), // фідбек-17
        L(`На ${B.rageMin === B.rageMax ? pct(B.rageMin) : `${pct(B.rageMin)}–${pct(B.rageMax)}`}% HP — лють: атаки в ${num(B.rageSpeedMul)} раза швидші`, `At ${B.rageMin === B.rageMax ? pct(B.rageMin) : `${pct(B.rageMin)}–${pct(B.rageMax)}`}% HP — rage: attacks ${num(B.rageSpeedMul)}× faster`),
        L(`Нагорода: ${BALANCE.meta.stepsPerKill.boss} Шагів і трофей`, `Reward: ${BALANCE.meta.stepsPerKill.boss} gold and a trophy`),
        cyc(B.hp, 'boss'),
      ],
    }),
    entry({
      id: 'boss:bear',
      category: 'boss',
      name: L(`${BB.name} (міні-бос)`, `${tn(BB.name)} (mini-boss)`),
      sprite: 'bear',
      biome: 'winter',
      hp: BB.hp,
      speed: BB.jump.speed,
      desc: L('Величезний білий ведмідь. Повзає по стінах, присідає і стрибає туди, де ти стоїш, а вилетівши за край, стрибає знову з іншого боку.', 'A huge polar bear. Crawls on the walls, crouches and leaps to where you stand; flying off the edge, it leaps again from the other side.'),
      facts: [
        L(`Приходить через ${sec(BB.afterSec * 1000)} с після перемоги над босом «${B.name}», раз за кожну зиму`, `Arrives ${sec(BB.afterSec * 1000)} s after beating «${tn(B.name)}», once every winter`),
        L(`Перед стрибком присідає на ${sec(BB.jump.warnMs)} с і показує стрілку — стрибай на іншу стіну`, `Crouches for ${sec(BB.jump.warnMs)} s and shows an arrow before a leap — jump to the other wall`),
        L(`Ричить: аура з ${auraHp(BB.aura, 1, 0)} HP (на 2-му колі — ${auraHp(BB.aura, 1, 1)}) захищає його від куль ${sec(BB.aura.ms)} с або поки її не розбили; дотик до аури сповільнює`, `Roars: an aura of ${auraHp(BB.aura, 1, 0)} HP (on loop 2 — ${auraHp(BB.aura, 1, 1)}) shields it from bullets for ${sec(BB.aura.ms)} s or until broken; touching the aura slows you`),
        L(`На ${pct(BB.batsAt)}% HP прилітають ${BB.bats} миші: «${W.bat.name}»`, `At ${pct(BB.batsAt)}% HP ${BB.bats} «${tn(W.bat.name)}» arrive`),
        L(`Нагорода: ${BALANCE.meta.stepsPerKill.bear} Шагів`, `Reward: ${BALANCE.meta.stepsPerKill.bear} gold`),
        cyc(BB.hp, 'bear'),
      ],
    }),
    entry({
      id: 'boss:shkodko',
      category: 'boss',
      name: S.name,
      sprite: 'shkodko',
      biome: 'winter',
      hp: S.hp,
      speed: S.dance.p1.speed,
      desc: L('Зелений гоблін у шапці-ялинці. Танцює, кидає подарунки-бомби й льодяники, а наприкінці сідає на потяг.', 'A green goblin in a fir-tree hat. Dances, throws gift bombs and lollipops, and finally rides a train.'),
      facts: [
        L(`Приходить через ${Math.floor(S.afterSec / 60)} хв після перемоги над босом «${B.name}» (і не раніше ніж через ${BB.shkodkoGapSec} с після ведмедя)`, `Arrives ${Math.floor(S.afterSec / 60)} min after beating «${tn(B.name)}» (and at least ${BB.shkodkoGapSec} s after the bear)`),
        L('На початку кидається на тебе втричі швидше й кусає — перед ривком блимає', 'At first lunges at you three times faster and bites — blinks before a lunge'),
        L(`Подарунковий дощ: збери ${S.rush.goal} з ${S.rush.count}, поки він кидає цукерки, інакше він лікується на ${pct(S.rush.healFail)}%`, `Gift rain: catch ${S.rush.goal} of ${S.rush.count} while he throws candies, or he heals ${pct(S.rush.healFail)}%`),
        L(`Потяг-змійка з ${S.train.wagons} вагонів пірнає до тебе вздовж стіни — стрілка показує куди`, `A snake train of ${S.train.wagons} wagons dives at you along a wall — an arrow shows where`),
        L('Розбив вагони — одразу лютує: бігає по карті й кидає цукерки', 'Break the wagons and he rages at once: runs around and throws candies'),
        L(`Нагорода: ${BALANCE.meta.stepsPerKill.shkodko} Шагів і трофей`, `Reward: ${BALANCE.meta.stepsPerKill.shkodko} gold and a trophy`),
        cyc(S.hp, 'shkodko'),
      ],
    }),
    entry({
      id: 'boss:kolya',
      category: 'boss',
      name: BALANCE.kolya.name,
      sprite: 'kolya',
      biome: 'bamboo',
      hp: BALANCE.kolya.hp,
      speed: BALANCE.kolya.lunge.speed,
      desc: L('Великий рожевий слимак з ріжками-очима. Повзе змійкою, робить ривки туди, де ти стоїш, плюється слизом.', 'A big pink slug with eye stalks. Crawls in a zigzag, lunges to where you stand, spits slime.'),
      facts: [
        L(`Приходить через ${Math.floor(BALANCE.kolya.afterSec / 60)} хв після перемоги над босом «${S.name}»`, `Arrives ${Math.floor(BALANCE.kolya.afterSec / 60)} min after beating «${tn(S.name)}»`),
        L(`Перед ривком стискається на ${sec(BALANCE.kolya.lunge.warnMs)} с — стрибай на іншу стіну`, `Squeezes for ${sec(BALANCE.kolya.lunge.warnMs)} s before a lunge — jump to the other wall`),
        L(`На ${pct(BALANCE.kolya.phases.birth)}% HP народжує малих слимаків, на ${pct(BALANCE.kolya.phases.split)}% — ділиться на ${BALANCE.kolya.split.parts}`, `At ${pct(BALANCE.kolya.phases.birth)}% HP gives birth to little slugs, at ${pct(BALANCE.kolya.phases.split)}% splits into ${BALANCE.kolya.split.parts}`),
        L(`Останній уламок з'їдає рештки, лікується до ${pct(BALANCE.kolya.eat.healTo)}% і впадає в лють`, `The last piece eats the leftovers, heals to ${pct(BALANCE.kolya.eat.healTo)}% and rages`),
        L(`Нагорода: ${BALANCE.meta.stepsPerKill.kolya} Шагів і трофей`, `Reward: ${BALANCE.meta.stepsPerKill.kolya} gold and a trophy`),
        cyc(BALANCE.kolya.hp, 'kolya'),
      ],
    }),
    entry(lavaBearBoss(cyc(BALANCE.lavaBear.hp, 'lavaBear'))), // фідбек-13 — systems/CodexHell.js
    entry({
      id: 'boss:kazan',
      category: 'boss',
      name: Z.name,
      sprite: 'kazan',
      biome: 'lava',
      hp: Z.hp,
      desc: L('Живий чавунний казан з кришкою-капелюхом і вусами з пари. Висить угорі, виливає лаву на стіни, плюється магмою й кидає кришку.', 'A living cast-iron cauldron with a lid hat and a steam moustache. Hangs at the top, pours lava on the walls, spits magma and throws its lid.'),
      facts: [
        L(`Приходить через ${BALANCE.lavaBear.kazanGapSec} с після перемоги над міні-босом «${BALANCE.lavaBear.name}»`, `Arrives ${BALANCE.lavaBear.kazanGapSec} s after beating «${tn(BALANCE.lavaBear.name)}»`), // фідбек-13
        L(`Перед виливанням стіна жевріє ${sec(Z.pour.warnMs)} с — стрибай на іншу; лава ніколи не на обох стінах`, `Before a pour the wall glows for ${sec(Z.pour.warnMs)} s — jump to the other; lava is never on both walls`),
        L(`На ${pct(Z.phases.boil)}% HP закипає: ${Z.boil.bubbles} бульбашки, а сам ${sec(Z.boil.idleMs)} с стоїть і вразливий`, `At ${pct(Z.phases.boil)}% HP it boils: ${Z.boil.bubbles} bubbles, and it stands still and vulnerable for ${sec(Z.boil.idleMs)} s`),
        L(`На ${pct(Z.phases.rage)}% HP — лють: виливає по черзі на обидві стіни, між ними ${sec(Z.rage.gapMs)} с обидві вільні`, `At ${pct(Z.phases.rage)}% HP — rage: pours on both walls in turn, with ${sec(Z.rage.gapMs)} s between when both are free`),
        L('З 2-го кола після виливання на стіні лишається калюжа', 'From loop 2 a puddle stays on the wall after a pour'),
        L(`Нагорода: ${BALANCE.meta.stepsPerKill.kazan} Шагів і трофей`, `Reward: ${BALANCE.meta.stepsPerKill.kazan} gold and a trophy`),
        cyc(Z.hp, 'kazan'),
      ],
    }),
    zombieBoss(cyc(BALANCE.zombie.hp, 'zombie')), // біом 5
    entry(plaksiyBoss(cyc(BALANCE.plaksiy.hp, 'plaksiy'))), // біом 6 — systems/CodexHell.js
  ].map(withLoopAttack); // фідбек-14 4б: нова атака з 2-го кола — systems/CodexBossLoop.js
}

function zombieBoss(cycleFact) {
  const Zb = BALANCE.zombie;
  return entry({
    id: 'boss:zombie',
    category: 'boss',
    name: Zb.name,
    sprite: 'zombie',
    biome: 'grass',
    hp: Zb.hp,
    speed: Zb.speed,
    desc: L('Здоровенний мрець у латаній сорочці. Висить над тобою, гойдається й б\'є рукою по твоїй стіні.', 'A huge zombie in a patched shirt. Hangs above you, sways and slams your wall with his hand.'),
    facts: [
      L(`Приходить через ${Math.floor(Zb.afterSec / 60)} хв після перемоги над босом «${BALANCE.kazan.name}»`, `Arrives ${Math.floor(Zb.afterSec / 60)} min after beating «${tn(BALANCE.kazan.name)}»`),
      L(`Перед ударом на твоїй стіні ${sec(Zb.strike.warnMs)} с тінь — стрибай на іншу`, `Before a slam a shadow shows on your wall for ${sec(Zb.strike.warnMs)} s — jump to the other`),
      L(`На ${pct(Zb.phases.summon)}% HP кличе ${Zb.summon.count} малих мерців; з них падає гнила плоть`, `At ${pct(Zb.phases.summon)}% HP calls ${Zb.summon.count} little zombies; they drop rotten flesh`),
      L(`На ${pct(Zb.phases.hen)}% HP сідає на курку (${Zb.hen.hp} HP): поки сидить, б'єш курку, а вона ухиляється від куль`, `At ${pct(Zb.phases.hen)}% HP mounts a hen (${Zb.hen.hp} HP): while riding, you hit the hen, and she dodges bullets`),
      L(`Курку збито — мрець ×${num(Zb.after.speedMul)} швидший і б'є в ${num(Zb.after.strikeMul)} раза частіше`, `Hen down — the Giant is ×${num(Zb.after.speedMul)} faster and slams ${num(Zb.after.strikeMul)}× more often`),
      L(`Нагорода: ${BALANCE.meta.stepsPerKill.zombie} Шагів і трофей`, `Reward: ${BALANCE.meta.stepsPerKill.zombie} gold and a trophy`), // фідбек-13
      cycleFact,
    ],
  });
}

function biomes() {
  const names = (ids) => ids.map((id) => tn(ENEMIES[id]().name)).join(', ');
  return [
    entry({
      id: 'biome:cave',
      category: 'biome',
      name: BIOMES.cave,
      sprite: 'wall',
      biome: 'cave',
      desc: L(`Перший біом. Тут чекає бос «${BALANCE.boss.name}».`, `The first biome. The boss «${tn(BALANCE.boss.name)}» waits here.`),
      // патч 2026-12-21, етап Д: про подарунок — у кожному біомі; у печері їх немає (перший біом, вчимося стрибати)
      facts: [L(`Вороги: ${names(['lion', 'bat', 'plant'])}`, `Enemies: ${names(['lion', 'bat', 'plant'])}`), L('Пастки: шипи', 'Traps: spikes'), L('Подарунків немає: перші — із зими', 'No gifts here: they start in winter')],
    }),
    entry({
      id: 'biome:winter',
      category: 'biome',
      name: BIOMES.winter,
      sprite: 'wallIce',
      biome: 'winter',
      desc: L(`Настає після перемоги над босом «${BALANCE.boss.name}». Тут чекає бос «${BALANCE.shkodko.name}».`, `Comes after beating «${tn(BALANCE.boss.name)}». The boss «${tn(BALANCE.shkodko.name)}» waits here.`),
      facts: [
        L(`Вороги: ${names(['elf', 'penguin', 'snowball'])}, ${W.bat.name}; міні-бос «${BB.name}»`, `Enemies: ${names(['elf', 'penguin', 'snowball'])}, ${tn(W.bat.name)}; mini-boss «${tn(BB.name)}»`),
        L('Пастки: бурульки, льодяники', 'Traps: icicles, lollipops'),
        L(`Подарунок: випадково досвід (${winterXpPct()}% рівня), ${W.gift.stepsMin}–${W.gift.stepsMax} Шагів, щит на ${sec(W.gift.shieldMs)} с або рідко +1 життя`, `Gift: random XP (${winterXpPct()}% of a level), ${W.gift.stepsMin}–${W.gift.stepsMax} gold, a ${sec(W.gift.shieldMs)} s shield or rarely +1 life`),
        L(`Після Шкодька — ${BIOMES.bamboo}`, `After Shkodko — ${tn(BIOMES.bamboo)}`),
      ],
    }),
    entry({
      id: 'biome:bamboo',
      category: 'biome',
      name: BIOMES.bamboo,
      sprite: 'wallBamboo',
      biome: 'bamboo',
      desc: L(`Настає після перемоги над босом «${BALANCE.shkodko.name}». Тут чекає бос «${BALANCE.kolya.name}».`, `Comes after beating «${tn(BALANCE.shkodko.name)}». The boss «${tn(BALANCE.kolya.name)}» waits here.`),
      facts: [
        L(`Вороги: ${names(['ninja', 'lantern', 'bat'])}, ${BALANCE.bamboo.lion.name}`, `Enemies: ${names(['ninja', 'lantern', 'bat'])}, ${tn(BALANCE.bamboo.lion.name)}`),
        L('Пастки: бамбукові кілки, сюрикени', 'Traps: bamboo stakes, shurikens'),
        L('Туман лише на фоні', 'The fog is only in the background'),
        biomeGiftFact('bamboo'),
        L(`Після Колі — ${BIOMES.lava}`, `After Kolya — ${tn(BIOMES.lava)}`),
      ],
    }),
    entry({
      id: 'biome:lava',
      category: 'biome',
      name: BIOMES.lava,
      sprite: 'wallLava',
      biome: 'lava',
      desc: L(`Настає після перемоги над босом «${BALANCE.kolya.name}». Тут чекає бос «${BALANCE.kazan.name}».`, `Comes after beating «${tn(BALANCE.kolya.name)}». The boss «${tn(BALANCE.kazan.name)}» waits here.`),
      facts: [
        L(`Вороги: ${names(['salamander', 'spark', 'bat'])}, ${BALANCE.lava.ball.name}`, `Enemies: ${names(['salamander', 'spark', 'bat'])}, ${tn(BALANCE.lava.ball.name)}`),
        L('Пастки: базальтові кілки, лавові краплі', 'Traps: basalt spikes, lava drops'),
        L('Іскри лише на фоні', 'The sparks are only in the background'),
        biomeGiftFact('lava'),
        L(`Після Казана — ${BIOMES.grass}`, `After the Cauldron — ${tn(BIOMES.grass)}`),
      ],
    }),
    entry({
      id: 'biome:grass',
      category: 'biome',
      name: BIOMES.grass,
      sprite: 'wallGrass',
      biome: 'grass',
      desc: L(`Настає після перемоги над босом «${BALANCE.kazan.name}». Тут чекає бос «${BALANCE.zombie.name}».`, `Comes after beating «${tn(BALANCE.kazan.name)}». The boss «${tn(BALANCE.zombie.name)}» waits here.`),
      facts: [
        L(`Вороги: ${names(['hairySpider', 'archer', 'rider', 'puffball', 'norytsia'])}`, `Enemies: ${names(['hairySpider', 'archer', 'rider', 'puffball', 'norytsia'])}`),
        L('Пастки: колючі кущі', 'Traps: thorn bushes'),
        biomeGiftFact('grass'),
        L(`Сонце йде над пагорбами ${Math.round(BALANCE.grass.night.dayMs / 1000)} с, далі ніч до кінця біому (вороги видно)`, `The sun crosses the hills for ${Math.round(BALANCE.grass.night.dayMs / 1000)} s, then night until the biome ends (enemies stay visible)`),
        L(`Після Мерця — портал у ${BIOMES.hell.toLocaleLowerCase('uk')}`, `After the Giant — a portal to ${tn(BIOMES.hell)}`),
      ],
    }),
    entry(hellBiome(names, biomeGiftFact('hell'))),
  ];
}

/** Усі записи довідника в порядку категорій. */
export function buildCodex() {
  const all = [...character(), ...weapons(), ...skills(), ...loot(), ...enemies(), ...bosses(), ...biomes(), ...looks().map(entry)];
  return isEn() ? all.map((e) => ({ ...e, name: tn(e.name) })) : all; // патч 2026-12-21: назви поточною мовою (пошук і сортування теж)
}

const lower = (s) => s.toLocaleLowerCase('uk');
const BIOME_ORDER = { cave: 0, winter: 1, bamboo: 2, lava: 3, grass: 4, hell: 5 };
const sortValue = (e, key) => {
  const v = e[key];
  if (typeof v === 'string') return parseFloat(v); // «3–4» → 3
  return v;
};

/**
 * Пошук (за назвою, без регістру), фільтр за категорією ('all' — усі) і сортування.
 * Числові поля — за спаданням (найсильніші вгорі); записи без значення — у кінці. Не змінює вхід.
 */
export function queryCodex(entries, { query = '', category = 'all', sort = 'category' } = {}) {
  const q = lower(query.trim());
  const list = entries.filter((e) => (category === 'all' || e.category === category) && (!q || lower(e.name).includes(q)));
  const byName = (a, b) => a.name.localeCompare(b.name, 'uk');
  if (sort === 'category') return list; // filter вже дав новий масив у вихідному порядку
  return list.sort((a, b) => {
    if (sort === 'name') return byName(a, b);
    if (sort === 'biome') {
      const av = a.biome ? BIOME_ORDER[a.biome] : Infinity;
      const bv = b.biome ? BIOME_ORDER[b.biome] : Infinity;
      return av - bv || byName(a, b);
    }
    const av = sortValue(a, sort);
    const bv = sortValue(b, sort);
    if (av == null && bv == null) return byName(a, b);
    if (av == null) return 1;
    if (bv == null) return -1;
    return bv - av || byName(a, b);
  });
}
