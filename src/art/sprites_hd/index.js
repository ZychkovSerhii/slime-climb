// HD-версії спрайтів (апскейл ×2, docs/art-upscale/PLAN.md): сітка cell 2 замість 4 у тому самому полотні.
// Правила (тест tests/artHd.test.js): той самий key, w, h, ті самі назви й порядок кадрів і ті самі анімації,
// що в sprites/<key>.js. Старий файл не видаляємо, поки користувач не погодить перехід.
// Новий HD-спрайт: файл <key>.js у цій папці + рядок тут. Перевірка в грі — меню «Графіка: HD» або ?hd=1.

import slime from './slime.js';
import wall from './wall.js';
import spike from './spike.js';
import bat from './bat.js';
import plant from './plant.js';
import lion from './lion.js';
import heart from './heart.js';
import heartArmor from './heartArmor.js';
import projectile from './projectile.js';
import spider from './spider.js';
import smallSpider from './smallSpider.js';
import webShot from './webShot.js';
import slimeSpider from './slimeSpider.js';
import shotgun from './shotgun.js';
import axe from './axe.js';
import hat from './hat.js';
import frost from './frost.js';
import chakraVeins from './chakraVeins.js';

import wallIce from './wallIce.js';
import icicle from './icicle.js';
import elf from './elf.js';
import bear from './bear.js';
import penguin from './penguin.js';
import santa from './santa.js';
import gift from './gift.js';
import giftBomb from './giftBomb.js';
import giftBamboo from './giftBamboo.js';
import giftLava from './giftLava.js';
import giftGrass from './giftGrass.js';
import giftHell from './giftHell.js';
import shkodko from './shkodko.js';
import sack from './sack.js';
import slimeShkodko from './slimeShkodko.js';
import { wagon, loco } from './train.js';

import wallBamboo from './wallBamboo.js';
import stake from './stake.js';
import ninja from './ninja.js';
import smoke from './smoke.js';
import lantern from './lantern.js';
import kolya from './kolya.js';
import slug from './slug.js';
import larva from './larva.js';
import slimeKolya from './slimeKolya.js';
import batBamboo from './batBamboo.js';
import batWinter from './batWinter.js'; // патч 2026-12-25
import lionBamboo from './lionBamboo.js';

import wallLava from './wallLava.js';
import basalt from './basalt.js';
import puddle from './puddle.js';
import lavaDrop from './lavaDrop.js';
import beam from './beam.js';
import spark from './spark.js';
import batLava from './batLava.js';
import salamander from './salamander.js';
import kazan from './kazan.js';
import lid from './lid.js';
import bubble from './bubble.js';
import ladle from './ladle.js';
import slimeKazan from './slimeKazan.js';
import hotSpring from './hotSpring.js';

import wallGrass from './wallGrass.js';
import thornBush from './thornBush.js';
import hairySpider from './hairySpider.js';
import archer from './archer.js';
import puffball from './puffball.js';
import norytsia from './norytsia.js'; // контент-18
import kiptyukh from './kiptyukh.js'; // контент-18
import zombie from './zombie.js';
import hen from './hen.js';
import flesh from './flesh.js';
import heartRot from './heartRot.js';
import sun from './sun.js';
import moon from './moon.js';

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
import skinDog from './skinDog.js';
import shotAssassin from './shotAssassin.js';
import shotCommander from './shotCommander.js';
import shotRaccoon from './shotRaccoon.js';
import shotMurzik from './shotMurzik.js';
import shotDog from './shotDog.js';
import staffFire from './staffFire.js';
import staffBolt from './staffBolt.js';
import fireball from './fireball.js';
import staffAcid from './staffAcid.js';
import acidBlob from './acidBlob.js';
import acidPuddle from './acidPuddle.js';
import axeWave from './axeWave.js';
import webBall from './webBall.js';
import lavaBear from './lavaBear.js'; // фідбек-13

export const HD_SPRITES = [slime, wall, spike, bat, plant, lion, heart, heartArmor, projectile, spider, smallSpider, webShot, slimeSpider, shotgun, axe, hat, frost, chakraVeins,
  wallIce, icicle, elf, bear, penguin, santa, gift, giftBomb, giftBamboo, giftLava, giftGrass, giftHell, shkodko, sack, slimeShkodko, wagon, loco,
  wallBamboo, stake, ninja, smoke, lantern, kolya, slug, larva, slimeKolya, batBamboo, batWinter, lionBamboo,
  wallLava, basalt, puddle, lavaDrop, beam, spark, batLava, salamander, kazan, lid, bubble, ladle, slimeKazan, hotSpring,
  wallGrass, thornBush, hairySpider, archer, puffball, zombie, hen, flesh, heartRot, sun, moon,
  skinAssassin, skinCommander, skinRaccoon, skinMurzik, skinDog, shotAssassin, shotCommander, shotRaccoon, shotMurzik, shotDog, // контент-18
  skinBee, skinKozak, skinAstronaut, shotBee, shotKozak, shotAstronaut,
  skinSanta, skinElf, skinDeer, shotSanta, shotElf, shotDeer, skinButcher, shotButcher,
  staffFire, staffBolt, staffAcid, acidBlob, acidPuddle, fireball, axeWave, webBall, lavaBear, norytsia, kiptyukh];
