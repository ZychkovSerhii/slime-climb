// Довідник: властивості посилених ворогів з 2-го кола (контур). Ключ — тип ворога, як у BALANCE.traits.
import { BALANCE } from '../config/balance.js';
import { L, isEn } from '../i18n/index.js';

const sec = (ms) => String(Math.round(ms / 10) / 100).replace('.', isEn() ? '.' : ',');
const num = (x) => String(Math.round(x * 100) / 100).replace('.', isEn() ? '.' : ',');
// етап 10 (§10.1); трава й пекло — фідбек-14 етап 4
const T = BALANCE.traits;
export const TRAIT_TEXT = {
  lion: () => L('після промаху — другий ривок', 'a second lunge after a miss'),
  bat: () => L(`зависає на ${sec(T.bat.hoverMs)} с і пікірує`, `hovers for ${sec(T.bat.hoverMs)} s and dives`),
  plant: () => L(`віяло з ${T.plant.fan} куль`, `a fan of ${T.plant.fan} bullets`),
  elf: () => L(`${T.elf.candies} льодяники поспіль`, `${T.elf.candies} lollipops in a row`),
  penguin: () => L('летять парою', 'come in pairs'),
  ninja: () => L(`${T.ninja.shurikens} сюрикени поспіль`, `${T.ninja.shurikens} shurikens in a row`),
  lantern: () => L(`вибух ×${num(T.lantern.radiusMul)} ширший`, `blast ×${num(T.lantern.radiusMul)} wider`),
  slugBiter: () => L(`×${num(T.slugBiter.speedMul)} швидший`, `×${num(T.slugBiter.speedMul)} faster`),
  slugSpitter: () => L(`плює раз на ${sec(T.slugSpitter.spitMs)} с`, `spits every ${sec(T.slugSpitter.spitMs)} s`),
  salamander: () => L(`дихає ${T.salamander.breaths} рази поспіль`, `breathes ${T.salamander.breaths} times in a row`),
  spark: () => L(`розпадається на ${T.spark.splits} дрібні`, `splits into ${T.spark.splits} little ones`),
  archer: () => L(`${T.archer.arrows} стріли поспіль, друга — туди, де ти тепер`, `${T.archer.arrows} arrows in a row, the second to where you are now`),
  rider: () => L(`${T.rider.arrows} стріли поспіль, друга — туди, де ти тепер`, `${T.rider.arrows} arrows in a row, the second to where you are now`),
  hairySpider: () => L(`повертається ${T.hairySpider.returns} рази, блимає ${sec(T.hairySpider.windupMs)} с`, `returns ${T.hairySpider.returns} times, blinks for ${sec(T.hairySpider.windupMs)} s`),
  pigZombie: () => L(`групою до ${T.pigZombie.groupMax}; поранив одного — лютує вся група`, `in groups of up to ${T.pigZombie.groupMax}; wound one and the whole group rages`),
  fireSpirit: () => L(`віяло з ${T.fireSpirit.fan} куль замість черги`, `a fan of ${T.fireSpirit.fan} fireballs instead of a volley`),
  kiptyukh: () => L(`зигзаг ×${num(T.kiptyukh.zigzagMul)} ширший`, `zigzag ×${num(T.kiptyukh.zigzagMul)} wider`),
  norytsia: () => L(`виринає ${T.norytsia.emerges} рази поспіль`, `pops out ${T.norytsia.emerges} times in a row`),
};
