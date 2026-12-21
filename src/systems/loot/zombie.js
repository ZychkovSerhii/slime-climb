// Трофеї-5: тексти нових карток Мерця-Велетня (TEXT, NAMES, CODEX — як у loot/shkodko.js).
import { BALANCE } from '../../config/balance.js';
import { num, pct } from './format.js';

const K = () => BALANCE.zombieLoot;

export const TEXT = {
  // патч 2026-12-21: «Останній шанс» (було «Друге серце», раз за забіг)
  secondHeart: () => ({ title: 'Останній шанс', desc: `раз за біом смертельний удар\nлишає 1 життя і ${num(K().secondHeart.invulnMs / 1000)} с щита` }),
  rot: () => ({ title: 'Гниль', desc: `влучений ворог ${num(K().rot.durationMs / 1000)} с отримує\n+${pct(K().rot.mul - 1)}% шкоди (бос +${pct(K().rot.bossMul - 1)}%)` }),
  stench: () => ({ title: 'Сморід', desc: `аура довкола тебе:\n${num(K().stench.damage / (K().stench.tickMs / 1000))} шкоди/с усім поруч` }),
  boneArmor: () => ({ title: 'Кістяний панцир', desc: `+${K().boneArmor.maxLives} серце понад стелю\nі +${K().boneArmor.heal} життя` }),
};
export const NAMES = { secondHeart: 'Останній шанс', rot: 'Гниль', stench: 'Сморід', boneArmor: 'Кістяний панцир' };
export const CODEX = { secondHeart: { damage: null, sprite: null }, rot: { damage: null, sprite: null }, stench: { damage: () => K().stench.damage, sprite: null }, boneArmor: { damage: null, sprite: null } };
