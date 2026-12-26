// Реєстр спрайтів. Новий спрайт: файл у цій папці + рядок тут.
// Замінити готовим малюнком: поклади <key>.png у src/art/png/ (див. src/art/README.md).
import slime from './slime.js';
import wall from './wall.js';
import spike from './spike.js';
import projectile from './projectile.js';
import plantBullet from './plantBullet.js';
import heart from './heart.js';
import heartArmor from './heartArmor.js';
import bat from './bat.js';
import batBamboo from './batBamboo.js';
import batWinter from './batWinter.js'; // патч 2026-12-25
import batLava from './batLava.js';
import hotSpring from './hotSpring.js';
import plant from './plant.js';
import lion from './lion.js';
import lionBamboo from './lionBamboo.js';
import spider from './spider.js';
import smallSpider from './smallSpider.js';
import shadow from './shadow.js';
import axe from './axe.js';
import shotgun from './shotgun.js';
import chakraVeins from './chakraVeins.js';
import webBall from './webBall.js';
import hat from './hat.js';
import webShot from './webShot.js';
import slimeSpider from './slimeSpider.js';
import frost from './frost.js';
import skinAssassin from './skinAssassin.js';
import skinCommander from './skinCommander.js';
import skinRaccoon from './skinRaccoon.js';
import skinMurzik from './skinMurzik.js';
import skinBee from './skinBee.js';
import skinKozak from './skinKozak.js';
import skinAstronaut from './skinAstronaut.js';
import shotBee from './shotBee.js';
import shotKozak from './shotKozak.js';
import shotAstronaut from './shotAstronaut.js';
// патч 2026-12-21, етап Г: скіни Санта, Ельф, Олень і їхні постріли
import skinSanta from './skinSanta.js';
import skinElf from './skinElf.js';
import skinButcher from './skinButcher.js'; // патч 2026-12-26
import shotButcher from './shotButcher.js';
import skinDeer from './skinDeer.js';
import shotSanta from './shotSanta.js';
import shotElf from './shotElf.js';
import shotDeer from './shotDeer.js';
import shotAssassin from './shotAssassin.js';
import shotCommander from './shotCommander.js';
import shotRaccoon from './shotRaccoon.js';
import skinDog from './skinDog.js';
import shotDog from './shotDog.js';
import shotMurzik from './shotMurzik.js';
import wallIce from './wallIce.js';
import icicle from './icicle.js';
import elf from './elf.js';
import candy from './candy.js';
import bear from './bear.js';
import penguin from './penguin.js';
import santa from './santa.js';
import gift from './gift.js';
import snowflake from './snowflake.js';
import shkodko from './shkodko.js';
import giftBomb from './giftBomb.js';
import giftBamboo from './giftBamboo.js';
import giftLava from './giftLava.js';
import giftGrass from './giftGrass.js';
import giftHell from './giftHell.js';
import { wagon, loco } from './train.js';
import slimeShkodko from './slimeShkodko.js';
import sack from './sack.js';
import wallBamboo from './wallBamboo.js';
import stake from './stake.js';
import ninja from './ninja.js';
import smoke from './smoke.js';
import shuriken from './shuriken.js';
import lantern from './lantern.js';
import kolya from './kolya.js';
import slug from './slug.js';
import slimeSpit from './slimeSpit.js';
import larva from './larva.js';
import slimeKolya from './slimeKolya.js';
import traitStar from './traitStar.js';
import wallLava from './wallLava.js';
import basalt from './basalt.js';
import salamander from './salamander.js';
import beam from './beam.js';
import spark from './spark.js';
import sparkling from './sparkling.js';
import lavaDrop from './lavaDrop.js';
import kazan from './kazan.js';
import lid from './lid.js';
import magma from './magma.js';
import bubble from './bubble.js';
import puddle from './puddle.js';
import ladle from './ladle.js';
import slimeKazan from './slimeKazan.js';
import ember from './ember.js';
import orbitShuriken from './orbitShuriken.js';
import snowball from './snowball.js';
import lavaBall from './lavaBall.js';
import staffFire from './staffFire.js';
import staffBolt from './staffBolt.js';
import fireball from './fireball.js';
import staffAcid from './staffAcid.js';
import acidBlob from './acidBlob.js';
import acidPuddle from './acidPuddle.js';
// патч 2026-12-25: зброя «Сюрикен», мітка кислоти, спалах криту
import starShuriken from './starShuriken.js';
import starFire from './starFire.js';
import critStar from './critStar.js';
import acidFlame from './acidFlame.js';
import axeWave from './axeWave.js';
import boomerang from './boomerang.js';
import wallGrass from './wallGrass.js';
import thornBush from './thornBush.js';
import hairySpider from './hairySpider.js';
import archer from './archer.js';
import arrow from './arrow.js';
import puffball from './puffball.js';
import norytsia from './norytsia.js'; // контент-18
import kiptyukh from './kiptyukh.js'; // контент-18
import zombie from './zombie.js';
import zombieHand from './zombieHand.js'; // патч 2026-12-26b: удар рукою Мерця-Велетня
import gasPuff from './gasPuff.js'; // патч 2026-12-26b: газ трофея «Сморід»
import hen from './hen.js';
import flesh from './flesh.js';
import heartRot from './heartRot.js';
import sun from './sun.js';
import moon from './moon.js';
// біом 6 (пекло): одразу HD (cell 2), генератор — docs/art-upscale/mobs/hell.py
import wallHell from './wallHell.js';
import lavaPulse from './lavaPulse.js';
import pigZombie from './pigZombie.js';
import fireSpirit from './fireSpirit.js';
import hellBall from './hellBall.js';
import playerFlame from './playerFlame.js';
import portal from './portal.js';
import plaksiy from './plaksiy.js'; // бос 6, генератор — docs/art-upscale/mobs/plaksiy.py
import stalactite from './stalactite.js';
import lavaBear from './lavaBear.js'; // фідбек-13
import { ICONS } from './icons.js'; // патч 2026-12-21: іконки меню
import { GLASSES } from './glasses.js'; // патч 2026-12-21: окуляри з магазину
import { WEAR } from './wear.js'; // патч 2026-12-25: ніс клоуна, шарфи, капелюхи
import { EARS } from './ears.js'; // патч 2026-12-26: навушники й вуха ельфа
import god from './god.js'; // патч 2026-12-26: катсцена після пекла

export const SPRITES = [slime, wall, spike, projectile, plantBullet, heart, heartArmor, bat, batBamboo, batWinter, batLava, hotSpring, plant, lion, spider, smallSpider, shadow, axe, shotgun, chakraVeins, webBall, hat, webShot, slimeSpider, frost, skinAssassin, skinCommander, skinRaccoon, skinMurzik, skinDog, shotAssassin, shotCommander, shotRaccoon, shotMurzik, shotDog, // контент-18
  skinBee, skinKozak, skinAstronaut, shotBee, shotKozak, shotAstronaut,
  skinSanta, skinElf, skinDeer, shotSanta, shotElf, shotDeer, skinButcher, shotButcher,
  wallIce, icicle, elf, candy, bear, penguin, santa, gift, snowflake,
  shkodko, giftBomb, giftBamboo, giftLava, giftGrass, giftHell, wagon, loco,
  slimeShkodko, sack,
  wallBamboo, stake, ninja, smoke, shuriken, lantern, kolya, slug, slimeSpit, larva, slimeKolya,
  traitStar,
  wallLava, basalt, salamander, beam, spark, sparkling, lavaDrop, kazan, lid, magma, bubble, puddle, ladle, slimeKazan, ember,
  orbitShuriken, snowball, lionBamboo, lavaBall,
  staffFire, staffBolt, staffAcid, acidBlob, acidPuddle, starShuriken, starFire, critStar, acidFlame, fireball, boomerang, axeWave,
  wallGrass, thornBush, hairySpider, archer, arrow, puffball, zombie, zombieHand, gasPuff, hen, flesh, heartRot, sun, moon,
  wallHell, lavaPulse, pigZombie, fireSpirit, hellBall, playerFlame, portal, plaksiy, stalactite, lavaBear, norytsia, kiptyukh,
  ...ICONS, ...GLASSES, ...WEAR, ...EARS, god];

/** Ключ анімації в Phaser: 'slime:idle'. */
export const animKey = (spriteKey, anim) => `${spriteKey}:${anim}`;

/** Номер кадру name у стрічці текстури спрайта key (кадри в Phaser — числа, див. textures.js); невідомий — 0.
 *  HD-версії (sprites_hd/) мають ті самі назви й порядок кадрів (tests/artHd.test.js), тож номер спільний. */
export function frameOf(key, name) {
  const sprite = SPRITES.find((s) => s.key === key);
  const i = sprite ? Object.keys(sprite.frames ?? {}).indexOf(name) : -1;
  return Math.max(i, 0);
}
