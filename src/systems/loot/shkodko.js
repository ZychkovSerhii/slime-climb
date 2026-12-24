// Трофеї-5: тексти нових карток Шкодька. TEXT — картка й довідник, NAMES — плашка при взятті,
// CODEX — шкода й спрайт у довіднику (null — без числа / без картинки).
import { BALANCE } from '../../config/balance.js';
import { L, num, pct } from './format.js';

const K = () => BALANCE.shkodkoLoot;

export const TEXT = {
  elfHelper: () => ({ title: 'Ельф-підмайстер', desc: L(`кидає цукерку в ворога раз на ${num(K().elfHelper.everyMs / 1000)} с,\nшкода ${K().elfHelper.damage}; вона відскакує в сусіда`, `throws a candy at an enemy every ${num(K().elfHelper.everyMs / 1000)} s\nfor ${K().elfHelper.damage}; it bounces to a neighbour`) }),
  ribbon: () => ({ title: 'Стрічка-пастка', desc: L(`втратив життя — ${K().ribbon.bombs} бомби-подарунки\nлетять у ворогів (раз на ${num(K().ribbon.cdMs / 1000)} с)`, `lose a life — ${K().ribbon.bombs} gift bombs\nfly at enemies (every ${num(K().ribbon.cdMs / 1000)} s)`) }),
  bell: () => ({ title: 'Дзвіночок', desc: L(`подарунки падають на ${pct(1 - K().bell.giftEveryMul)}% частіше,\nкожен дає ще +${K().bell.extraSteps} Крок і +${pct(K().bell.xpShare)}% рівня досвіду`, `gifts drop ${pct(1 - K().bell.giftEveryMul)}% more often,\neach gives +${K().bell.extraSteps} gold and +${pct(K().bell.xpShare)}% of a level in XP`) }),
};
export const NAMES = { elfHelper: 'Ельф-підмайстер', ribbon: 'Стрічка-пастка', bell: 'Дзвіночок' };
export const CODEX = { elfHelper: { damage: () => K().elfHelper.damage, sprite: null }, ribbon: { damage: null, sprite: null }, bell: { damage: null, sprite: null } };
