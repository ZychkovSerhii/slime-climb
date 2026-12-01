// Предмети на стінах для довідника (винесено з Codex.js — стеля 650 рядків, tests/size.test.js). Числа — з BALANCE.
import { BALANCE } from '../config/balance.js';

const pct = (x) => Math.round(x * 100);

/** Гаряче джерело (фідбек-9, systems/HotSpring.js) — запис для категорії «Персонаж» поруч із сердечком. */
export function hotSpringEntry() {
  const H = BALANCE.hotSpring;
  return {
    id: 'hotSpring',
    category: 'character',
    name: 'Гаряче джерело',
    sprite: 'hotSpring',
    desc: 'Чаша з гарячою водою на стіні. Торкнися — життя відновлюються до повних. Один раз, потім джерело висихає.',
    facts: [
      `Після першої перемоги над павучихою: раз на ${H.everySec} с шанс ${pct(H.chance)}%`,
      `Кожна хвилина без джерела додає ${pct(H.chanceStep)}% шансу; після появи — знову ${pct(H.chance)}%`,
      'Не з\'являється в бою з босом',
      'З повними життями нічого не дає — і лишається на стіні',
    ],
  };
}
