// Трофеї-5: тексти нових карток Казана (TEXT, NAMES, CODEX — як у loot/shkodko.js).
import { BALANCE } from '../../config/balance.js';
import { L, num } from './format.js';

const K = () => BALANCE.kazanLoot;

export const TEXT = {
  steam: () => ({ title: 'Пара з казана', desc: L(`раз на ${num(K().steam.everyMs / 1000)} с хмара пари довкола\nб'є всіх поруч на ${K().steam.damage}`, `every ${num(K().steam.everyMs / 1000)} s a cloud of steam\nhits everyone close for ${K().steam.damage}`) }),
  ember: () => ({ title: 'Жаринки', desc: L(`убитий ворог бризкає магмою:\n${K().ember.damage} шкоди сусідам`, `a killed enemy splashes magma:\n${K().ember.damage} damage to neighbours`) }),
  borscht: () => ({ title: 'Борщ з казана', desc: L(`+${K().borscht.heal} життя зараз;\nкожен убитий бос — усі втрачені життя`, `+${K().borscht.heal} life now;\nevery boss kill restores all lost lives`) }),
};
export const NAMES = { steam: 'Пара з казана', ember: 'Жаринки', borscht: 'Борщ з казана' };
export const CODEX = { steam: { damage: () => K().steam.damage, sprite: null }, ember: { damage: () => K().ember.damage, sprite: null }, borscht: { damage: null, sprite: null } };
