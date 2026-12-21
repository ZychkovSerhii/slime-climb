// Трофеї-5: тексти нових карток Колі (TEXT, NAMES, CODEX — як у loot/shkodko.js).
import { BALANCE } from '../../config/balance.js';
import { num, pct } from './format.js';

const K = () => BALANCE.kolyaLoot;

export const TEXT = {
  // патч 2026-12-21: «Голодний Коля» (було «Мушля Колі» — ловила лише снаряд)
  shell: () => ({ title: 'Голодний Коля', desc: `з'їдає моба чи снаряд, що мав тебе вдарити:\nбез втрати життя, раз на ${num(K().shell.rechargeMs / 1000)} с (боса й шипи — ні)` }),
  spear: () => ({ title: 'Бамбуковий спис', desc: `раз на ${num(K().spear.everyMs / 1000)} с летить угору\nкрізь усіх ворогів на ${K().spear.damage}` }),
  hatch: () => ({ title: 'Виводок', desc: `з ${pct(K().hatch.chance)}% убитих ворогів вилуплюється\nличинка й кусає сусіда на ${K().hatch.damage}` }),
};
export const NAMES = { shell: 'Голодний Коля', spear: 'Бамбуковий спис', hatch: 'Виводок' };
export const CODEX = { shell: { damage: null, sprite: null }, spear: { damage: () => K().spear.damage, sprite: null }, hatch: { damage: () => K().hatch.damage, sprite: 'larva' } };
