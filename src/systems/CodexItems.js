// Предмети для довідника: сердечко, гаряче джерело, подарунки біомів. Числа — з BALANCE.
import { BALANCE } from '../config/balance.js';

const pct = (x) => Math.round(x * 100);

/** Сердечко (етап 10, §10.5): +1 життя на стіні. */
function heartEntry() {
  const H = BALANCE.heart;
  return {
    id: 'heart',
    category: 'character',
    name: 'Сердечко',
    sprite: 'heart',
    desc: 'З\'являється на одній зі стін і їде разом з нею. Торкнися — +1 життя.',
    facts: [
      `З ${H.firstSec}-ї секунди гри, далі раз на ${H.minSec}–${H.maxSec} с`,
      'Коли життя повні — не з\'являється',
      'У бою з босом — щонайбільше одне',
      'Поруч на стіні шипів не буває',
    ],
  };
}

/** Гаряче джерело (фідбек-9, systems/HotSpring.js; у довіднику — фідбек-14 Б3). */
function hotSpringEntry() {
  const H = BALANCE.hotSpring;
  return {
    id: 'hotSpring',
    category: 'character',
    name: 'Гаряче джерело',
    sprite: 'hotSpring',
    desc: 'Чаша з гарячою водою на стіні. Торкнися — життя відновлюються до повних. Один раз, потім джерело висихає.',
    facts: [
      `Після першої перемоги над павучихою: шанс ${pct(H.chance)}% за хвилину, може з'явитися будь-якої секунди`,
      `Кожна хвилина без джерела додає ${pct(H.chanceStep)}% шансу; після появи — знову ${pct(H.chance)}%`,
      'Не з\'являється в бою з босом',
      'З повними життями нічого не дає — і лишається на стіні',
    ],
  };
}

const BIOME_NAMES = { bamboo: 'Туманний бамбук', lava: 'Лавові надра', grass: "Трав'яні пагорби", hell: 'Пекло' };

/** Подарунок біому (фідбек-14 етап 3, BALANCE.biomeGift): аналог зимового подарунка, без Шагів. */
function biomeGiftEntry(biome) {
  return () => {
    const B = BALANCE.biomeGift;
    const G = BALANCE.winter.gift;
    const kind = B.kinds[biome];
    const w = B.weights;
    const total = w.xp + w.shield + w.life;
    return {
      id: `gift:${biome}`,
      category: 'character',
      name: kind.name,
      sprite: kind.sprite,
      biome,
      desc: `Подарунок біому «${BIOME_NAMES[biome]}». Летить посеред проходу — торкнися в стрибку.`,
      facts: [
        `Досвід (${pct(G.xpShare)}% рівня) — ${pct(w.xp / total)}%, щит на ${G.shieldMs / 1000} с — ${pct(w.shield / total)}%, +1 життя — ${pct(w.life / total)}%`,
        'З повними життями замість життя — досвід або щит',
        `Приблизно раз на ${Math.round(B.everyMs / 1000)} с; у бою з босом немає`,
      ],
    };
  };
}

/** Записи категорії «Персонаж» після слизака, у порядку показу. */
export const WALL_ITEMS = [heartEntry, hotSpringEntry, ...Object.keys(BIOME_NAMES).map(biomeGiftEntry)];
