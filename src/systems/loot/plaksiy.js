// Трофеї-5: тексти карток Плаксія (TEXT, NAMES, CODEX — як у loot/shkodko.js).
import { BALANCE } from '../../config/balance.js';
import { num, pct } from './format.js';

const K = () => BALANCE.plaksiyLoot;

export const TEXT = {
  tearfall: () => ({ title: 'Сльозопад', desc: `раз на ${num(K().tearfall.everyMs / 1000)} с ${K().tearfall.count} сліз падають\nна ворогів, по ${K().tearfall.damage} кожна` }),
  crown: () => ({ title: 'Корона Плаксія', desc: `раз на ${num(K().crown.everyMs / 1000)} с кільце з ${K().crown.count}\nвогняних куль на ${K().crown.damage}` }),
  mercy: () => ({ title: 'Милосердя', desc: `добиває ворога, якому лишилось\n< ${pct(K().mercy.hpFrac)}% HP (боса — < ${pct(K().mercy.bossHpFrac)}%)` }),
  pity: () => ({ title: 'Плаксива вдячність', desc: `+${pct(K().pity.xpMul - 1)}% досвіду з усього;\nна скіні — сльоза біля ока` }),
  hanky: () => ({ title: 'Хусточка', desc: `на останніх ${K().hanky.lastLives} життях\nтвоя шкода +${pct(K().hanky.damageMul - 1)}%` }),
};
export const NAMES = { tearfall: 'Сльозопад', crown: 'Корона Плаксія', mercy: 'Милосердя', pity: 'Плаксива вдячність', hanky: 'Хусточка' };
export const CODEX = {
  tearfall: { damage: () => K().tearfall.damage, sprite: 'slimeSpit' }, crown: { damage: () => K().crown.damage, sprite: 'hellBall' },
  mercy: { damage: null, sprite: null }, pity: { damage: null, sprite: null }, hanky: { damage: null, sprite: null },
};
