// Трофеї-5: тексти нових карток Казана (TEXT, NAMES, CODEX — як у loot/shkodko.js).
import { BALANCE } from '../../config/balance.js';
import { num } from './format.js';

const K = () => BALANCE.kazanLoot;

export const TEXT = {
  steam: () => ({ title: 'Пара з казана', desc: `раз на ${num(K().steam.everyMs / 1000)} с хмара пари довкола\nб'є всіх поруч на ${K().steam.damage}` }),
  ember: () => ({ title: 'Жаринки', desc: `убитий ворог бризкає магмою:\n${K().ember.damage} шкоди сусідам` }),
  borscht: () => ({ title: 'Борщ з казана', desc: `+${K().borscht.heal} життя зараз\nі після кожного вбитого боса` }),
};
export const NAMES = { steam: 'Пара з казана', ember: 'Жаринки', borscht: 'Борщ з казана' };
export const CODEX = { steam: { damage: () => K().steam.damage, sprite: null }, ember: { damage: () => K().ember.damage, sprite: null }, borscht: { damage: null, sprite: null } };
