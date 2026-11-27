// Довідник: пекло (біом 6) — лава, портал і сам біом (винесено з Codex.js — стеля 650 рядків). Числа — з BALANCE.
// Свинорил і вогняний дух — у CodexEnemies.js (як решта ворогів). Записи без обгортки entry() — її додає Codex.js.
import { BALANCE } from '../config/balance.js';

const H = BALANCE.hell;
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
];

/** Запис біому; names(ids) — імена ворогів з довідника. */
export function hellBiome(names) {
  return {
    id: 'biome:hell',
    category: 'biome',
    name: 'Пекло',
    sprite: 'wallHell',
    biome: 'hell',
    desc: `Сюди веде портал після «${BALANCE.zombie.name}». Брудно-червоний пористий камінь, лава замість шипів.`,
    facts: [
      `Вороги: ${names(['pigZombie', 'fireSpirit'])}`,
      'Пастки: лава, що пульсує (підпалює)',
      `Поки без боса: через ${Math.round(H.durationSec / 60)} хв — знову печера, але важча (наступне коло)`,
    ],
  };
}
