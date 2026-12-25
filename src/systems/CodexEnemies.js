// Тексти поведінки ворогів для довідника (винесено з Codex.js — стеля 650 рядків, tests/size.test.js). Числа — з BALANCE.
import { BALANCE } from '../config/balance.js';
import { L, isEn, tn } from '../i18n/index.js';

const E = BALANCE.enemies;
const W = BALANCE.winter;
const sec = (ms) => String(Math.round(ms / 10) / 100).replace('.', isEn() ? '.' : ',');
const pct = (x) => Math.round(x * 100);

// id ворога → { name, biome, hp?, speed?, desc, facts }
export const ENEMIES = {
  lion: () => ({
    name: 'Левиця',
    biome: 'cave',
    speed: E.lion.speed,
    desc: L(`Біжить по стіні знизу вгору. За ${E.lion.lungeBelowPx} px під тобою завмирає, блимає і стрибає туди, де ти був.`, `Runs up the wall. ${E.lion.lungeBelowPx} px below you she freezes, blinks and leaps to where you were.`),
    facts: [L(`Промахнулась — ще ${E.lion.returns} раз повертається знизу на іншій стіні`, `Missed — comes back from below on the other wall ${E.lion.returns} more time(s)`), L(`Ривок: ${E.lion.lungeSpeed} px/с`, `Lunge: ${E.lion.lungeSpeed} px/s`)],
  }),
  bat: () => ({
    name: 'Кажан',
    biome: 'cave',
    speed: E.bat.speed,
    desc: L('Летить прямо на тебе згори. Б\'є лише дотиком.', 'Flies straight at you from above. Hurts only by touch.'),
    facts: [L(`У бамбуку й лаві — свої миші (див. «${BALANCE.bamboo.bat.name}», «${BALANCE.lava.bat.name}»)`, `Bamboo and lava have their own bats (see «${tn(BALANCE.bamboo.bat.name)}», «${tn(BALANCE.lava.bat.name)}»)`)],
  }),
  plant: () => ({
    name: 'Квітка',
    biome: 'cave',
    desc: L(`Сидить на стіні й стріляє в тебе, коли вона вище за тебе. Перед пострілом ${sec(E.plant.windupMs)} с блимає жовтим.`, `Sits on the wall and shoots at you when it is above you. Blinks yellow for ${sec(E.plant.windupMs)} s before a shot.`),
    facts: [L(`Постріл раз на ${sec(E.plant.fireMs)} с`, `A shot every ${sec(E.plant.fireMs)} s`), L('Від кулі рятує стрибок', 'A jump dodges the bullet')],
  }),
  smallSpider: () => ({
    name: 'Павучок',
    biome: 'cave',
    speed: E.smallSpider.speed,
    desc: L(`Повзе на тебе. З'являється в рої боса «${BALANCE.boss.name}».`, `Crawls at you. Appears in the swarm of «${tn(BALANCE.boss.name)}».`),
    facts: [L(`Дотик павучка з рою отруює: ${sec(BALANCE.boss.poison.durationMs)} с ти на ${pct(1 - BALANCE.boss.poison.speedMul)}% повільніший`, `A swarm spiderling's touch poisons: you are ${pct(1 - BALANCE.boss.poison.speedMul)}% slower for ${sec(BALANCE.boss.poison.durationMs)} s`)],
  }),
  elf: () => ({
    name: 'Ельф',
    biome: 'winter',
    speed: E.elf.speed,
    desc: L(`Летить на крильцях до тебе і кидає льодяник туди, де ти був. Перед кидком ${sec(E.elf.windupMs)} с замахується.`, `Flies at you on little wings and throws a lollipop where you were. Winds up for ${sec(E.elf.windupMs)} s before a throw.`),
    facts: [L(`Кидок раз на ${sec(E.elf.throwMs)} с`, `A throw every ${sec(E.elf.throwMs)} s`), L(`Вилетів за край — ще ${E.elf.wraps} раз з'являється з іншого боку`, `Flew off the edge — reappears on the other side ${E.elf.wraps} more time(s)`)],
  }),
  penguin: () => ({
    name: 'Пінгвін',
    biome: 'winter',
    speed: E.penguin.slideSpeed,
    desc: L(`З'являється вгорі біля стіни, де тебе немає, блимає ${sec(E.penguin.warnMs)} с і ковзає на пузі прямо туди, де ти був.`, `Appears at the top by the wall you are not on, blinks for ${sec(E.penguin.warnMs)} s and slides on its belly to where you were.`),
    facts: [L(`Вилетів за край — ще ${E.penguin.wraps} раз атакує з іншого боку`, `Flew off the edge — attacks from the other side ${E.penguin.wraps} more time(s)`), L('Ухиляйся стрибком на іншу стіну', 'Dodge by jumping to the other wall')],
  }),
  snowball: () => ({
    name: 'Снігова куля',
    biome: 'winter',
    speed: E.snowball.speed,
    desc: L(`Котиться згори по стіні, де тебе немає, і росте вдвічі з гаком за ${sec(E.snowball.growMs)} с. Б'є дотиком.`, `Rolls down the wall you are not on and grows over twice its size in ${sec(E.snowball.growMs)} s. Hurts by touch.`),
    facts: [L('Не стрибай на її стіну, поки вона поруч', 'Do not jump to its wall while it is close'), L('Міцна, але її можна розбити пострілами', 'Tough, but shots can break it')],
  }),
  santa: () => ({
    name: 'Санта',
    biome: 'winter',
    speed: E.santa.speed,
    desc: L('Пролітає поперек екрана, тебе не б\'є й кидає подарунки. Зіб\'єш — феєрверк, рівень і Кроки.', 'Flies across the screen, does not hurt you and drops gifts. Shoot him down for fireworks, a level and gold.'),
    facts: [L(`Шанс появи: ${pct(E.santa.chancePerMin)}% щохвилини`, `Spawn chance: ${pct(E.santa.chancePerMin)}% every minute`),
      L(`Кидає ${E.santa.drops.min}–${E.santa.drops.max} подарунків: ${E.santa.drops.stepsMin}–${E.santa.drops.stepsMax} Кроків, ${E.santa.drops.xpMin}–${E.santa.drops.xpMax} досвіду або щит`, `Drops ${E.santa.drops.min}–${E.santa.drops.max} gifts: ${E.santa.drops.stepsMin}–${E.santa.drops.stepsMax} gold, ${E.santa.drops.xpMin}–${E.santa.drops.xpMax} XP or a shield`)],
  }),
  // ---- Туманний бамбук і Коля (етап 9)
  ninja: () => ({
    name: 'Ніндзя',
    biome: 'bamboo',
    desc: L(`З'являється в клубі диму вгорі на стіні, де тебе немає, кидає сюрикен, у диму перескакує на протилежну стіну і за ${sec(E.ninja.stayMs)} с зникає. Збив до кидка — кидка немає.`, `Appears in a puff of smoke at the top of the wall you are not on, throws a shuriken, jumps to the other wall in the smoke and vanishes after ${sec(E.ninja.stayMs)} s. Shot before the throw — no throw.`),
    facts: [L(`Сюрикен: ${E.ninja.shurikenSpeed} px/с, від нього рятує стрибок`, `Shuriken: ${E.ninja.shurikenSpeed} px/s, a jump dodges it`), L('Поки летить сюрикен, на стіні ніндзі біля тебе немає кілків', 'While a shuriken flies, the ninja wall has no stakes near you'), L('Дим не б\'є', 'The smoke does not hurt')],
  }),
  lantern: () => ({
    name: 'Ліхтарик-дух',
    biome: 'bamboo',
    speed: E.lantern.speed,
    desc: L(`Паперовий ліхтар з вогником. Летить на тебе впритул: за ${E.lantern.armPx} px зупиняється, стає невразливим, блимає ${sec(E.lantern.blinkMs)} с і вибухає.`, `A paper lantern with a flame. Flies right up to you: at ${E.lantern.armPx} px it stops, becomes invulnerable, blinks for ${sec(E.lantern.blinkMs)} s and explodes.`),
    facts: [L(`Вибух: квадрат ${E.lantern.radiusPx * 2}×${E.lantern.radiusPx * 2} px — стрибни на іншу стіну`, `Blast: a ${E.lantern.radiusPx * 2}×${E.lantern.radiusPx * 2} px square — jump to the other wall`), L('Збив до зупинки — вибуху немає', 'Shot before it stops — no blast')],
  }),
  slugBiter: () => ({
    name: 'Слимак-кусака',
    biome: 'bamboo',
    speed: E.slugBiter.speed,
    desc: L(`Малий слимак боса «${BALANCE.kolya.name}». Повзе по повітрю прямо на тебе.`, `A little slug of «${tn(BALANCE.kolya.name)}». Crawls through the air straight at you.`),
  }),
  slugSpitter: () => ({
    name: 'Личинка-стрілець',
    biome: 'bamboo',
    speed: E.slugSpitter.speed,
    desc: L(`Малий слимак боса «${BALANCE.kolya.name}». Повзає від стіни до стіни вгорі екрана і плює слизом.`, `A little slug of «${tn(BALANCE.kolya.name)}». Crawls from wall to wall at the top of the screen and spits slime.`),
    facts: [L(`Плювок раз на ${sec(E.slugSpitter.spitMs)} с, перед ним блимає жовтим`, `A spit every ${sec(E.slugSpitter.spitMs)} s, blinks yellow before it`)],
  }),
  // ---- Лавові надра і Пан Казан (етап 11)
  salamander: () => ({
    name: 'Саламандра',
    biome: 'lava',
    desc: L(`Вилазить із тріщини на стіні, де тебе немає. Показує лінію на твоїй висоті і за ${sec(E.salamander.warnMs)} с дихає вогнем через увесь коридор.`, `Crawls out of a crack on the wall you are not on. Shows a line at your height and after ${sec(E.salamander.warnMs)} s breathes fire across the whole corridor.`),
    facts: [L('Від струменя рятує стрибок: траєкторія йде вгору', 'A jump dodges the stream: your path goes up'), L('Збив до видиху — видиху немає', 'Shot before the breath — no breath'), L('Поки вона дихає, на її стіні біля тебе немає кілків', 'While she breathes, her wall has no spikes near you')],
  }),
  spark: () => ({
    name: 'Іскра',
    biome: 'lava',
    speed: E.spark.speed,
    desc: L(`Летить до тебе зигзагом. Збив — розпадається на ${E.spark.splits} дрібні іскри, що летять по прямій.`, `Zigzags towards you. Shot down, it splits into ${E.spark.splits} little sparks that fly straight.`),
  }),
  sparkling: () => ({
    name: 'Дрібна іскра',
    biome: 'lava',
    speed: E.sparkling.speed,
    desc: L(`Уламок іскри. Не гасне й летить на тебе; зблизька перестає довертати — відстрибни.`, `A piece of a spark. Does not fade and flies at you; up close it stops turning — jump away.`),
  }),
  bubble: () => ({
    name: 'Бульбашка',
    biome: 'lava',
    speed: E.bubble.speed,
    desc: L(`Її випускає «${BALANCE.kazan.name}», коли закипає. Пливе до тебе і лопається від дотику або за ${sec(E.bubble.lifeMs)} с.`, `«${tn(BALANCE.kazan.name)}» releases it when boiling. Floats to you and pops on touch or after ${sec(E.bubble.lifeMs)} s.`),
    facts: [L(`Вибух: радіус ${E.bubble.popPx} px`, `Blast: radius ${E.bubble.popPx} px`)],
  }),
  // ---- Трав'яні пагорби і Мрець-Велетень (біом 5)
  hairySpider: () => ({
    name: 'Волохань',
    biome: 'grass',
    speed: E.hairySpider.speed,
    desc: L(`Волохатий павук з купою очей. Повзе згори по стіні, де тебе немає, трохи нижче половини екрана блимає і стрибає на тебе.`, `A hairy spider with lots of eyes. Crawls down the wall you are not on, blinks a little below mid-screen and leaps at you.`),
    facts: [L(`Промахнувся — ще ${E.hairySpider.returns} раз з'являється згори на іншій стіні й стрибає знову`, `Missed — appears at the top of the other wall ${E.hairySpider.returns} more time(s) and leaps again`), L(`Стрибок: ${E.hairySpider.lungeSpeed} px/с`, `Leap: ${E.hairySpider.lungeSpeed} px/s`)],
  }),
  archer: () => ({
    name: 'Лучник у каптурі',
    biome: 'grass',
    speed: E.archer.speed,
    desc: L(`Ходить по стіні, де тебе немає, у верхній частині екрана й стріляє з лука, коли він вище за тебе. Перед пострілом ${sec(E.archer.windupMs)} с блимає жовтим.`, `Walks the wall you are not on in the upper screen and shoots a bow when above you. Blinks yellow for ${sec(E.archer.windupMs)} s before a shot.`),
    facts: [L(`Стріла раз на ${sec(E.archer.fireMs)} с`, `An arrow every ${sec(E.archer.fireMs)} s`), L('Від стріли рятує стрибок', 'A jump dodges the arrow'), L(`За ${Math.round(E.archer.lifeMs / 1000)} с іде вгору за екран`, `After ${Math.round(E.archer.lifeMs / 1000)} s leaves up off the screen`)],
  }),
  rider: () => ({
    name: 'Лучник верхи на Волохані',
    biome: 'grass',
    speed: E.hairySpider.speed,
    desc: L(`З'являється з ${BALANCE.grass.from.rider}-ї секунди трави. Павук стрибає на тебе, а лучник на ньому стріляє раз на ${sec(E.archer.fireMs)} с.`, `Appears from second ${BALANCE.grass.from.rider} of the grass. The spider leaps at you, and the archer on it shoots every ${sec(E.archer.fireMs)} s.`),
    facts: [L(`Після ${E.rider.spiderHp} шкоди (з ${E.rider.hp}) павук гине, а лучник зіскакує на стіну й воює далі`, `After ${E.rider.spiderHp} damage (of ${E.rider.hp}) the spider dies, and the archer jumps onto the wall and fights on`), L('Не більше одного на екрані', 'At most one on screen')],
  }),
  puffball: () => ({
    name: 'Пшикач',
    biome: 'grass',
    speed: E.puffball.speed,
    desc: L(`Сердитий гриб-дощовик. Біжить згори по твоїй стіні, за ${E.puffball.fusePx} px робить «пш-ш» ${sec(E.puffball.fuseMs)} с і вибухає.`, `An angry puffball mushroom. Runs down your wall, at ${E.puffball.fusePx} px goes «pssh» for ${sec(E.puffball.fuseMs)} s and explodes.`),
    facts: [L(`Вибух впритул — мінус ${E.puffball.contactDamage} життя, поруч (${E.puffball.radiusPx} px) — мінус 1`, `Point-blank blast — minus ${E.puffball.contactDamage} lives, nearby (${E.puffball.radiusPx} px) — minus 1`), L('Рятує стрибок на іншу стіну', 'A jump to the other wall saves you'), L('Збив до вибуху — вибуху немає', 'Shot before the blast — no blast'), L('Сам дотик не шкодить', 'Touching it does not hurt')],
  }),
  norytsia: () => ({
    name: 'Нориця',
    biome: 'grass',
    speed: null, // стоїть на місці
    desc: L(`Кріт. Земля на твоїй стіні тремтить ${sec(E.norytsia.warnMs)} с, а тоді нориця виринає вище за тебе (на ${E.norytsia.aboveMinPx}–${E.norytsia.aboveMaxPx} px) і кусає ${sec(E.norytsia.upMs)} с.`, `A mole. The ground on your wall shakes for ${sec(E.norytsia.warnMs)} s, then the burrower pops out above you (${E.norytsia.aboveMinPx}–${E.norytsia.aboveMaxPx} px) and bites for ${sec(E.norytsia.upMs)} s.`),
    facts: [L('Шкодить лише виринувши, на твоїй стіні; тремтяча земля не шкодить', 'Hurts only when out, on your wall; the shaking ground does not hurt'), L('Рятує стрибок на іншу стіну', 'A jump to the other wall saves you'), L(`Не більше ${E.norytsia.maxAlive} на екрані`, `At most ${E.norytsia.maxAlive} on screen`)],
  }),
  zombieMini: () => ({
    name: 'Малий мрець',
    biome: 'grass',
    speed: E.zombieMini.speed,
    desc: L(`Їх кличе «${BALANCE.zombie.name}» на ${pct(BALANCE.zombie.phases.summon)}% HP — ${BALANCE.zombie.summon.count} одразу. Іде на тебе, зблизька перестає довертати.`, `«${tn(BALANCE.zombie.name)}» calls ${BALANCE.zombie.summon.count} of them at ${pct(BALANCE.zombie.phases.summon)}% HP. Walks at you; up close it stops turning.`),
    facts: [L(`З шансом ${pct(BALANCE.zombie.flesh.chance)}% лишає гнилу плоть на стіні`, `${pct(BALANCE.zombie.flesh.chance)}% chance to leave rotten flesh on the wall`)],
  }),
  // ---- Пекло (біом 6)
  pigZombie: () => ({
    name: 'Свинорил-мрець',
    biome: 'hell',
    speed: E.pigZombie.speed,
    desc: L(`Ходить групами по ${E.pigZombie.groupMin}–${E.pigZombie.groupMax} згори по стіні, де тебе немає, і рохкає. Поранений — верещить і мчить ${E.pigZombie.rageSpeed} px/с повз тебе.`, `Walks in groups of ${E.pigZombie.groupMin}–${E.pigZombie.groupMax} down the wall you are not on, grunting. Wounded, it squeals and rushes past you at ${E.pigZombie.rageSpeed} px/s.`),
    facts: [L(`Ти на його стіні ближче ${E.pigZombie.reachPx} px — замах тесаком ${sec(E.pigZombie.windupMs)} с (блимає жовтим) і удар`, `You are on its wall closer than ${E.pigZombie.reachPx} px — a ${sec(E.pigZombie.windupMs)} s cleaver wind-up (blinks yellow) and a hit`), L('Від удару рятує стрибок на іншу стіну', 'A jump to the other wall dodges the hit'), L('Спокійний дотиком не шкодить, розлючений — шкодить', 'Calm, its touch does not hurt; enraged, it does')],
  }),
  fireSpirit: () => ({
    name: 'Вогняний дух',
    biome: 'hell',
    speed: E.fireSpirit.speed,
    desc: L(`Жаровня з вугільним обличчям. Злітає вгору проходу, спалахує й скрегоче, стоїть ${sec(E.fireSpirit.standMs)} с і пускає ${E.fireSpirit.volley} вогняні кулі туди, де ти. Потім перелітає.`, `A brazier with a coal face. Flies up the passage, flares and grinds, stands for ${sec(E.fireSpirit.standMs)} s and fires ${E.fireSpirit.volley} fireballs at you. Then it moves.`),
    facts: [L('Куля — мінус 1 життя і підпал (лише вигляд)', 'A fireball — minus 1 life and burning (only a look)'), L('Від куль рятує стрибок', 'A jump dodges the fireballs'), L(`Не більше ${E.fireSpirit.maxAlive} на екрані`, `At most ${E.fireSpirit.maxAlive} on screen`)],
  }),
  kiptyukh: () => ({
    name: 'Кіптюх',
    biome: 'hell',
    speed: E.kiptyukh.speed,
    desc: L(`Клубок диму з жаринками-очима. Летить згори вниз зигзагом (±${E.kiptyukh.zigzagPx} px), не стріляє.`, `A ball of smoke with ember eyes. Zigzags down (±${E.kiptyukh.zigzagPx} px), does not shoot.`),
    facts: [L(`Не більше ${E.kiptyukh.maxAlive} на екрані`, `At most ${E.kiptyukh.maxAlive} on screen`), L('Зникає під екраном', 'Disappears below the screen')],
  }),
  wagon: () => ({
    name: 'Вагон потяга',
    biome: 'winter',
    speed: BALANCE.shkodko.train.speed,
    desc: L(`Частина потяга-змійки боса «${BALANCE.shkodko.name}». Їде слідом за паровозом; паровоз невразливий.`, `Part of the snake train of «${tn(BALANCE.shkodko.name)}». Follows the locomotive; the locomotive is invulnerable.`),
  }),
};
