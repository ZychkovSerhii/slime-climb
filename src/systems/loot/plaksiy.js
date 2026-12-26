// Трофеї-5: тексти карток Плаксія (TEXT, NAMES, CODEX — як у loot/shkodko.js).
import { BALANCE } from '../../config/balance.js';
import { L, num, pct } from './format.js';

const K = () => BALANCE.plaksiyLoot;

export const TEXT = {
  tearfall: () => ({ title: 'Сльозопад', desc: L(`раз на ${num(K().tearfall.everyMs / 1000)} с ${K().tearfall.count} сліз падають\nна ворогів, по ${K().tearfall.damage} кожна`, `every ${num(K().tearfall.everyMs / 1000)} s ${K().tearfall.count} tears fall\non enemies, ${K().tearfall.damage} each`) }),
  crown: () => ({ title: 'Корона Плаксія', desc: L(`раз на ${num(K().crown.everyMs / 1000)} с кільце з ${K().crown.count}\nвогняних куль, шкода ${K().crown.damage}`, `every ${num(K().crown.everyMs / 1000)} s a ring of ${K().crown.count}\nfireballs for ${K().crown.damage}`) }),
  mercy: () => ({ title: 'Милосердя', desc: L(`добиває ворога, якому лишилось\n< ${pct(K().mercy.hpFrac)}% HP (боса — < ${pct(K().mercy.bossHpFrac)}%)`, `finishes off an enemy with\n< ${pct(K().mercy.hpFrac)}% HP left (a boss < ${pct(K().mercy.bossHpFrac)}%)`) }),
  pity: () => ({ title: 'Плаксива вдячність', desc: L(`+${pct(K().pity.xpMul - 1)}% досвіду з усього;\nна скіні — сльоза біля ока`, `+${pct(K().pity.xpMul - 1)}% XP from everything;\na tear by your eye on the skin`) }),
  hanky: () => ({ title: 'Хусточка', desc: L(`на ${K().hanky.lastLives} життях твоя шкода +${pct(K().hanky.damageMul - 1)}%,\nна останньому — +${pct(K().hanky.lastMul - 1)}%`, `at ${K().hanky.lastLives} lives your damage is +${pct(K().hanky.damageMul - 1)}%,\non the last one +${pct(K().hanky.lastMul - 1)}%`) }),
};
export const NAMES = { tearfall: 'Сльозопад', crown: 'Корона Плаксія', mercy: 'Милосердя', pity: 'Плаксива вдячність', hanky: 'Хусточка' };
export const CODEX = {
  tearfall: { damage: () => K().tearfall.damage, sprite: 'slimeSpit' }, crown: { damage: () => K().crown.damage, sprite: 'hellBall' },
  mercy: { damage: null, sprite: null }, pity: { damage: null, sprite: null }, hanky: { damage: null, sprite: null },
};
