// Довідник: пекло (біом 6) — лава, портал, сталактити, бос Плаксій і сам біом (винесено з Codex.js — стеля 650 рядків). Числа — з BALANCE.
// Свинорил і вогняний дух — у CodexEnemies.js (як решта ворогів). Записи без обгортки entry() — її додає Codex.js.
import { BALANCE } from '../config/balance.js';
import { auraHp } from './Cycle.js';

const H = BALANCE.hell;
const PL = BALANCE.plaksiy;
const sec = (ms) => String(Math.round(ms / 10) / 100).replace('.', ',');

export const HELL_HAZARDS = [
  {
    id: 'enemy:lavaPulse',
    category: 'enemy',
    name: 'Лава, що пульсує',
    sprite: 'lavaPulse',
    biome: 'hell',
    desc: 'Шип пекельних стін: горб лави, що дихає. Не вбивається: перестрибни на іншу стіну.',
    facts: ['Дотик — мінус 1 життя і підпал', `Підпал — лише полум'я на слизаку ${sec(H.burn.burnMs)} с і червоний спалах: більше життів не знімає`],
  },
  {
    id: 'enemy:portal',
    category: 'enemy',
    name: 'Портал у пекло',
    sprite: 'portal',
    biome: 'grass',
    desc: `З'являється через ${BALANCE.portal.afterSec} с після перемоги над «${BALANCE.zombie.name}» посеред проходу і їде вниз. Стрибни крізь нього — білий спалах, і ти в пеклі.`,
    facts: [`Пролетів повз — через ${BALANCE.portal.againSec} с з'явиться новий`, 'Поки не ввійдеш, трава триває далі', 'Не шкодить'],
  },
  {
    id: 'enemy:stalactite',
    category: 'enemy',
    name: 'Сталактит',
    sprite: 'stalactite',
    biome: 'hell',
    desc: `Падає зі стелі, поки «${PL.name}» кричить. Перед падінням над стіною тріскає стеля — стрибай на іншу.`,
    facts: ['Дотик — мінус 1 життя', `Від тріщини до падіння ${sec(PL.scream.warnMs)} с`, 'На обидві стіни разом не падає ніколи'],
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
    desc: 'Білий куб-плакса з дев\'ятьма щупальцями й ріжками. Висить над тобою, плаче й ривками перелітає вбік.',
    facts: [
      `Приходить через ${Math.floor(PL.afterSec / 60)} хв після входу в пекло`,
      `Перед пострілом різко кричить ${sec(PL.shot.warnMs)} с (червоні очі) — велика вогняна куля летить туди, де ти зараз; рятує стрибок`,
      `На ${Math.round(PL.phases.scream * 100)}% HP кричить ${Math.round(PL.scream.ms / 1000)} с: невразливий, зі стелі падає каміння`,
      'Після крику лютує: стріляє частіше й літає швидше',
      'З 2-го кола за кожною кулею — друга',
      `Нагорода: ${BALANCE.meta.stepsPerKill.plaksiy} Шагів, без трофея`,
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
    desc: `Сюди веде портал після «${BALANCE.zombie.name}». Брудно-червоний пористий камінь, лава замість шипів.`,
    facts: [
      `Вороги: ${names(['pigZombie', 'fireSpirit', 'kiptyukh'])}`,
      'Пастки: лава, що пульсує (підпалює); у бою з босом — сталактити',
      giftFact,
      `Бос: «${PL.name}». Після нього — знову печера, але важча (наступне коло)`,
    ],
  };
}

/** Вулканічний ведмідь (фідбек-13) — міні-бос лави, копія білого ведмедя. */
export function lavaBearBoss(cycleFact) {
  const L = BALANCE.lavaBear;
  const BB = BALANCE.bearBoss;
  return {
    id: 'boss:lavaBear',
    category: 'boss',
    name: `${L.name} (міні-бос)`,
    sprite: 'lavaBear',
    biome: 'lava',
    hp: L.hp,
    speed: BB.jump.speed,
    desc: `Лавовий родич «${BB.name}» у кам'яній шкурі. Б'ється так само: повзає по стінах, присідає й стрибає туди, де ти стоїш.`,
    facts: [
      `Приходить через ${L.afterSec} с після перемоги над «${BALANCE.kolya.name}»; через ${L.kazanGapSec} с після нього — «${BALANCE.kazan.name}»`,
      `Перед стрибком присідає на ${sec(BB.jump.warnMs)} с і показує стрілку — стрибай на іншу стіну`,
      `Ричить: аура з ${auraHp(L.aura, 3, 0)} HP (на 2-му колі — ${auraHp(L.aura, 3, 1)}) захищає його ${sec(L.aura.ms)} с або поки її не розбили; дотик до аури сповільнює`,
      `На ${Math.round(BB.batsAt * 100)}% HP прилітають ${BB.bats} «${BALANCE.lava.bat.name}»`,
      `Нагорода: ${BALANCE.meta.stepsPerKill.lavaBear} Шагів, без трофея`,
      cycleFact,
    ],
  };
}
