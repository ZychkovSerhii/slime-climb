// Ім'я того, хто вбив слизака, для напису «Тебе вбив: …» (огляд 2026-12-22). Без Phaser.
// Ключі статистики (hitSource.hitName) не міняються: тут лише переклад ключа на назву для людини.
import { BALANCE } from '../config/balance.js';
import { L, tn } from '../i18n/index.js';
import { bossName } from './BossIntro.js';

/** Удари боса, які не є самим босом: калюжі, гейзери, снаряди лише цього боса. */
const BOSS_OF = {
  spider: 'spider', boss: 'spider', webBall: 'spider',
  bear: 'bear', bearAura: 'bear',
  lavaBear: 'lavaBear', lavaBearTrail: 'lavaBear',
  shkodko: 'shkodko', bomb: 'shkodko', giftBomb: 'shkodko',
  kolya: 'kolya', kolyaPart: 'kolya',
  kazan: 'kazan', kazanGeyser: 'kazan', kazanPour: 'kazan',
  zombie: 'zombie', zombieStrike: 'zombie',
  plaksiy: 'plaksiy', plaksiyTears: 'plaksiy',
};

/** Вигляд, що уточнює ключ: біомний варіант ворога або шип свого біому (ключ текстури чи Bat.variant). */
const LOOK_NAMES = {
  winterBat: BALANCE.winter.bat.name, batWinter: BALANCE.winter.bat.name, batBamboo: BALANCE.bamboo.bat.name, batLava: BALANCE.lava.bat.name,
  lionBamboo: BALANCE.bamboo.lion.name, lavaBall: BALANCE.lava.ball.name,
  icicle: 'Бурулька', stake: 'Бамбуковий кілок', basalt: 'Базальтовий кілок', thornBush: 'Колючий кущ',
};

/** Назви — ті самі, що в довіднику (англійські — i18n/names.js). */
const NAMES = {
  lion: 'Левиця', bat: 'Кажан', plant: 'Квітка', plantBullet: 'Квітка', smallSpider: 'Павучок',
  elf: 'Ельф', penguin: 'Пінгвін', snowball: 'Снігова куля', santa: 'Санта', wagon: 'Вагон потяга', candy: 'Льодяник',
  ninja: 'Ніндзя', shuriken: 'Сюрикен', lantern: 'Ліхтарик-дух', slugBiter: 'Слимак-кусака', slugSpitter: 'Личинка-стрілець', spit: 'Крапля слизу',
  salamander: 'Саламандра', spark: 'Іскра', sparkling: 'Дрібна іскра', bubble: 'Бульбашка',
  lavaDrop: 'Лавова крапля', magma: 'Крапля магми', lid: 'Кришка Казана',
  hairySpider: 'Волохань', archer: 'Лучник у каптурі', arrow: 'Лучник у каптурі', rider: 'Лучник верхи на Волохані',
  puffball: 'Пшикач', norytsia: 'Нориця', zombieMini: 'Малий мрець',
  pigZombie: 'Свинорил-мрець', fireSpirit: 'Вогняний дух', kiptyukh: 'Кіптюх', hellBall: 'Вогняна куля', hellLava: 'Лава, що пульсує',
  spike: 'Шип', stalactite: 'Сталактит',
};

/**
 * Назва вбивці поточною мовою або null, якщо джерело невідоме.
 * id — ключ удару (scene.lastHurtSrc), src — об'єкт або рядок, що передали в hurtPlayer, loop — коло з 0.
 */
export function killerName(id, src = null, loop = 0) {
  const look = LOOK_NAMES[src?.variant] ?? LOOK_NAMES[src?.texture?.key];
  if (look) return tn(look);
  if (BOSS_OF[id]) return tn(bossName(BOSS_OF[id], loop));
  return NAMES[id] ? tn(NAMES[id]) : null;
}

// чоловічі назви на -а/-я; решта назв, де перше слово на -а/-я, — жіночого роду (Левиця, Снігова куля, Лава, що пульсує)
const MASC_A = ['Ніндзя', 'Санта'];

/** «Тебе вбив:» чи «Тебе вбила:» — за родом української назви. */
function killedByUk(name) {
  return /^[^\s,-]*[ая](?=[\s,-]|$)/.test(name) && !MASC_A.includes(name) ? 'Тебе вбила:' : 'Тебе вбив:';
}

/** Два рядки напису: підпис і назва (невідоме джерело — лише підпис). */
export function deathLines(name) {
  return name ? { label: L(killedByUk(name), 'Killed by:'), name } : { label: L('Слизак загинув', 'The slime died'), name: '' };
}
