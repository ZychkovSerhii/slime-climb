// Страховка спавну (рефакторинг SpawnDirector): смикає напряму ті гілки, якими бот ходить рідко або ніколи —
// рослина на місці шипа, сердечко, пара пінгвінів (коло 1+), Санта, подарунок, ніндзя й саламандра з черги,
// лавова крапля, «саламандра чекає», уламки іскри; біом 5 — моби трави, вершник → лучник, вибух Пшикача, ніч. Перевіряє: потрібна сутність з'явилась, кадри йдуть, помилок немає.
// Баланс і розклад (коли саме щось з'являється) цей скрипт НЕ перевіряє — для цього тести systems/* і бот.
// Використання: node scripts/spawntest.mjs [--only <частина назви сценарію>]
import { createServer } from 'vite';
import { chromium } from 'playwright';

const ONLY = process.argv.includes('--only') ? process.argv[process.argv.indexOf('--only') + 1] : null;
const server = await createServer({ server: { port: 5500 + Math.floor(Math.random() * 100) }, logLevel: 'error' });
await server.listen();
const base = server.resolvedUrls.local[0];
const browser = await chromium.launch({
  headless: true,
  executablePath: process.env.CHROME_PATH || undefined,
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});

// Кожен сценарій виконується в сторінці; повертає список провалів (рядки). Помічники — у window.__t (див. prepare).
const SCENARIOS = {
  'cave: рослина й сердечко': {
    query: '',
    run: async () => {
      const { scene, sp, names, until, noSpikes } = window.__t;
      const bad = [];
      sp.pendingPlants = 1;
      if (!(await until(() => names.includes('Plant'), 8000))) bad.push('рослина не сіла на місце шипа');
      if (sp.pendingPlants !== 0) bad.push(`pendingPlants = ${sp.pendingPlants}`);
      scene.health = { ...scene.health, lives: scene.health.lives - 1 };
      sp.heartState = { nextAt: 0, lastFight: null };
      const heart = () => scene.pickups.getChildren().some((p) => p.active && p.kind === 'heart');
      if (!(await until(heart, 8000))) bad.push('сердечко не з\'явилось');
      // фідбек-9: гаряче джерело — після павучихи; дотик лікує до максимуму, раз
      for (const p of scene.pickups.getChildren().slice()) p.destroy();
      noSpikes();
      scene.killedAtSec = 1;
      sp.springState = { startedAt: 0, nextAt: 0, chance: 1, quietSec: 0 };
      const spring = () => scene.pickups.getChildren().find((p) => p.active && p.kind === 'spring');
      if (!(await until(spring, 8000))) bad.push('гаряче джерело не з\'явилось');
      else {
        // на стіну гравця, чашею на висоту слизака (той самий клас, що створив SpawnDirector)
        const Spring = spring().constructor;
        spring().destroy();
        const sg = new Spring(scene, scene.player.side, scene.player.baseY - 40);
        scene.pickups.add(sg);
        sg.fitBody();
        sg.scrollsWithWorld = false;
        scene.health = { ...scene.health, lives: 1 };
        if (!(await until(() => scene.health.lives === scene.maxLives, 3000))) bad.push(`джерело не вилікувало: ${scene.health.lives}/${scene.maxLives}`);
        else if (!sg.used || !sg.active) bad.push('джерело не позначене використаним / зникло');
      }
      return bad;
    },
  },
  // біом 5: усі моби трави, вершник → лучник, вибух Пшикача (−3, тимчасове серце бере 1), ніч
  'grass: Волохань, лучник, вершник → лучник, Пшикач, ніч': {
    query: '?grass=1',
    run: async () => {
      const { scene, sp, names, until, count } = window.__t;
      const { BALANCE } = await import('/src/config/balance.js');
      const { giveTempHeart } = await import('/src/systems/Health.js');
      const bad = [];
      for (const t of ['hairySpider', 'archer', 'puffball', 'rider']) sp.spawnGrass(t);
      for (const n of ['HairySpider', 'Archer', 'Puffball', 'Rider']) if (count(n) !== 1) bad.push(`${n}: ${count(n)}`);
      sp.spawnGrass('puffball');
      sp.spawnGrass('rider');
      if (count('Puffball') !== 1 || count('Rider') !== 1) bad.push('другий Пшикач/вершник при живому першому');
      sp.spawnGrass('norytsia'); // контент-18: не більше maxAlive (1)
      sp.spawnGrass('norytsia');
      if (count('Norytsia') !== 1) bad.push(`Нориця: ${count('Norytsia')} замість 1`);
      if (scene.hazards.getChildren().some((h) => h.active && h.texture.key !== 'thornBush')) bad.push('шипи трави — не колючі кущі');
      // вершник: після spiderHp шкоди — лучник з рештою HP
      const rider = scene.enemies.getChildren().find((e) => e.active && e.rider);
      const hp0 = rider.hp;
      rider.takeHit(Math.ceil(hp0 * (BALANCE.enemies.rider.spiderHp / BALANCE.enemies.rider.hp)), null, scene.nowMs);
      if (rider.active) bad.push('вершник не втратив павука');
      if (count('Archer') !== 2) bad.push(`лучник не лишився (Archer: ${count('Archer')})`);
      const archer = scene.enemies.getChildren().filter((e) => e.active && e.archer).at(-1);
      if (archer && archer.hp >= hp0) bad.push(`лучник з ${archer.hp} HP`);
      // лучник стріляє стрілою
      if (!(await until(() => scene.enemyProjectiles.getChildren().some((p) => p.active && p.texture.key === 'arrow'), 9000))) bad.push('стріл немає');
      // Пшикач впритул: −3; тимчасове серце бере 1
      const puff = scene.enemies.getChildren().find((e) => e.active && e.puffball);
      puff.setPosition(scene.player.x, scene.player.y);
      scene.health = giveTempHeart({ ...scene.health, lives: 3, invulnerableUntil: 0 }, scene.nowMs, 15000);
      puff.explode();
      if (scene.health.lives !== 1) bad.push(`після вибуху впритул з тимчасовим серцем життів ${scene.health.lives}, чекали 1`);
      scene.health = { ...scene.health, lives: 3, invulnerableUntil: Infinity };
      // ніч
      const dn = scene.biomes.dayNight;
      if (!dn) bad.push('дня/ночі немає');
      else {
        dn.startMs = scene.nowMs - BALANCE.grass.night.dayMs - BALANCE.grass.night.fadeMs - 100;
        await until(() => dn.dark > BALANCE.grass.night.alpha - 0.01, 3000);
        if (Math.abs(dn.dark - BALANCE.grass.night.alpha) > 0.01) bad.push(`ніч: темрява ${dn.dark}`);
        if (dn.sun.visible) bad.push('уночі видно сонце');
      }
      return bad;
    },
  },
  'winter (коло 1): пінгвіни парою, Санта, подарунок': {
    query: '?winter=1&loop=1',
    run: async () => {
      const { scene, sp, names, until, count } = window.__t;
      const bad = [];
      sp.spawnPenguins();
      if (count('Penguin') !== 1) bad.push(`одразу пінгвінів ${count('Penguin')}, чекали 1`);
      if (!(await until(() => count('Penguin') === 2, 3000))) bad.push(`пари немає: пінгвінів ${count('Penguin')}`);
      const { overrideRand } = await import('/src/systems/Rng.js'); // гра бере rand() із seed, не Math.random
      overrideRand(() => 0); // Санта — шанс; тут потрібна сама гілка
      sp.santaState = { nextCheckAt: 0 };
      sp.giftState = { nextAt: 0 };
      const gifts0 = scene.pickups.getChildren().length;
      try {
        sp.spawnWinterExtras();
        sp.spawnGift();
      } finally {
        overrideRand(null);
      }
      if (!names.includes('Santa')) bad.push('Санта не з\'явився');
      if (scene.pickups.getChildren().length !== gifts0 + 1) bad.push('подарунок не з\'явився');
      // патч 2026-12-25: Санта кидає 2–5 подарунків, їх можна підібрати; збитий — феєрверк і рівень
      const santa = scene.enemies.getChildren().find((e) => e.active && e.type === 'santa');
      if (santa) {
        const { pickUpGift } = await import('/src/game/Gifts.js');
        const planned = santa.dropsLeft;
        santa.hp = 1e6; // щоб слизак не збив його раніше за перевірку
        if (planned < 2 || planned > 5) bad.push(`Санта має ${planned} подарунків`);
        santa.nextDropAt = 0;
        santa.setPosition(scene.scale.width / 2, santa.y);
        const drop = () => scene.pickups.getChildren().find((p) => p.active && p.santa);
        if (!(await until(drop, 3000))) bad.push('Санта не кинув подарунок');
        else {
          scene.health = { ...scene.health, invulnerableUntil: 0 };
          for (const g of [{ kind: 'steps', amount: 7 }, { kind: 'shield', amount: 0 }]) {
            const d = drop();
            const again = new d.constructor(scene, 300, 300);
            again.santa = g;
            pickUpGift(scene, again);
            if (again.active) bad.push(`подарунок Санти (${g.kind}) не підібрано`);
          }
          if (scene.health.invulnerableUntil <= scene.nowMs) bad.push('подарунок Санти: щит не ввімкнувся');
          scene.health = { ...scene.health, invulnerableUntil: Infinity };
        }
        // gainXp тут заглушка (prepare) — ловимо виклик: рівно до рівня й лише після феєрверку
        let given = null;
        const stub = scene.gainXp;
        scene.gainXp = (n, boss, from) => { if (from === 'santa') given = n; };
        const { xpToNext } = await import('/src/systems/Progression.js');
        const need = xpToNext(scene.progression.level) - scene.progression.xp;
        santa.takeHit(santa.hp + 1, null, scene.nowMs, 'start');
        if (given !== null) bad.push('рівень за Санту — до феєрверку');
        if (!(await until(() => given !== null, 6000))) bad.push('за Санту немає рівня');
        else if (given !== need) bad.push(`за Санту ${given} досвіду, чекали ${need}`);
        scene.gainXp = stub;
      }
      // снігова куля (фідбек-6 п.15): з розкладу, на стіні без гравця, котиться вниз і росте
      sp.spawnState = { ...sp.spawnState, nextAt: { snowball: 0 } };
      sp.spawnEnemies();
      const ball = scene.enemies.getChildren().find((e) => e.snowball);
      if (!ball) bad.push('снігова куля не з\'явилась');
      else {
        if (ball.side === scene.player.side) bad.push('снігова куля на стіні гравця');
        const y0 = ball.y;
        const s0 = ball.scaleX;
        await new Promise((r) => setTimeout(r, 1200));
        if (ball.active && !(ball.y > y0 && ball.scaleX > s0)) bad.push(`куля не котиться / не росте: y ${y0}→${ball.y}, розмір ${s0}→${ball.scaleX}`);
      }
      return bad;
    },
  },
  // фідбек-14 етап 3: свій подарунок біому — спрайт giftBamboo, ваги без Шагів
  'bamboo: подарунок біому': {
    query: '?bamboo=1',
    run: async () => {
      const { scene, sp } = window.__t;
      const bad = [];
      if (sp.giftCfg?.sprite !== 'giftBamboo') bad.push(`подарунок біому ${sp.giftCfg?.sprite}, чекали giftBamboo`);
      sp.giftState = { nextAt: 0 };
      const stage = scene.stage;
      scene.stage = 'before'; // біля боса подарунків немає — тут потрібна сама гілка появи
      sp.spawnGift();
      scene.stage = stage;
      const gift = scene.pickups.getChildren().find((p) => p.active && p.texture.key === 'giftBamboo');
      if (!gift) bad.push("подарунок не з'явився");
      else if (gift.weights?.steps) bad.push('подарунок біому дає Шаги');
      return bad;
    },
  },
  // фідбек-14 етап 3: свій подарунок біому — спрайт giftLava, ваги без Шагів
  'lava: подарунок біому': {
    query: '?lava=1',
    run: async () => {
      const { scene, sp } = window.__t;
      const bad = [];
      if (sp.giftCfg?.sprite !== 'giftLava') bad.push(`подарунок біому ${sp.giftCfg?.sprite}, чекали giftLava`);
      sp.giftState = { nextAt: 0 };
      const stage = scene.stage;
      scene.stage = 'before'; // біля боса подарунків немає — тут потрібна сама гілка появи
      sp.spawnGift();
      scene.stage = stage;
      const gift = scene.pickups.getChildren().find((p) => p.active && p.texture.key === 'giftLava');
      if (!gift) bad.push("подарунок не з'явився");
      else if (gift.weights?.steps) bad.push('подарунок біому дає Шаги');
      return bad;
    },
  },
  // фідбек-14 етап 3: свій подарунок біому — спрайт giftGrass, ваги без Шагів
  'grass: подарунок біому': {
    query: '?grass=1',
    run: async () => {
      const { scene, sp } = window.__t;
      const bad = [];
      if (sp.giftCfg?.sprite !== 'giftGrass') bad.push(`подарунок біому ${sp.giftCfg?.sprite}, чекали giftGrass`);
      sp.giftState = { nextAt: 0 };
      const stage = scene.stage;
      scene.stage = 'before'; // біля боса подарунків немає — тут потрібна сама гілка появи
      sp.spawnGift();
      scene.stage = stage;
      const gift = scene.pickups.getChildren().find((p) => p.active && p.texture.key === 'giftGrass');
      if (!gift) bad.push("подарунок не з'явився");
      else if (gift.weights?.steps) bad.push('подарунок біому дає Шаги');
      return bad;
    },
  },
  // фідбек-14 етап 3: свій подарунок біому — спрайт giftHell, ваги без Шагів
  'hell: подарунок біому': {
    query: '?hell=1',
    run: async () => {
      const { scene, sp } = window.__t;
      const bad = [];
      if (sp.giftCfg?.sprite !== 'giftHell') bad.push(`подарунок біому ${sp.giftCfg?.sprite}, чекали giftHell`);
      sp.giftState = { nextAt: 0 };
      const stage = scene.stage;
      scene.stage = 'before'; // біля боса подарунків немає — тут потрібна сама гілка появи
      sp.spawnGift();
      scene.stage = stage;
      const gift = scene.pickups.getChildren().find((p) => p.active && p.texture.key === 'giftHell');
      if (!gift) bad.push("подарунок не з'явився");
      else if (gift.weights?.steps) bad.push('подарунок біому дає Шаги');
      return bad;
    },
  },
  // фідбек-14 етап 3: лучник не стріляє, поки чужа стріла вже летить у гравця; потім стріляє
  'grass: один снаряд у гравця': {
    query: '?grass=1',
    run: async () => {
      const { scene } = window.__t;
      const bad = [];
      const { default: Archer } = await import('/src/entities/Archer.js');
      const { default: Arrow } = await import('/src/entities/Arrow.js');
      scene.health = { ...scene.health, invulnerableUntil: scene.nowMs + 60000 };
      const side = scene.player.side === 'left' ? 'right' : 'left';
      const archer = scene.spawnEnemy(new Archer(scene, side, Math.max(scene.player.y - 300, 60)));
      const mine = () => scene.enemyProjectiles.getChildren().filter((p) => p.active && p.owner === archer).length;
      const foreign = new Arrow(scene, scene.player.x, scene.player.y - 150);
      scene.enemyProjectiles.add(foreign);
      foreign.launch(scene.player.x, scene.player.y, 400);
      const now = scene.nowMs;
      archer.windupAt = now;
      archer.nextFireAt = now;
      archer.fire(now, 1);
      if (mine() !== 0) bad.push('лучник вистрілив, хоча чужа стріла вже летить у гравця');
      if (archer.windupAt === null) bad.push('підказка пострілу зникла під час очікування');
      foreign.destroy();
      archer.nextFireAt = now;
      archer.fire(now, 1);
      if (mine() !== 1) bad.push(`без чужої стріли лучник не вистрілив (${mine()})`);
      return bad;
    },
  },
  // фідбек-11: левиця в бамбуку — свій скін і HP; лавова куля — скін, HP і не разом із краплею
  'bamboo: туманна левиця': {
    query: '?bamboo=1',
    run: async () => {
      const { scene, sp } = window.__t;
      const bad = [];
      const B = { sprite: 'lionBamboo', hp: 18 }; // = BALANCE.bamboo.lion (сценарій живе в сторінці)
      sp.spawnState = { ...sp.spawnState, nextAt: { lion: 0 } };
      sp.spawnEnemies();
      const lion = scene.enemies.getChildren().find((e) => e.active && e.type === 'lion');
      if (!lion) bad.push('левиця в бамбуку не з\'явилась');
      else {
        if (lion.texture.key !== B.sprite) bad.push(`скін левиці ${lion.texture.key}, чекали ${B.sprite}`);
        if (lion.hp < B.hp) bad.push(`HP левиці ${lion.hp}, чекали ≥ ${B.hp}`);
        if (lion.side === scene.player.side) bad.push('левиця на стіні гравця');
      }
      return bad;
    },
  },
  'lava: лавова куля': {
    query: '?lava=1',
    run: async () => {
      const { scene, sp } = window.__t;
      const bad = [];
      const L = { sprite: 'lavaBall', hp: 45 }; // = BALANCE.lava.ball
      const balls = () => scene.enemies.getChildren().filter((e) => e.active && e.lavaBall);
      for (const e of balls()) e.destroy();
      sp.walkerQueue = [{ type: 'drop', dropSide: 'left', until: scene.nowMs + 99999, id: 'x' }];
      sp.spawnState = { ...sp.spawnState, nextAt: { snowball: 0 } };
      sp.spawnSnowball();
      if (balls().length) bad.push('лавова куля з\'явилась, поки крапля в черзі');
      if (!sp.lavaWaiting.includes('ball')) bad.push('лавова куля не стала в чергу'); // патч 2026-12-26b
      sp.walkerQueue = [];
      for (const e of scene.enemies.getChildren().slice()) if (e.salamander) e.destroy();
      for (const h of scene.hazards.getChildren().slice()) if (h.lavaDrop) h.destroy();
      sp.dropAt = Infinity;
      sp.lavaWaiting = ['ball'];
      sp.spawnLavaDrop(); // стіна вільна — її черга
      const ball = balls()[0];
      if (!ball) bad.push('лавова куля не з\'явилась');
      else {
        if (ball.texture.key !== L.sprite) bad.push(`скін кулі ${ball.texture.key}, чекали ${L.sprite}`);
        if (ball.hp < L.hp) bad.push(`HP кулі ${ball.hp}, чекали ≥ ${L.hp}`);
        if (!sp.lavaWallBusy) bad.push('куля котиться, а стіна не зайнята — крапля може піти на іншу');
      }
      return bad;
    },
  },
  'bamboo: ніндзя з черги': {
    query: '?bamboo=1',
    run: async () => {
      const { scene, sp, names, noSpikes, until } = window.__t;
      const bad = [];
      for (const e of scene.enemies.getChildren().slice()) if (e.ninja) e.destroy();
      sp.walkerQueue = [];
      sp.requestNinja();
      if (sp.walkerQueue.length !== 1) bad.push(`у черзі ${sp.walkerQueue.length}, чекали 1`);
      sp.requestNinja();
      if (sp.walkerQueue.length !== 1) bad.push('другий ніндзя став у чергу');
      noSpikes();
      sp.stepWalkers();
      if (!names.includes('Ninja')) bad.push('ніндзя не з\'явився на вільній стіні');
      if (sp.walkerQueue.length) bad.push('черга не спорожніла');
      // фідбек-6 п.10: після кидка ніндзя перескакує на протилежну стіну
      const ninja = scene.enemies.getChildren().find((e) => e.ninja);
      // у хмарі туман бамбука гальмує гру в рази (див. bosstest) — чекаємо щедро
      const side0 = ninja?.side;
      if (ninja && !(await until(() => ninja.teleported, 20000))) bad.push(`ніндзя не перескочив: active ${ninja.active} thrown ${ninja.thrown} tp ${ninja.teleportAt} now ${scene.nowMs} paused ${scene.paused}`);
      else if (ninja && (ninja.side === side0 || !ninja.harmless)) bad.push(`після перескоку стіна ${ninja.side} (була ${side0}), harmless ${ninja.harmless}`);
      return bad;
    },
  },
  'lava (коло 1): саламандра, крапля, черга, уламки іскри': {
    query: '?lava=1&loop=1',
    run: async () => {
      const { scene, sp, names, noSpikes, count, until } = window.__t;
      const bad = [];
      const wipe = () => {
        for (const e of scene.enemies.getChildren().slice()) if (e.salamander) e.destroy();
        noSpikes();
        sp.walkerQueue = [];
        sp.lavaWaiting = [];
      };
      wipe();
      sp.requestSalamander();
      sp.stepWalkers();
      if (!names.includes('Salamander')) bad.push('саламандра не з\'явилась');
      if (!sp.lavaWallBusy) bad.push('lavaWallBusy = false при живій саламандрі');
      // фідбек-9: саламандра на стіні без гравця, струмінь униз по ЇЇ стіні
      const sal = scene.enemies.getChildren().find((e) => e.active && e.salamander);
      if (sal && sal.side === scene.player.side) bad.push('саламандра на стіні гравця');
      if (sal) {
        sal.nextAt = 0;
        if (!(await until(() => sal.state === 'breath' || sal.state === 'warn', 3000))) bad.push('саламандра не дає лінії');
        else if (sal.beam && Math.abs(sal.beam.angle) !== 90) bad.push(`струмінь не вертикальний: кут ${sal.beam.angle}`);
      }
      wipe();
      sp.dropAt = 0;
      sp.spawnLavaDrop();
      if (sp.walkerQueue[0]?.type !== 'drop') bad.push('крапля не стала в чергу');
      sp.stepWalkers();
      const drop = scene.hazards.getChildren().find((h) => h.active && h.lavaDrop);
      if (!drop) bad.push('крапля не з\'явилась');
      sp.requestSalamander(); // стіна зайнята краплею — має чекати
      if (!sp.lavaWaiting.includes('salamander')) bad.push('саламандра не чекає, поки летить крапля');
      drop?.destroy();
      sp.spawnLavaDrop(); // її черга
      if (sp.walkerQueue[0]?.type !== 'salamander' || sp.lavaWaiting.length) bad.push('саламандра не дочекалась черги');
      sp.walkerQueue = [];
      sp.splitSpark(180, 200);
      if (count('Sparkling') < 1) bad.push('іскра не розпалась');
      return bad;
    },
  },
  // фідбек-14 етап 4: властивості кола для трави й пекла
  'grass (коло 1): лучник — дві стріли, волохань — 2 повернення': {
    query: '?grass=1&loop=1',
    run: async () => {
      const { scene, sp, until } = window.__t;
      const bad = [];
      sp.spawnEnemies = () => {}; // лише наші вороги: чужі снаряди блокують постріл (FireRule)
      const wipe = () => {
        for (const e of scene.enemies.getChildren().slice()) e.destroy();
        for (const p of scene.enemyProjectiles.getChildren().slice()) p.destroy();
      };
      wipe();
      sp.spawnGrass('archer');
      const archer = scene.enemies.getChildren().find((e) => e.active && e.archer);
      if (!archer) bad.push('лучник не з\'явився');
      else {
        if (archer.trait?.arrows !== 2) bad.push(`trait лучника: ${JSON.stringify(archer.trait)}`);
        const seen = new Set();
        const arrows = () => {
          for (const p of scene.enemyProjectiles.getChildren()) if (p.owner === archer) seen.add(p);
          return seen.size >= 2;
        };
        if (!(await until(arrows, 9000))) bad.push(`лучник випустив ${seen.size} стріл замість 2`);
      }
      wipe();
      sp.spawnGrass('hairySpider');
      const sp1 = scene.enemies.getChildren().find((e) => e.active && e.type === 'hairySpider');
      if (!sp1) bad.push('волохань не з\'явився');
      else if (sp1.returnsLeft !== 2 || sp1.windupMs !== 300) bad.push(`волохань: returns ${sp1.returnsLeft}, windup ${sp1.windupMs}`);
      return bad;
    },
  },
  'hell (коло 1): лють усієї групи, віяло духа': {
    query: '?hell=1&loop=1',
    run: async () => {
      const { scene, sp, until } = window.__t;
      const bad = [];
      sp.spawnEnemies = () => {};
      const wipe = () => {
        for (const e of scene.enemies.getChildren().slice()) e.destroy();
        for (const p of scene.enemyProjectiles.getChildren().slice()) p.destroy();
      };
      const pigs = () => scene.enemies.getChildren().filter((e) => e.active && e.pig);
      for (let i = 0; i < 30 && pigs().length < 2; i++) {
        wipe();
        sp.spawnHell('pigZombie');
      }
      const group = pigs();
      if (group.length < 2) bad.push('група з 2+ свинорилів не вийшла за 30 спроб');
      else {
        group[0].takeHit(1, null, scene.nowMs);
        const calm = group.filter((p) => p.active && !p.raging).length;
        if (calm) bad.push(`поранили одного — спокійних лишилось ${calm} з ${group.length}`);
      }
      wipe();
      for (let i = 0; i < 4; i++) sp.spawnHell('kiptyukh'); // контент-18: не більше maxAlive (2)
      const smoke = scene.enemies.getChildren().filter((e) => e.active && e.kiptyukh).length;
      if (smoke !== 2) bad.push(`Кіптюх: ${smoke} замість maxAlive 2`); // = BALANCE.enemies.kiptyukh.maxAlive
      wipe();
      sp.spawnHell('fireSpirit');
      const spirit = scene.enemies.getChildren().find((e) => e.active && e.spirit);
      if (!spirit) bad.push('дух не з\'явився');
      else {
        const born = new Map();
        const fan = () => {
          for (const p of scene.enemyProjectiles.getChildren()) {
            if (p.owner !== spirit || born.has(p) || !p.body) continue;
            born.set(p, { at: scene.nowMs, deg: Math.round((Math.atan2(p.body.velocity.y, p.body.velocity.x) * 180) / Math.PI) });
          }
          return born.size >= 3;
        };
        if (!(await until(fan, 12000))) bad.push(`дух випустив ${born.size} куль замість віяла з 3`);
        else {
          const first3 = [...born.values()].slice(0, 3);
          const times = first3.map((b) => b.at);
          if (Math.max(...times) - Math.min(...times) > 50) bad.push(`кулі не разом: ${times.join(', ')}`);
          const angles = first3.map((b) => b.deg);
          if (new Set(angles).size < 3) bad.push(`кулі в один бік: ${angles.join(', ')}`);
        }
      }
      return bad;
    },
  },
};

/** Готує сторінку: слизак безсмертний, рівні не ростуть (вікно карток ставить гру на паузу), імена створених ворогів. */
function prepare() {
  const scene = window.game.scene.getScene('Game');
  scene.health = { ...scene.health, invulnerableUntil: Infinity };
  scene.gainXp = () => {};
  const names = [];
  const spawnEnemy = scene.spawnEnemy.bind(scene);
  scene.spawnEnemy = (e) => {
    names.push(e.constructor.name);
    return spawnEnemy(e);
  };
  const wait = (ms) => new Promise((res) => setTimeout(res, ms));
  window.__t = {
    scene,
    sp: scene.spawner,
    names,
    count: (n) => names.filter((x) => x === n).length,
    noSpikes: () => scene.hazards.clear(true, true),
    until: async (fn, ms) => {
      for (const t0 = Date.now(); Date.now() - t0 < ms; await wait(50)) if (fn()) return true;
      return fn();
    },
  };
}

const failures = [];
for (const [name, sc] of Object.entries(SCENARIOS).filter(([n]) => !ONLY || n.includes(ONLY))) {
  const page = await browser.newPage({ viewport: { width: 360, height: 640 } });
  const errs = [];
  page.on('pageerror', (e) => errs.push(String(e)));
  page.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
  let bad = [];
  try {
    await page.goto(`${base}${sc.query}`);
    let started = false;
    for (let i = 0; i < 60 && !started; i++) {
      started = await page.evaluate(() => {
        const s = window.game?.scene.getScene('Game');
        return Boolean(s) && window.game.scene.isActive('Game') && s.elapsedSec > 1 && !s.paused;
      });
      if (!started) {
        await page.mouse.click(180, 320);
        await page.waitForTimeout(300);
      }
    }
    if (!started) throw new Error('гра не стартувала');
    await page.evaluate(prepare);
    bad = await page.evaluate(sc.run);
    const after = await page.evaluate(async () => {
      const wait = (ms) => new Promise((res) => setTimeout(res, ms));
      await wait(1500); // нові сутності встигають зробити кілька кроків
      const f0 = window.game.loop.frame;
      await wait(600);
      return { frames: window.game.loop.frame - f0, crash: /Гра зламалась/.test(document.body.innerText) };
    });
    if (after.frames <= 0) bad.push('кадри стали');
    if (after.crash) bad.push('екран «Гра зламалась»');
  } catch (e) {
    bad.push(e.message.split('\n')[0]);
  }
  if (errs.length) bad.push(`помилки: ${errs.slice(0, 3).join(' | ')}`);
  if (bad.length) failures.push(`${name}: ${bad.join('; ')}`);
  console.log(`${name} — ${bad.length ? 'ПРОВАЛ: ' + bad.join('; ') : 'ок'}`);
  await page.close();
}
await browser.close();
await server.close();
if (failures.length) {
  console.log(`\nspawntest: ПРОВАЛ\n${failures.join('\n')}`);
  process.exit(1);
}
console.log(`\nspawntest: OK — ${Object.keys(SCENARIOS).length} сценарії, помилок немає`);
