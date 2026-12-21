// Трофеї-5: тексти нових карток Мерця-Велетня (TEXT, NAMES, CODEX — як у loot/shkodko.js).
import { BALANCE } from '../../config/balance.js';
import { L, num, pct } from './format.js';

const K = () => BALANCE.zombieLoot;

export const TEXT = {
  // патч 2026-12-21: «Останній шанс» (було «Друге серце», раз за забіг)
  secondHeart: () => ({ title: 'Останній шанс', desc: L(`раз за біом смертельний удар\nлишає 1 життя і ${num(K().secondHeart.invulnMs / 1000)} с щита`, `once per biome a fatal hit\nleaves 1 life and a ${num(K().secondHeart.invulnMs / 1000)} s shield`) }),
  rot: () => ({ title: 'Гниль', desc: L(`влучений ворог ${num(K().rot.durationMs / 1000)} с отримує\n+${pct(K().rot.mul - 1)}% шкоди (бос +${pct(K().rot.bossMul - 1)}%)`, `a hit enemy takes +${pct(K().rot.mul - 1)}% damage\nfor ${num(K().rot.durationMs / 1000)} s (a boss +${pct(K().rot.bossMul - 1)}%)`) }),
  stench: () => ({ title: 'Сморід', desc: L(`аура довкола тебе:\n${num(K().stench.damage / (K().stench.tickMs / 1000))} шкоди/с усім поруч`, `an aura around you:\n${num(K().stench.damage / (K().stench.tickMs / 1000))} damage/s to everyone close`) }),
  boneArmor: () => ({ title: 'Кістяний панцир', desc: L(`+${K().boneArmor.maxLives} серце понад стелю\nі +${K().boneArmor.heal} життя`, `+${K().boneArmor.maxLives} heart above the cap\nand +${K().boneArmor.heal} life`) }),
};
export const NAMES = { secondHeart: 'Останній шанс', rot: 'Гниль', stench: 'Сморід', boneArmor: 'Кістяний панцир' };
export const CODEX = { secondHeart: { damage: null, sprite: null }, rot: { damage: null, sprite: null }, stench: { damage: () => K().stench.damage, sprite: null }, boneArmor: { damage: null, sprite: null } };
