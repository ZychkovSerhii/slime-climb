// Довідник: властивості посилених ворогів з 2-го кола (контур). Ключ — тип ворога, як у BALANCE.traits.
import { BALANCE } from '../config/balance.js';

const sec = (ms) => String(Math.round(ms / 10) / 100).replace('.', ',');
const num = (x) => String(Math.round(x * 100) / 100).replace('.', ',');
// етап 10 (§10.1); трава й пекло — фідбек-14 етап 4
const T = BALANCE.traits;
export const TRAIT_TEXT = {
  lion: () => 'після промаху — другий ривок',
  bat: () => `зависає на ${sec(T.bat.hoverMs)} с і пікірує`,
  plant: () => `віяло з ${T.plant.fan} куль`,
  elf: () => `${T.elf.candies} льодяники поспіль`,
  penguin: () => 'летять парою',
  ninja: () => `${T.ninja.shurikens} сюрикени поспіль`,
  lantern: () => `вибух ×${num(T.lantern.radiusMul)} ширший`,
  slugBiter: () => `×${num(T.slugBiter.speedMul)} швидший`,
  slugSpitter: () => `плює раз на ${sec(T.slugSpitter.spitMs)} с`,
  salamander: () => `дихає ${T.salamander.breaths} рази поспіль`,
  spark: () => `розпадається на ${T.spark.splits} дрібні`,
  archer: () => `${T.archer.arrows} стріли поспіль, друга — туди, де ти тепер`,
  rider: () => `${T.rider.arrows} стріли поспіль, друга — туди, де ти тепер`,
  hairySpider: () => `повертається ${T.hairySpider.returns} рази, блимає ${sec(T.hairySpider.windupMs)} с`,
  pigZombie: () => `групою до ${T.pigZombie.groupMax}; поранив одного — лютує вся група`,
  fireSpirit: () => `віяло з ${T.fireSpirit.fan} куль замість черги`,
  kiptyukh: () => `зигзаг ×${num(T.kiptyukh.zigzagMul)} ширший`,
  norytsia: () => `виринає ${T.norytsia.emerges} рази поспіль`,
};
