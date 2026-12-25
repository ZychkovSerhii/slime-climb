// Довідник: пекло (біом 6) — лава, портал, сталактити, бос Плаксій і сам біом (винесено з Codex.js — стеля 650 рядків). Числа — з BALANCE.
// Свинорил і вогняний дух — у CodexEnemies.js (як решта ворогів). Записи без обгортки entry() — її додає Codex.js.
import { BALANCE } from '../config/balance.js';
import { auraHp } from './Cycle.js';
import { L, isEn, tn } from '../i18n/index.js';

const H = BALANCE.hell;
const PL = BALANCE.plaksiy;
const sec = (ms) => String(Math.round(ms / 10) / 100).replace('.', isEn() ? '.' : ',');

/** Функція, а не масив: тексти збираються поточною мовою (патч 2026-12-21). */
export const HELL_HAZARDS = () => [
  {
    id: 'enemy:lavaPulse',
    category: 'enemy',
    name: 'Лава, що пульсує',
    sprite: 'lavaPulse',
    biome: 'hell',
    desc: L('Шип пекельних стін: горб лави, що дихає. Не вбивається: перестрибни на іншу стіну.', 'A hell wall spike: a breathing hump of lava. Cannot be killed: jump to the other wall.'),
    facts: [L('Дотик — мінус 1 життя і підпал', 'Touch — minus 1 life and burning'), L(`Підпал — лише полум'я на слизаку ${sec(H.burn.burnMs)} с і червоний спалах: більше життів не знімає`, `Burning is only flames on the slime for ${sec(H.burn.burnMs)} s and a red flash: it takes no more lives`)],
  },
  {
    id: 'enemy:portal',
    category: 'enemy',
    name: 'Портал у пекло',
    sprite: 'portal',
    biome: 'grass',
    desc: L(`З'являється через ${BALANCE.portal.afterSec} с після перемоги над босом «${BALANCE.zombie.name}» посеред проходу і їде вниз. Стрибни крізь нього — білий спалах, і ти в пеклі.`, `Appears ${BALANCE.portal.afterSec} s after beating «${tn(BALANCE.zombie.name)}» in the middle of the passage and moves down. Jump through it — a white flash, and you are in hell.`),
    facts: [L(`Пролетів повз — через ${BALANCE.portal.againSec} с з'явиться новий`, `Missed it — a new one appears in ${BALANCE.portal.againSec} s`), L('Поки не ввійдеш, трава триває далі', 'Until you enter, the grass goes on'), L('Не шкодить', 'Harmless')],
  },
  {
    id: 'enemy:stalactite',
    category: 'enemy',
    name: 'Сталактит',
    sprite: 'stalactite',
    biome: 'hell',
    desc: L(`Падає зі стелі, поки «${PL.name}» кричить. Перед падінням над стіною тріскає стеля — стрибай на іншу.`, `Falls from the ceiling while «${tn(PL.name)}» screams. The ceiling cracks above the wall before it falls — jump to the other.`),
    facts: [L('Дотик — мінус 1 життя', 'Touch — minus 1 life'), L(`Від тріщини до падіння ${sec(PL.scream.warnMs)} с`, `${sec(PL.scream.warnMs)} s from the crack to the fall`), L('На обидві стіни разом не падає ніколи', 'Never falls on both walls at once')],
  },
];

/** Бос Плаксій (без обгортки entry() — її додає Codex.js). cycleFact — рядок про HP 2-го кола й швидкість. */
export function plaksiyBoss(cycleFact) {
  return {
    id: 'boss:plaksiy',
    category: 'boss',
    name: PL.name,
    sprite: 'plaksiy',
    biome: 'hell',
    hp: PL.hp,
    speed: PL.speed,
    desc: L('Білий куб-плакса з дев\'ятьма щупальцями й ріжками. Висить над тобою, плаче й ривками перелітає вбік.', 'A white crying cube with nine tentacles and little horns. Hangs above you, cries and darts to the side.'),
    facts: [
      L(`Приходить через ${Math.floor(PL.afterSec / 60)} хв після входу в пекло`, `Arrives ${Math.floor(PL.afterSec / 60)} min after entering hell`),
      L(`Перед пострілом різко кричить ${sec(PL.shot.warnMs)} с (червоні очі) — велика вогняна куля летить туди, де ти зараз; рятує стрибок`, `Shrieks for ${sec(PL.shot.warnMs)} s before a shot (red eyes) — a big fireball flies to where you are now; a jump saves you`),
      L(`На ${Math.round(PL.phases.scream * 100)}% HP кричить ${Math.round(PL.scream.ms / 1000)} с: невразливий, зі стелі падає каміння`, `At ${Math.round(PL.phases.scream * 100)}% HP screams for ${Math.round(PL.scream.ms / 1000)} s: invulnerable, rocks fall from the ceiling`),
      L('Після крику лютує: стріляє частіше й літає швидше', 'After the scream he rages: shoots more often and flies faster'),
      L('З 2-го кола за кожною кулею — друга', 'From loop 2 each fireball is followed by a second'),
      L(`Нагорода: ${BALANCE.meta.stepsPerKill.plaksiy} Кроків і трофей`, `Reward: ${BALANCE.meta.stepsPerKill.plaksiy} gold and a trophy`),
      cycleFact,
    ],
  };
}

/** Запис біому; names(ids) — імена ворогів з довідника, giftFact — рядок про подарунок біому. */
export function hellBiome(names, giftFact) {
  return {
    id: 'biome:hell',
    category: 'biome',
    name: 'Пекло',
    sprite: 'wallHell',
    biome: 'hell',
    desc: L(`Сюди веде портал після боса «${BALANCE.zombie.name}». Брудно-червоний пористий камінь, лава замість шипів.`, `The portal after «${tn(BALANCE.zombie.name)}» leads here. Dirty-red porous stone, lava instead of spikes.`),
    facts: [
      L(`Вороги: ${names(['pigZombie', 'fireSpirit', 'kiptyukh'])}`, `Enemies: ${names(['pigZombie', 'fireSpirit', 'kiptyukh'])}`),
      L('Пастки: лава, що пульсує (підпалює); у бою з босом — сталактити', 'Traps: pulsing lava (sets you on fire); stalactites in the boss fight'),
      giftFact,
      L(`Бос: «${PL.name}». Після нього — знову печера, але важча (наступне коло)`, `Boss: «${tn(PL.name)}». After him — the cave again, but harder (the next loop)`),
    ],
  };
}

/** Вулканічний ведмідь (фідбек-13) — міні-бос лави, копія білого ведмедя. */
export function lavaBearBoss(cycleFact) {
  const LB = BALANCE.lavaBear;
  const BB = BALANCE.bearBoss;
  return {
    id: 'boss:lavaBear',
    category: 'boss',
    name: L(`${LB.name} (міні-бос)`, `${tn(LB.name)} (mini-boss)`),
    sprite: 'lavaBear',
    biome: 'lava',
    hp: LB.hp,
    speed: BB.jump.speed,
    desc: L(`Лавовий родич міні-боса «${BB.name}» у кам'яній шкурі. Б'ється так само: повзає по стінах, присідає й стрибає туди, де ти стоїш.`, `A lava cousin of «${tn(BB.name)}» in a stone hide. Fights the same: crawls on the walls, crouches and leaps to where you stand.`),
    facts: [
      L(`Приходить через ${LB.afterSec} с після перемоги над босом «${BALANCE.kolya.name}»; через ${LB.kazanGapSec} с після нього — «${BALANCE.kazan.name}»`, `Arrives ${LB.afterSec} s after beating «${tn(BALANCE.kolya.name)}»; ${LB.kazanGapSec} s after it — «${tn(BALANCE.kazan.name)}»`),
      L(`Перед стрибком присідає на ${sec(BB.jump.warnMs)} с і показує стрілку — стрибай на іншу стіну`, `Crouches for ${sec(BB.jump.warnMs)} s and shows an arrow before a leap — jump to the other wall`),
      L(`Ричить: аура з ${auraHp(LB.aura, 3, 0)} HP (на 2-му колі — ${auraHp(LB.aura, 3, 1)}) захищає його ${sec(LB.aura.ms)} с або поки її не розбили; дотик до аури сповільнює`, `Roars: an aura of ${auraHp(LB.aura, 3, 0)} HP (on loop 2 — ${auraHp(LB.aura, 3, 1)}) shields it for ${sec(LB.aura.ms)} s or until broken; touching the aura slows you`),
      L(`На ${Math.round(BB.batsAt * 100)}% HP прилітають ${BB.bats} миші: «${BALANCE.lava.bat.name}»`, `At ${Math.round(BB.batsAt * 100)}% HP ${BB.bats} «${tn(BALANCE.lava.bat.name)}» arrive`),
      L(`Нагорода: ${BALANCE.meta.stepsPerKill.lavaBear} Кроків, без трофея`, `Reward: ${BALANCE.meta.stepsPerKill.lavaBear} gold, no trophy`),
      cycleFact,
    ],
  };
}
