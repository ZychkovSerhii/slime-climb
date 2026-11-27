// Страховка біому 6 «Пекло» (PR 1): справжня гра в браузері, без бота.
// Перевіряє: портал з'являється після Мерця (?portal=1), пропущений — новий через againSec, вхід — пекло (фон, стіни,
// лава замість шипів, тиша), свинорили групою на стіні без гравця, лють від шкоди (швидкість 700), удар тесаком
// на стіні гравця і порятунок стрибком, вогняний дух стріляє кулями, що підпалюють, підпал від лави, наприкінці пекла —
// бос Плаксій. Баланс НЕ перевіряє. Використання: node scripts/helltest.mjs (~1,5 хв)
import { createServer } from 'vite';
import { chromium } from 'playwright';

const server = await createServer({ server: { port: 5800 + Math.floor(Math.random() * 100) }, logLevel: 'error' });
await server.listen();
const base = server.resolvedUrls.local[0];
const browser = await chromium.launch({
  headless: true,
  executablePath: process.env.CHROME_PATH || undefined,
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'],
});

async function run() {
  const scene = window.game.scene.getScene('Game');
  const wait = (ms) => new Promise((res) => setTimeout(res, ms));
  const until = async (fn, ms) => {
    for (const t0 = Date.now(); Date.now() - t0 < ms; await wait(20)) if (fn()) return true;
    return fn();
  };
  const { BALANCE } = await import('/src/config/balance.js');
  const bad = [];
  const safe = () => (scene.health = { ...scene.health, lives: scene.maxLives, invulnerableUntil: Infinity });
  safe();
  scene.gainXp = () => {}; // без вікон рівня посеред перевірки
  const H = scene.hell;

  // 1) портал з'являється, пропущений — знову
  if (!(await until(() => H.portal?.active, 30000))) return ['портал не з\'явився'];
  if (Math.abs(H.portal.x - scene.scale.width / 2) > 1) bad.push(`портал не посеред проходу: x ${H.portal.x}`);
  if (H.portal.body.width > BALANCE.portal.bodyW + 1) bad.push(`хітбокс порталу ${H.portal.body.width} px`);
  const first = H.portal;
  first.y = scene.scale.height + 400; // пролетів повз: scrollObjects знищить
  if (!(await until(() => !first.active && H.goneAtSec !== null, 5000))) bad.push('пропущений портал не зник');
  const gone = scene.elapsedSec;
  if (!(await until(() => H.portal?.active && H.portal !== first, 20000))) bad.push('новий портал не з\'явився');
  else if (scene.elapsedSec - gone < BALANCE.portal.againSec - 0.3) bad.push(`новий портал зарано: ${(scene.elapsedSec - gone).toFixed(1)} с`);

  // 2) вхід: портал на слизака → пекло
  const before = new Set(scene.hazards.getChildren()); // кущі трави ще доїжджають — їх не рахуємо
  if (H.portal) {
    H.portal.setPosition(scene.player.x, scene.player.y);
    H.portal.body.reset(scene.player.x, scene.player.y);
  }
  if (!(await until(() => scene.biome === 'hell', 5000))) return [...bad, `пекло не почалось: біом ${scene.biome}, відрізок ${scene.seg.biome}`];
  if (H.portal) bad.push('портал лишився після входу');
  if (scene.stage !== 'calm') bad.push(`після входу не тиша: ${scene.stage}`);
  await wait(1700);
  if (scene.biomes.wallTiles[0].texture.key !== 'wallHell') bad.push(`стіна ${scene.biomes.wallTiles[0].texture.key}`);
  if (scene.biomes.bg.texture.key !== 'bgHell') bad.push(`фон ${scene.biomes.bg.texture.key}`);

  // 3) лава замість шипів
  if (!(await until(() => scene.hazards.getChildren().some((h) => h.active && h.burns), 15000))) bad.push('лави немає');
  if (scene.hazards.getChildren().some((h) => h.active && h.side && !h.burns && !before.has(h))) bad.push('у пеклі звичайні шипи');
  const lava = scene.hazards.getChildren().find((h) => h.active && h.burns);
  if (lava && Math.abs(lava.body.width - BALANCE.spikeHeight) > 1) bad.push(`хітбокс лави ${lava.body.width} px, чекали ${BALANCE.spikeHeight}`);

  // 4) свинорили групою на стіні без гравця
  const pigs = () => scene.enemies.getChildren().filter((e) => e.active && e.pig);
  if (!(await until(() => pigs().length > 0, 20000))) bad.push('свинорилів немає');
  else {
    const p0 = pigs();
    if (p0.some((p) => p.side === scene.player.side && p.y < 0)) bad.push('свинорил з\'явився на стіні гравця');
    // лють від шкоди
    const pig = p0[0];
    pig.takeHit(1, null, scene.nowMs);
    await wait(100);
    if (pig.active && !pig.raging) bad.push('свинорил не розлютився від шкоди');
    if (pig.active && Math.abs(Math.abs(pig.body.velocity.y) - BALANCE.enemies.pigZombie.rageSpeed * pig.speedMul(scene.nowMs)) > 1) bad.push(`швидкість люті ${pig.body.velocity.y}`);
  }

  // 5) тесак: свинорил на стіні гравця поруч — удар; стрибок рятує
  for (const e of scene.enemies.getChildren().slice()) e.destroy();
  for (const h of scene.hazards.getChildren().slice()) h.destroy();
  const { default: PigZombie } = await import('/src/entities/PigZombie.js');
  const hits = [];
  const realHurt = scene.hurtPlayer.bind(scene);
  scene.hurtPlayer = (...a) => {
    hits.push(scene.nowMs);
    return realHurt(...a);
  };
  const mkPig = () => {
    // 80 px вище: тіла не торкаються (дотик теж шкодить), але в межах reachPx
    const pg = scene.spawnEnemy(new PigZombie(scene, scene.player.side, scene.player.y - 80));
    pg.speedMul = () => 0; // стоїть поруч
    return pg;
  };
  await until(() => !scene.player.isJumping, 3000);
  let pg = mkPig();
  if (!(await until(() => hits.length > 0, 3000))) bad.push('тесак не вдарив гравця поруч');
  pg.destroy();
  hits.length = 0;
  await until(() => !scene.player.isJumping, 3000);
  pg = mkPig();
  if (!(await until(() => pg.windupAt !== null, 2000))) bad.push('замаху немає');
  scene.player.press();
  await wait(30);
  scene.player.release();
  await wait(BALANCE.enemies.pigZombie.windupMs + 200);
  if (hits.length) bad.push('стрибок не врятував від тесака');
  pg.destroy();
  scene.hurtPlayer = realHurt;

  // 6) вогняний дух: летить, спалахує, стріляє кулями, що підпалюють
  const { default: FireSpirit } = await import('/src/entities/FireSpirit.js');
  await until(() => !scene.player.isJumping, 3000);
  const sp = scene.spawnEnemy(new FireSpirit(scene, scene.scale.width / 2));
  const balls = () => scene.enemyProjectiles.getChildren().filter((b) => b.active && b.burns);
  if (!(await until(() => sp.mode === 'flare' || sp.mode === 'stand', 6000))) bad.push(`дух не долетів: ${sp.mode}`);
  if (!(await until(() => balls().length > 0, 4000))) bad.push('дух не стріляє');
  let maxBalls = 0;
  await until(() => {
    maxBalls = Math.max(maxBalls, balls().length);
    return sp.mode === 'reload';
  }, 4000);
  if (maxBalls < 2) bad.push(`куль у залпі ${maxBalls}`);
  sp.destroy();

  // 7) підпал: удар лавою — полум'я на слизаку
  scene.health = { ...scene.health, lives: scene.maxLives, invulnerableUntil: 0 };
  const { default: LavaPulse } = await import('/src/entities/LavaPulse.js');
  const lv = new LavaPulse(scene, scene.player.side, scene.player.y);
  scene.hazards.add(lv);
  lv.fitBody();
  if (!(await until(() => H.flame, 2000))) bad.push('лава не підпалила слизака');
  if (scene.health.lives !== scene.maxLives - 1) bad.push(`лава зняла ${scene.maxLives - scene.health.lives} життів`);
  safe();
  lv.destroy();
  await wait(BALANCE.hell.burn.burnMs + 300);
  if (H.flame) bad.push('полум\'я не згасло');

  // 8) наприкінці пекла — Плаксій (сам бій і вихід у печеру — plaksiytest / bosstest)
  if (scene.seg.boss !== 'plaksiy' || !Number.isFinite(scene.seg.atSec)) bad.push(`у пеклі бос ${scene.seg.boss}, atSec ${scene.seg.atSec}`);
  else if (Math.abs(scene.seg.atSec - scene.seg.startSec - BALANCE.plaksiy.afterSec) > 0.01) bad.push(`Плаксій через ${scene.seg.atSec - scene.seg.startSec} с`);
  return bad;
}

const page = await browser.newPage({ viewport: { width: 360, height: 640 } });
const errs = [];
page.on('pageerror', (e) => errs.push(String(e)));
page.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
let bad = [];
try {
  await page.goto(`${base}?portal=1&seed=3`);
  let started = false;
  for (let i = 0; i < 60 && !started; i++) {
    started = await page.evaluate(() => {
      const s = window.game?.scene.getScene('Game');
      return Boolean(s) && window.game.scene.isActive('Game') && s.elapsedSec > 0.3;
    });
    if (!started) {
      await page.mouse.click(180, 320);
      await page.waitForTimeout(300);
    }
  }
  if (!started) throw new Error('гра не стартувала');
  bad = await page.evaluate(run);
  const after = await page.evaluate(async () => {
    const wait = (ms) => new Promise((res) => setTimeout(res, ms));
    await wait(1500);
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
await browser.close();
await server.close();
if (bad.length) {
  console.log(`helltest: ПРОВАЛ\n${bad.join('\n')}`);
  process.exit(1);
}
console.log('helltest: OK — портал, повтор, вхід, лава, свинорили, лють, тесак, дух, підпал, Плаксій у розкладі');
