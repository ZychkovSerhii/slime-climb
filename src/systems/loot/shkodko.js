// Трофеї-5: тексти нових карток Шкодька. TEXT — картка й довідник, NAMES — плашка при взятті,
// CODEX — шкода й спрайт у довіднику (null — без числа / без картинки).
import { BALANCE } from '../../config/balance.js';
import { num, pct } from './format.js';

const K = () => BALANCE.shkodkoLoot;

export const TEXT = {
  elfHelper: () => ({ title: 'Ельф-підмайстер', desc: `кидає цукерку в ворога раз на ${num(K().elfHelper.everyMs / 1000)} с\nна ${K().elfHelper.damage}; вона відскакує в сусіда` }),
  ribbon: () => ({ title: 'Стрічка-пастка', desc: `втратив життя — ${K().ribbon.bombs} бомби-подарунки\nлетять у ворогів (раз на ${num(K().ribbon.cdMs / 1000)} с)` }),
  bell: () => ({ title: 'Дзвіночок', desc: `подарунки падають на ${pct(1 - K().bell.giftEveryMul)}% частіше,\nкожен дає ще +${K().bell.extraSteps} Шаг і +${pct(K().bell.xpShare)}% рівня досвіду` }),
};
export const NAMES = { elfHelper: 'Ельф-підмайстер', ribbon: 'Стрічка-пастка', bell: 'Дзвіночок' };
export const CODEX = { elfHelper: { damage: () => K().elfHelper.damage, sprite: null }, ribbon: { damage: null, sprite: null }, bell: { damage: null, sprite: null } };
