// Предмети для довідника: сердечко, гаряче джерело, подарунки біомів. Числа — з BALANCE.
import { BALANCE } from '../config/balance.js';
import { L, isEn, tn } from '../i18n/index.js';

const pct = (x) => Math.round(x * 100);

/** Сердечко (етап 10, §10.5): +1 життя на стіні. */
function heartEntry() {
  const H = BALANCE.heart;
  return {
    id: 'heart',
    category: 'character',
    name: 'Сердечко',
    sprite: 'heart',
    desc: L('З\'являється на одній зі стін і їде разом з нею. Торкнися — +1 життя.', 'Appears on one of the walls and moves with it. Touch it — +1 life.'),
    facts: [
      L(`З ${H.firstSec}-ї секунди гри, далі раз на ${H.minSec}–${H.maxSec} с`, `From second ${H.firstSec} of the game, then every ${H.minSec}–${H.maxSec} s`),
      L('Коли життя повні — не з\'являється', 'Does not appear when your lives are full'),
      L('У бою з босом — щонайбільше одне', 'At most one during a boss fight'),
      L('Поруч на стіні шипів не буває', 'No spikes next to it on the wall'),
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
    desc: L('Чаша з гарячою водою на стіні. Торкнися — життя відновлюються до повних. Один раз, потім джерело висихає.', 'A bowl of hot water on the wall. Touch it — lives refill to full. Once, then the spring dries up.'),
    facts: [
      L(`Після першої перемоги над павучихою: шанс ${pct(H.chance)}% за хвилину, може з'явитися будь-якої секунди`, `After the first spider win: ${pct(H.chance)}% chance per minute, it can appear at any second`),
      L(`Кожна хвилина без джерела додає ${pct(H.chanceStep)}% шансу; після появи — знову ${pct(H.chance)}%`, `Each minute without a spring adds ${pct(H.chanceStep)}% chance; after one appears — back to ${pct(H.chance)}%`),
      L('Не з\'являється в бою з босом', 'Does not appear during a boss fight'),
      L('З повними життями нічого не дає — і лишається на стіні', 'Gives nothing with full lives — and stays on the wall'),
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
      desc: L(`Подарунок біому «${BIOME_NAMES[biome]}». Летить посеред проходу — торкнися в стрибку.`, `The gift of the «${tn(BIOME_NAMES[biome])}» biome. Flies in the middle of the passage — touch it mid-jump.`),
      facts: [
        L(`Досвід (${pct(G.xpShare)}% рівня) — ${pct(w.xp / total)}%, щит на ${G.shieldMs / 1000} с — ${pct(w.shield / total)}%, +1 життя — ${pct(w.life / total)}%`, `XP (${pct(G.xpShare)}% of a level) — ${pct(w.xp / total)}%, a ${G.shieldMs / 1000} s shield — ${pct(w.shield / total)}%, +1 life — ${pct(w.life / total)}%`),
        L('З повними життями замість життя — досвід або щит', 'With full lives, XP or a shield instead of a life'),
        L(`Приблизно раз на ${Math.round(B.everyMs / 1000)} с; у бою з босом немає`, `About every ${Math.round(B.everyMs / 1000)} s; none in boss fights`),
      ],
    };
  };
}

/** Скільки % рівня дає зимовий подарунок з досвідом — рядком з комою чи крапкою за мовою. */
export function winterXpPct() {
  const G = BALANCE.winter.gift;
  return G.xpRange.map((x) => String(Math.round(x * 1000) / 10).replace('.', isEn() ? '.' : ',')).join('–');
}

/** Зимовий подарунок (фідбек-3; патч 2026-12-21, етап Д — свій запис, як у подарунків інших біомів). Єдиний дає Шаги. */
function winterGiftEntry() {
  const G = BALANCE.winter.gift;
  const w = G.weights;
  const total = w.xp + w.steps + w.shield + w.life;
  const xpPct = winterXpPct();
  return {
    id: 'gift:winter',
    category: 'character',
    name: 'Подарунок',
    sprite: 'gift',
    biome: 'winter',
    desc: L('Подарунок біому «Зима». Летить посеред проходу — торкнися в стрибку. Єдиний подарунок, що дає Шаги.', 'The gift of the «Winter» biome. Flies in the middle of the passage — touch it mid-jump. The only gift that gives gold.'),
    facts: [
      L(
        `Досвід (${xpPct}% рівня) — ${pct(w.xp / total)}%, ${G.stepsMin}–${G.stepsMax} Шагів — ${pct(w.steps / total)}%, щит на ${G.shieldMs / 1000} с — ${pct(w.shield / total)}%, +1 життя — ${pct(w.life / total)}%`,
        `XP (${xpPct}% of a level) — ${pct(w.xp / total)}%, ${G.stepsMin}–${G.stepsMax} gold — ${pct(w.steps / total)}%, a ${G.shieldMs / 1000} s shield — ${pct(w.shield / total)}%, +1 life — ${pct(w.life / total)}%`,
      ),
      L('З повними життями замість життя — інший бонус', 'With full lives, another bonus instead of a life'),
      L(`Приблизно раз на ${Math.round(G.everyMs / 1000)} с; у бою з босом немає`, `About every ${Math.round(G.everyMs / 1000)} s; none in boss fights`),
    ],
  };
}

/** Записи категорії «Персонаж» після слизака, у порядку показу: подарунки — за порядком біомів. */
export const WALL_ITEMS = [heartEntry, hotSpringEntry, winterGiftEntry, ...Object.keys(BIOME_NAMES).map(biomeGiftEntry)];
