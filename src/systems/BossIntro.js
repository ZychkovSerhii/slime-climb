// Представлення босів (етап 9, §9.3): що показати і коли закривати. Без Phaser.
import { BALANCE } from '../config/balance.js';
import { L, tn } from '../i18n/index.js';

const I = BALANCE.bossIntro;

// sprite — ключ спрайта, frame — індекс кадру в стрічці (бойова поза), scale — розмір на екрані
const INFO = {
  spider: { name: BALANCE.boss.name, sprite: 'spider', frame: 0, scale: 2.4, music: 'introSpider' },
  shkodko: { name: BALANCE.shkodko.name, sprite: 'shkodko', frame: 0, scale: 3.6, music: 'introShkodko' },
  kolya: { name: BALANCE.kolya.name, sprite: 'kolya', frame: 0, scale: 2.6, music: 'introKolya' },
  bear: { name: BALANCE.bearBoss.name, sprite: 'bear', frame: 2, scale: 3.4, music: 'introBear' }, // етап 10, кадр rear
  lavaBear: { name: BALANCE.lavaBear.name, sprite: 'lavaBear', frame: 2, scale: 3.4, music: 'introLavaBear' }, // фідбек-13
  kazan: { name: BALANCE.kazan.name, sprite: 'kazan', frame: 3, scale: 2.6, music: 'introKazan' }, // етап 11, кадр boil
  zombie: { name: BALANCE.zombie.name, sprite: 'zombie', frame: 0, scale: 2.4, music: 'introZombie' }, // біом 5
  plaksiy: { name: BALANCE.plaksiy.name, sprite: 'plaksiy', frame: 3, scale: 2.2, music: 'introPlaksiy' }, // біом 6, кадр scream1
};

export const INTRO_BOSSES = Object.keys(INFO);

/** Ім'я боса на колі loop (з 0). Фідбек-14: павучиха на 1-му колі — «Велетенський павучара», з 2-го — «Твоя мамаша». */
export function bossName(boss, loop = 0) {
  if (boss === 'spider' && loop >= 1) return BALANCE.boss.nameLater;
  return INFO[boss].name;
}

/** Дані для сцени представлення: { name, subtitle, sprite, frame, scale, music }. loop — номер кола з 0. */
export function bossIntroInfo(boss, loop = 0) {
  return { ...INFO[boss], name: tn(bossName(boss, loop)), subtitle: L(`Рівень ${loop + 1}`, `Level ${loop + 1}`) }; // фідбек-10: було «Коло N»
}

/** Фідбек-10: підпис над смугою HP боса; з 2-го кола — «· РІВЕНЬ N» (loop — номер кола з 0). */
export function bossLabel(name, loop = 0) {
  const base = name ? tn(name).toUpperCase() : L('БОС', 'BOSS');
  return loop >= 1 ? `${base} · ${L('РІВЕНЬ', 'LEVEL')} ${loop + 1}` : base;
}

/** Дотик пропускає представлення лише після skipMs (інакше тап «стрибка» його проскакував би наосліп). */
export function introCanSkip(elapsedMs) {
  return elapsedMs >= I.skipMs;
}

export function introDone(elapsedMs) {
  return elapsedMs >= I.autoCloseMs;
}

/** Фідбек-17: масштаб тексту, щоб він влазив у maxWidth (≤ 1; вужчий текст не чіпаємо). */
export function fitScale(textWidth, maxWidth) {
  return textWidth > maxWidth && textWidth > 0 ? maxWidth / textWidth : 1;
}
