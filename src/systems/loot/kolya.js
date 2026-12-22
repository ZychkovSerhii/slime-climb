// Трофеї-5: тексти нових карток Колі (TEXT, NAMES, CODEX — як у loot/shkodko.js).
import { BALANCE } from '../../config/balance.js';
import { L, num, pct } from './format.js';

const K = () => BALANCE.kolyaLoot;

export const TEXT = {
  // патч 2026-12-21: «Голодний Коля» (було «Мушля Колі» — ловила лише снаряд)
  shell: () => ({ title: 'Голодний Коля', desc: L(`з'їдає моба чи снаряд, що мав тебе вдарити:\nбез втрати життя, раз на ${num(K().shell.rechargeMs / 1000)} с (боса й шипи — ні)`, `eats a mob or projectile that was about to hit you:\nno life lost, every ${num(K().shell.rechargeMs / 1000)} s (not bosses or spikes)`) }),
  spear: () => ({ title: 'Бамбуковий спис', desc: L(`раз на ${num(K().spear.everyMs / 1000)} с летить угору\nкрізь усіх ворогів, шкода ${K().spear.damage}`, `every ${num(K().spear.everyMs / 1000)} s flies up\nthrough all enemies for ${K().spear.damage}`) }),
  hatch: () => ({ title: 'Виводок', desc: L(`з ${pct(K().hatch.chance)}% убитих ворогів вилуплюється\nличинка й кусає сусіда на ${K().hatch.damage}`, `${pct(K().hatch.chance)}% of killed enemies hatch a larva\nthat bites a neighbour for ${K().hatch.damage}`) }),
};
export const NAMES = { shell: 'Голодний Коля', spear: 'Бамбуковий спис', hatch: 'Виводок' };
export const CODEX = { shell: { damage: null, sprite: null }, spear: { damage: () => K().spear.damage, sprite: null }, hatch: { damage: () => K().hatch.damage, sprite: 'larva' } };
