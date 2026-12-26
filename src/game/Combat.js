import { BALANCE } from '../config/balance.js';
import { fireIntervalMul } from '../systems/Status.js';
import {
  attackDamage, axeRadius, spreadBurn, axeTier, axeWave, boomerangStats, boomerangTarget, burnStats, fireBall, chainDamage, chainTargets, chakraHoming, chakraParry, chakraPierceLast, chakraSplit, lightningRodHits, chakraBurst, chakraCanParry,
  axeHeavy, createFireState, inRadius, isOverload, leavesBall, lightningInRange, lightningStats, miniAxeCount, shotgunAngles, shotgunCloseMul, shotgunDouble, shotgunIgnites, shotgunRicochet, stepBloodlust,
  stepFire,
} from '../systems/Weapons.js';
import { heal } from '../systems/Health.js';
import { perkAt } from '../systems/CardText.js';
import { weaponUpgrades } from '../systems/Progression.js';
import { hatStats, hitEffects, playerShotTexture } from '../systems/Skills.js';
import { shotSprite, wornSprites } from '../systems/Meta.js';
import { accessoryOffset, hatLook } from '../systems/Accessories.js';
import { interceptPoint, pickNearest } from '../systems/Targeting.js';
import { sfx } from '../systems/Audio.js';
import Familiar from '../entities/Familiar.js';
import Projectile from '../entities/Projectile.js';
import WeaponView from '../entities/WeaponView.js';
import ShurikenRing from '../entities/ShurikenRing.js';
import Boomerang from '../entities/Boomerang.js';
import LightningBolt from '../entities/LightningBolt.js';
import AcidWeapon from './AcidWeapon.js';
import BallLightning from './BallLightning.js';
import CritHits from './CritHits.js';
import StarWeapon, { starTexture } from './StarWeapon.js';
import { L, tn } from '../i18n/index.js';

const VENOM_SHOT_TINT = 0x9cff3a; // постріли з «Отруйною мордою» — кислотні
// шляпа на голові слизака: центр шляпи відносно центру слизака і зсув другої шляпи
const HAT_Y = -15;
const HAT_STACK = 12;
const WORN_HAT_STACK = 14; // вдягнутий у магазині: другий (з 4-го взяття) — стосом на першому

/**
 * Бій гравця (scene.combat): автоатака основної зброї (постріл, сокира, чакра, дробовик), вигляд зброї,
 * влучання снарядів гравця, шляпи, кільце сюрикенів і міні-сокира-помічниця.
 * Тут живуть fireState, weaponView, hats, ring, miniAxes. Поле weapon лишилось у сцені (його читає LootEffects),
 * а visibleEnemies — делегатом у сцені (кличуть Familiar і LootEffects).
 * Від сцени бере: player, progression, weapon, status, nowMs, paused, currentScroll, групи enemies і
 * playerProjectiles, а також scale, physics, events.
 * Створювати після Player: WeaponView малюється поверх слизака.
 */
export default class Combat {
  constructor(scene) {
    this.scene = scene;
    this.fireState = createFireState();
    this.hats = [];
    this.miniAxes = []; // контент-18: до двох міні-сокир
    this.pellets = 0; // контент-18: лічильники куль і пострілів дробовика (підпал, дуплет)
    this.shots = 0;
    this.fireShots = 0; // контент-18: лічильник пострілів вогняного жезла (куля-вибух)
    this.acid = new AcidWeapon(scene, this); // контент-18: кислотний плювач і його калюжі
    this.star = new StarWeapon(scene, this); // патч 2026-12-25: зброя «Сюрикен»
    this.crits = new CritHits(scene); // патч 2026-12-25: критичні удари
    this.ring = new ShurikenRing(scene); // фідбек-6 п.8
    this.boomerangs = []; // етап 14
    // фідбек-10: лічильники розрядів блискавки (перевантаження) і розмахів сокири (хвиля), «Кровожерність»
    this.zaps = 0;
    this.balls = []; // патч 2026-12-26b: кульові блискавки
    this.swings = 0;
    this.blood = { kills: 0, lastAt: null };
    this.weaponView = new WeaponView(scene, scene.player);
  }

  /** Крок міні-сокир-помічниць (кличе GameScene.update). */
  stepMiniAxes(dt) {
    for (const m of this.miniAxes) m.step(dt);
  }

  /** Снаряди гравця б'ють ворогів (викликати в create, де й решта зіткнень). */
  bindHits() {
    const scene = this.scene;
    scene.physics.add.overlap(scene.playerProjectiles, scene.enemies, (proj, enemy) => {
      // крізь невразливого боса снаряди пролітають
      if (scene.paused || !proj.active || !enemy.active || enemy.invulnerable || proj.skip === enemy || proj.star?.seen.has(enemy)) return;
      if (proj.pierce) {
        // фідбек-10: хвиля сокири пробиває — кожного ворога раз
        // контент-18: остання (пробивна) куля чакри не розколюється (return вище) — так задумано: менше шкоди/с у чакри
        if (proj.hitSet.has(enemy)) return;
        proj.hitSet.add(enemy);
        enemy.takeHit(this.crits.damage(enemy, proj.damage, proj.src), proj.fx, scene.nowMs, proj.src);
        if (enemy.active) sfx('hit');
        return;
      }
      // контент-18: дробовик упритул — за відстанню від стрільця до цілі в момент влучання
      const c = proj.close;
      const mul = c ? shotgunCloseMul(c.upgrades, Math.hypot(enemy.x - c.shooter.x, enemy.y - c.shooter.y)) : 1;
      const marked = proj.acid ? this.acid.takeMark(proj, enemy) : false;
      enemy.takeHit(this.crits.damage(enemy, proj.damage * mul, proj.src, marked), proj.fx, scene.nowMs, proj.src);
      if (proj.ball) this.ballBlast(proj, enemy);
      if (proj.acid) this.acid.burst(proj, enemy);
      if (proj.split) this.splitChakra(proj, enemy);
      if (!proj.star || !this.star.bounce(proj, enemy)) proj.destroy();
      if (enemy.active) sfx('hit');
    });
    // контент-18: чакра з parryAt — куля, що торкнулась ворожого снаряда, збиває його й зникає (пробивна — летить далі)
    scene.physics.add.overlap(scene.playerProjectiles, scene.enemyProjectiles, (proj, bullet) => {
      // атаки босів (сітка павучихи, кришка Казана…) парирувати не можна — вони позначені bossAttack
      if (scene.paused || !proj.parry || !proj.active || !bullet.active || !chakraCanParry(bullet)) return;
      bullet.destroy();
      sfx('hit');
      if (!proj.pierce) proj.destroy();
    });
    // етап 14: вогонь перекидається й вибухає (події з Enemy)
    const onTick = (e) => this.spreadFire(e);
    const onExplode = (e) => this.burnExplode(e);
    scene.events.on('burn:tick', onTick);
    scene.events.on('burn:explode', onExplode);
    scene.events.once('shutdown', () => {
      scene.events.off('burn:tick', onTick);
      scene.events.off('burn:explode', onExplode);
    });
  }

  /**
   * Контент-18: розкол кулі чакри — дві кулі під ±splitDeg від напряму на найближчого живого (не влученого), ×splitMul шкоди.
   * Цілі беремо після влучання: влучений міг загинути (урок 6).
   */
  splitChakra(proj, hit) {
    const scene = this.scene;
    const A = BALANCE.weaponUpgrades.chakra;
    const near = this.visibleEnemies().filter((t) => t !== hit && t.active && t.hp > 0);
    const target = pickNearest(proj, near);
    if (!target) return;
    const base = Math.atan2(target.y - proj.y, target.x - proj.x);
    const d = (A.splitDeg * Math.PI) / 180;
    for (const a of [base - d, base + d]) {
      const child = new Projectile(scene, proj.x, proj.y, proj.texture.key, { damage: proj.damage * A.splitMul, fx: proj.fx, src: proj.src });
      child.skip = hit; // щоб не влучити в того самого, з кого відколота
      child.setScale(0.7);
      scene.playerProjectiles.add(child);
      child.launch(proj.x + Math.cos(a) * 100, proj.y + Math.sin(a) * 100, BALANCE.projectileSpeed, BALANCE.projectileHitboxMul);
    }
  }

  /** Горить ворог з прокачаним вогнем: на кожному тику підпалює найближчого не палаючого сусіда. */
  spreadFire(e) {
    if (!e.burnFx?.spread) return;
    const A = BALANCE.weaponUpgrades.fire;
    const near = this.visibleEnemies().filter((t) => t !== e && !t.burn);
    const close = inRadius(e, near, A.spreadPx);
    if (!close.length) return;
    pickNearest(e, close).takeHit(0, { burn: spreadBurn(e.burnFx) }, this.scene.nowMs, 'fire');
  }

  /** Згорілий ворог вибухає: шкода всім довкола (без нового підпалу — щоб вибухи не йшли ланцюгом без кінця). */
  burnExplode({ x, y, dps }) {
    const scene = this.scene;
    const A = BALANCE.weaponUpgrades.fire;
    const g = scene.add.graphics().setDepth(30);
    g.fillStyle(0xf06a1e, 0.4).fillCircle(x, y, A.explodePx).lineStyle(4, 0xffd25a, 0.9).strokeCircle(x, y, A.explodePx);
    scene.tweens.add({ targets: g, alpha: 0, duration: 220, onComplete: () => g.destroy() });
    sfx('boom');
    for (const t of inRadius({ x, y }, this.visibleEnemies(), A.explodePx)) t.takeHit(dps * A.explodeMul, null, scene.nowMs, 'fire');
  }

  /** Контент-18: куля-вибух вогняного жезла — шкода ×ballMul удару всім живим у ballPx (крім влученого). */
  ballBlast(proj, hit) {
    const scene = this.scene;
    const A = BALANCE.weaponUpgrades.fire;
    const g = scene.add.graphics().setDepth(30);
    g.fillStyle(0xf06a1e, 0.35).fillCircle(proj.x, proj.y, A.ballPx).lineStyle(3, 0xffd25a, 0.9).strokeCircle(proj.x, proj.y, A.ballPx);
    scene.tweens.add({ targets: g, alpha: 0, duration: 200, onComplete: () => g.destroy() });
    sfx('boom');
    for (const t of inRadius(proj, this.visibleEnemies(), A.ballPx)) if (t !== hit) t.takeHit(proj.damage * A.ballMul, null, scene.nowMs, proj.src);
  }

  /** Вороги, видимі на екрані й живі — кандидати в цілі. */
  visibleEnemies() {
    return this.scene.enemies.getChildren().filter((e) => e.active && e.hp > 0 && !e.invulnerable && e.isOnScreen());
  }

  /** Основна зброя змінилась: вигляд, звук, плашка. */
  onMainWeapon(main) {
    this.weaponView.setMain(main);
    if (main === 'axe') this.weaponView.setTier(axeTier(weaponUpgrades(this.scene.progression, main))); // узяв прокачану знову
    if (main === 'star') this.weaponView.setHeld(starTexture(weaponUpgrades(this.scene.progression, main)));
    this.syncMiniAxes();
    this.fireState = createFireState();
    sfx('weaponReady');
    this.scene.events.emit('hud:banner', { text: L(`Нова зброя:\n${BALANCE.weapons[main].name}`, `New weapon:\n${tn(BALANCE.weapons[main].name)}`), ms: 1800 });
  }

  /** Міні-сокири-помічниці живуть, лише поки сокира в руках (патч 2026-12-25); узяв її знову — повертаються. */
  syncMiniAxes() {
    const { main } = this.scene.progression.arsenal;
    const count = main === 'axe' ? miniAxeCount(main, weaponUpgrades(this.scene.progression, main)) : 0;
    while (this.miniAxes.length > count) this.miniAxes.pop().destroy();
    for (let i = this.miniAxes.length; i < count; i++) this.addMiniAxe(i);
  }

  /** Прокачка основної зброї: банер; на miniAxeAt у сокири — міні-сокира-помічниця. */
  onWeaponUpgrade(weaponId) {
    const scene = this.scene;
    const n = weaponUpgrades(scene.progression, weaponId);
    sfx('weaponReady');
    const perk = perkAt(weaponId, n); // фідбек-10: нова здібність — у плашці
    scene.events.emit('hud:banner', { text: `${tn(BALANCE.weapons[weaponId].name)}\n+${n}${perk ? `\n★ ${perk.text}` : ''}`, ms: perk ? 2400 : 1200 });
    if (weaponId === 'axe') this.weaponView.setTier(axeTier(n));
    if (weaponId === 'star') this.weaponView.setHeld(starTexture(n));
    this.syncMiniAxes();
  }

  /** Міні-сокира-помічниця номер i (друга — вище й із запізненням, щоб не бити в унісон). */
  addMiniAxe(i) {
    const scene = this.scene;
    const M = BALANCE.weaponUpgrades.axe.miniAxe;
    const m = new Familiar(scene, {
      texture: 'axe',
      offset: i === 0 ? { x: 34, y: -6 } : { x: 34, y: -40 }, // [Claude] контент-18
      speed: M.speed,
      restMs: M.restMs,
      spin: true,
      scale: 0.6,
      // фідбек-13: +perLevel за кожну прокачку сокири після miniAxeAt
      src: 'axe',
      damage: () => M.damage + M.perLevel * Math.max(weaponUpgrades(scene.progression, 'axe') - BALANCE.weaponUpgrades.axe.miniAxeAt, 0),
    });
    if (i > 0) m.readyAt = scene.nowMs + M.restMs / 2; // [Claude] контент-18: старт зі зсувом
    this.miniAxes.push(m);
  }

  /** Атака основної зброї: стартовий постріл, сокира, черга чакри або дробовик (логіка — systems/Weapons.js). */
  autoFire(dt) {
    const scene = this.scene;
    const main = scene.progression.arsenal.main;
    const upgrades = main ? weaponUpgrades(scene.progression, main) : 0;
    const targets = this.visibleEnemies();
    const radius = axeRadius(scene.scale.width, upgrades);
    // сокира б'є лише тих, хто в радіусі; великий бос — краєм тіла
    const size = (t) => Math.min(t.displayWidth, t.displayHeight) / 2;
    const inZone = main === 'axe' ? inRadius(scene.player, targets, radius, size) : null;
    // розмах — коли хтось підійшов ближче (triggerFrac радіуса), а б'є всіх у повному радіусі
    const close = inZone ? inRadius(scene.player, inZone, radius * BALANCE.weapons.axe.triggerFrac, size) : null;
    const r = stepFire(this.fireState, dt, {
      main,
      fireIntervalMs: scene.weapon.fireIntervalMs * fireIntervalMul(scene.status, scene.nowMs),
      upgrades,
      // фідбек-10: блискавка чекає, доки хтось підлетить ближче rangePx (раніше била ще невидимих угорі)
      // фідбек-11: бумеранг кидається лише в того, до кого долетить
      hasTarget: close ? close.length > 0
        : main === 'lightning' ? lightningInRange(scene.player, targets).length > 0
          : main === 'boomerang' ? !!boomerangTarget(scene.player, targets, boomerangStats(upgrades).rangePx)
            : targets.length > 0,
    });
    this.fireState = r.state;
    if (!r.fire) return;
    const damage = attackDamage(main, scene.weapon.damage, upgrades);
    const overload = main === 'lightning' && isOverload(upgrades, ++this.zaps);
    // контент-18: кожен heavyEvery-й розмах сокири важчий (лічильник swings рахує afterSwing)
    const heavy = main === 'axe' && axeHeavy(upgrades, this.swings + 1);
    const swingDamage = heavy ? damage * BALANCE.weaponUpgrades.axe.heavyMul : damage;
    const shot = { main, upgrades, damage: swingDamage, targets, radius, size, overload, shotN: main === 'shotgun' ? ++this.shots : 0,
      // контент-18: номер кулі в черзі чакри (з 1) і чи вона остання
      chakraN: main === 'chakra' ? Math.max(chakraBurst(upgrades) - r.state.burstLeft, 1) : 0, chakraLast: main === 'chakra' && r.state.burstLeft === 0 };
    if (inZone) {
      this.swingAxe(inZone, swingDamage, radius);
      this.afterSwing(inZone, targets, damage, upgrades);
    }
    else this.attackFrom(scene.player, shot, true);
    // фідбек-8: клони «Я КОЛЯ» атакують так само, зі своїх місць
    for (const c of scene.forms?.shooters() ?? []) this.attackFrom(c, shot, false);
  }

  /** Одна атака основною зброєю від origin (слизак чи клон). view — повертати зброю слизака і грати звук. */
  attackFrom(origin, { main, upgrades, damage, targets, radius, size, overload = false, shotN = 0, repeat = false, chakraN = 0, chakraLast = false }, view) {
    const scene = this.scene;
    if (main === 'axe') {
      const zone = inRadius(origin, targets, radius, size);
      if (zone.length) this.swingAxe(zone, damage, radius, view);
      return;
    }
    if (!targets.length) return;
    // фідбек-10: перша ціль блискавки — не далі rangePx від того, хто стріляє
    // фідбек-11: бумеранг — найближчий у межах дальності (не долетить — нема сенсу кидати)
    const target = main === 'boomerang' ? boomerangTarget(origin, targets, boomerangStats(upgrades).rangePx)
      : pickNearest(origin, main === 'lightning' ? lightningInRange(origin, targets) : targets);
    // баг 2026-11-21: слизак (блискавка/сокира) міг убити всіх у цьому ж кадрі — клону «Я КОЛЯ» нема в кого стріляти
    if (!target) return;
    const relics = scene.progression.relics;
    const fx = hitEffects(scene.weapon.slow, relics);
    if (main === 'lightning') {
      this.fireLightning(target, targets, damage, upgrades, fx, origin, view, overload);
      return;
    }
    const { vx, vy } = target.screenVelocity(scene.currentScroll);
    // фідбек-11: упередження за швидкістю самого бумеранга (раніше — кулі, 572 px/с проти 700)
    const speed = main === 'boomerang' ? BALANCE.weapons.boomerang.speed : main === 'acid' ? BALANCE.weapons.acid.speed : BALANCE.projectileSpeed;
    const aim = interceptPoint(origin, { x: target.x, y: target.y, vx, vy }, speed);
    const angle = Math.atan2(aim.y - origin.y, aim.x - origin.x);
    if (main === 'boomerang') {
      this.throwBoomerang(angle, damage, upgrades, fx, origin, target);
      return;
    }
    if (main === 'acid') {
      this.acid.spit(origin, angle, damage, upgrades, fx, view);
      if (view) this.weaponView.aim(angle);
      return;
    }
    if (main === 'star') {
      this.star.toss(origin, angle, damage, upgrades, fx, view);
      return;
    }
    const angles = main === 'shotgun' ? shotgunAngles(angle, upgrades) : [angle];
    const fire = main === 'fire';
    const shotFx = fire ? { ...fx, burn: burnStats(damage, upgrades) } : fx;
    // фідбек-7: постріл за скіном; етап 14: вогняна куля — своя
    const texture = fire ? 'fireball' : playerShotTexture(shotSprite(scene.meta), relics);
    const bounceMul = main === 'shotgun' && shotgunRicochet(upgrades) ? BALANCE.weaponUpgrades.shotgun.ricochetMul : null;
    // фідбек-10: кулі чакри з homingAt доворачують на ціль
    const hm = main === 'chakra' ? chakraHoming(upgrades) : null;
    const homing = hm ? { ...hm, target } : null;
    const shotgun = main === 'shotgun';
    const chakra = main === 'chakra';
    // остання (пробивна) куля черги не розколюється — так задумано: менше шкоди/с у чакри (контент-18)
    const pierceLast = chakra && chakraLast && chakraPierceLast(upgrades);
    const ball = fire && fireBall(upgrades, ++this.fireShots); // контент-18: куля, що вибухає
    for (const a of angles) {
      // контент-18: кожна igniteEvery-та дробина підпалює (горіння слабше, без перекидання й вибуху)
      const ignite = shotgun && shotgunIgnites(upgrades, ++this.pellets);
      const fxPellet = ignite ? { ...fx, burn: burnStats(damage * BALANCE.weaponUpgrades.shotgun.igniteMul) } : shotFx;
      const close = shotgun ? { shooter: origin, upgrades } : null;
      const proj = new Projectile(scene, origin.x, origin.y, texture, { damage, fx: fxPellet, bounceMul, homing, close, pierce: pierceLast, src: view ? main ?? 'start' : 'clones' });
      if (ball) {
        proj.ball = true;
        proj.setScale(2.2).setTint(0xffb040);
      }
      if (ignite) proj.setTint(0xff9a3a);
      if (chakra) {
        proj.split = chakraSplit(upgrades, chakraN); // контент-18
        proj.parry = chakraParry(upgrades);
      }
      if (relics.includes('venom') && !fire) proj.setTint(VENOM_SHOT_TINT);
      if (fire) proj.setScale(1.6); // вогняна куля помітніша за грудочку слизу
      scene.playerProjectiles.add(proj);
      proj.launch(origin.x + Math.cos(a) * 100, origin.y + Math.sin(a) * 100, BALANCE.projectileSpeed, BALANCE.projectileHitboxMul);
    }
    // контент-18: дуплет — повтор пострілу; цілі збираємо заново (мертвих і невидимих відкинуто)
    if (shotgun && !repeat && shotgunDouble(upgrades, shotN)) {
      scene.time.delayedCall(BALANCE.weaponUpgrades.shotgun.doubleGapMs, () => {
        if (scene.paused || origin.active === false || !scene.player.active) return;
        this.attackFrom(origin, { main, upgrades, damage, targets: this.visibleEnemies(), radius, size, shotN, repeat: true }, view);
      });
    }
    if (!view) return;
    this.weaponView.aim(angle);
    sfx(shotgun ? 'shotgun' : fire ? 'fireball' : 'shoot');
  }

  /**
   * Етап 14: розряд у ціль і перескоки по ланцюгу; з прокачкою — вибух у кінці.
   * Фідбек-10: застигання прибрано; overload — «Перевантаження», весь ланцюг ×overloadMul (золотий розряд).
   */
  fireLightning(target, targets, damage, upgrades, fx, origin = this.scene.player, view = true, overload = false) {
    const scene = this.scene;
    const st = lightningStats(upgrades);
    const A = BALANCE.weaponUpgrades.lightning;
    const dmg = overload ? damage * A.overloadMul : damage;
    const chain = chainTargets(target, targets, st.targets);
    const points = [{ x: origin.x, y: origin.y }, ...chain.map((t) => ({ x: t.x, y: t.y }))];
    const src = view ? 'lightning' : 'clones'; // статистика шкоди: клони «Я КОЛЯ» окремо
    chain.forEach((t, i) => t.takeHit(this.crits.damage(t, chainDamage(dmg, i), src), fx, scene.nowMs, src));
    // контент-18: «Громовідвід» — проти однієї цілі другий удар, якщо вона ще жива (урок 6)
    if (lightningRodHits(upgrades, chain.length) && target.active && target.hp > 0) target.takeHit(this.crits.damage(target, dmg * A.rodMul, src), fx, scene.nowMs, src);
    const end = points[points.length - 1];
    if (st.blast) {
      for (const t of inRadius(end, this.visibleEnemies(), A.blastPx)) t.takeHit(dmg * A.blastMul, null, scene.nowMs, src);
    }
    new LightningBolt(scene, points, st.blast ? A.blastPx : 0, overload);
    if (!view) return;
    if (leavesBall(upgrades, this.zaps)) this.balls.push(new BallLightning(scene, this, end, damage * A.ballMul));
    this.weaponView.aim(Math.atan2(target.y - origin.y, target.x - origin.x));
    sfx('zap');
  }

  /** Етап 14: бумеранг (з twinAt — два під ±twinDeg). */
  throwBoomerang(angle, damage, upgrades, fx, owner = this.scene.player, target = null) {
    const st = boomerangStats(upgrades);
    const B = BALANCE.weaponUpgrades.boomerang;
    const d = (B.twinDeg * Math.PI) / 180;
    const d3 = (B.tripleDeg * Math.PI) / 180;
    // контент-18: 2 — під ±twinDeg, 3 — по центру й під ±tripleDeg
    const angles = st.count === 3 ? [angle - d3, angle, angle + d3] : st.count === 2 ? [angle - d, angle + d] : [angle];
    const src = owner === this.scene.player ? 'boomerang' : 'clones';
    for (const a of angles) this.boomerangs.push(new Boomerang(this.scene, { angle: a, rangePx: st.rangePx, damage, fx, shield: owner === this.scene.player && st.shield, shieldMs: st.shieldMs, backMul: st.backMul, owner, target, src }));
    sfx('whoosh');
  }

  /** Розмах сокири: шкода всім у радіусі (зокрема босу), без снарядів. Повертає, скількох убив. */
  swingAxe(targets, damage, radius, view = true) {
    const scene = this.scene;
    if (view) {
      this.weaponView.swing(radius);
      sfx('axe');
    }
    const src = view ? 'axe' : 'clones';
    let hitAlive = false;
    let kills = 0;
    for (const t of targets) {
      if (!t.active || t.invulnerable) continue;
      t.takeHit(this.crits.damage(t, damage, src), hitEffects(scene.weapon.slow, scene.progression.relics), scene.nowMs, src);
      if (t.active && t.hp > 0) hitAlive = true;
      else kills++;
    }
    if (hitAlive) sfx('hit');
    return kills;
  }

  /**
   * Фідбек-10: після розмаху слизака — хвиля (з waveAt кожен waveEvery-й розмах) і «Кровожерність» (з bloodAt).
   * Вбивства рахуються за станом ворогів після розмаху (hp ≤ 0 або вже не active).
   */
  afterSwing(zone, targets, damage, upgrades) {
    const scene = this.scene;
    const A = BALANCE.weaponUpgrades.axe;
    if (axeWave(upgrades, ++this.swings)) this.launchWave(targets.filter((t) => !zone.includes(t) && t.active && t.hp > 0), damage * A.waveMul);
    const kills = zone.filter((t) => !t.active || t.hp <= 0).length;
    const r = stepBloodlust(this.blood, upgrades, kills, scene.nowMs, scene.health.lives < scene.maxLives);
    this.blood = r.state;
    if (r.heal) {
      scene.health = heal(scene.health, 1, scene.maxLives);
      sfx('levelUp');
      scene.floatText(L('Кровожерність: +1 життя', 'Bloodlust: +1 life'), '#ff7a8a');
    }
  }

  /** Фідбек-10: ударна хвиля сокири — серп у найближчого ворога поза радіусом, пробиває всіх на лінії. */
  launchWave(far, damage) {
    const scene = this.scene;
    const p = scene.player;
    const target = far.length ? pickNearest(p, far) : null;
    if (!target) return;
    const A = BALANCE.weaponUpgrades.axe;
    const fx = hitEffects(scene.weapon.slow, scene.progression.relics);
    const proj = new Projectile(scene, p.x, p.y, 'axeWave', { damage, fx, pierce: true, spin: true, src: 'axe' });
    proj.setScale(1.6);
    scene.playerProjectiles.add(proj);
    proj.launch(target.x, target.y, A.waveSpeed, BALANCE.projectileHitboxMul);
    sfx('whoosh');
  }

  /** Скіл-картка взята: шляпи або сюрикени. */
  onSkill(id) {
    if (id === 'hat') this.syncHats();
    if (id === 'shuriken') this.ring.sync();
  }

  /** Щокадру: шляпи й кільце сюрикенів. */
  stepHelpers(dt) {
    this.acid.step(dt);
    for (const f of this.hats) f.step(dt);
    this.ring.step();
    if (this.balls.length) this.balls = this.balls.filter((b) => b.step());
    if (this.boomerangs.length) {
      const targets = this.visibleEnemies();
      this.boomerangs = this.boomerangs.filter((b) => b.step(dt, targets));
    }
  }

  /** Капелюх із магазину між ударами: той самий зсув, розмір і бік, що в аксесуара на скіні (патч 2026-12-26). */
  seatWornHat(hat, i) {
    const p = this.scene.player;
    const o = accessoryOffset(p.texture.key, p.frame.name, p.flipX, 'hat', hat.texture.key);
    hat.setFlipX(p.flipX).setScale(p.scaleX * o.sx, p.scaleY).setAlpha(p.alpha);
    return { x: p.x + o.dx * p.scaleX, y: p.y + (o.dy - i * WORN_HAT_STACK) * p.scaleY };
  }

  /** Шляпи на голові: кількість і шкода — за взяттями картки. */
  syncHats() {
    const scene = this.scene;
    const st = hatStats(scene.progression.picks.hat ?? 0);
    const H = BALANCE.skills.hat;
    const worn = wornSprites(scene.meta);
    const look = hatLook(worn.hat, st.count);
    scene.player.setAccessories({ ...worn, hat: look.head });
    const swapped = look.flying !== 'hat';
    while (this.hats.length < st.count) {
      const i = this.hats.length;
      this.hats.push(
        new Familiar(scene, {
          texture: look.flying,
          offset: { x: 0, y: HAT_Y - i * HAT_STACK }, // друга — на першій
          home: swapped ? (hat) => this.seatWornHat(hat, i) : null,
          speed: H.speed,
          restMs: H.restMs,
          spin: true,
          src: 'hat',
          damage: () => hatStats(scene.progression.picks.hat ?? 0).damage,
        }),
      );
    }
  }
}
