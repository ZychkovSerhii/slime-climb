// Страховка патча 2026-12-26b у браузері: сітка павучихи й бурульки ведмедя на 1-му колі з половини HP, газ «Смороду»,
// кульова блискавка, борщ після боса, розміри ворогів і подарунка. Черга лавової кулі — у spawntest.
// Використання: node scripts/patch1226btest.mjs [назва розділу] [--shots — знімки в docs/patch-2026-12-26b]
import { createServer } from 'vite';
import { chromium } from 'playwright';

const args = process.argv.slice(2);
const shots = args.includes('--shots') ? 'docs/patch-2026-12-26b' : null; // знімки «після»
const only = args.find((a) => !a.startsWith('--')) ?? null;
const server = await createServer({ server: { port: 6100 + Math.floor(Math.random() * 100) }, logLevel: 'error' });
await server.listen();
const base = server.resolvedUrls.local[0];
const browser = await chromium.launch({
  headless: true,
  executablePath: process.env.CHROME_PATH || undefined,
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});
const failures = [];

/** Забіг з параметрами URL: меню пройдено, слизак безсмертний лише там, де це ставить сам розділ. */
async function run(name, query, inPage) {
  if (only && only !== name) return;
  const ctx = await browser.newContext({ viewport: { width: 393, height: 873 } });
  await ctx.route((u) => !['localhost', '127.0.0.1'].includes(u.hostname), (r) => r.abort());
  const page = await ctx.newPage();
  const errs = [];
  page.on('pageerror', (e) => errs.push(e.message));
  // знімок із розділу: гра на мить завмирає, щоб кадр був саме той
  await page.exposeFunction('shot', async (file) => {
    if (shots) await page.screenshot({ path: `${shots}/${file}.png` });
  });
  try {
    await page.goto(base + query);
    await page.waitForFunction(() => window.game?.scene.isActive('Menu'), null, { timeout: 30000 });
    await page.evaluate(async () => {
      (await import('/src/patchnotes/index.js')).patchNotes().close();
      (await import('/src/firstnick/index.js')).firstNick?.().close?.();
      window.game.scene.getScene('Menu').scene.start('Game');
      window.wait = (ms) => new Promise((r) => setTimeout(r, ms));
      window.until = async (f, ms) => {
        const t0 = performance.now();
        while (performance.now() - t0 < ms) {
          if (f()) return true;
          await window.wait(40);
        }
        return false;
      };
    });
    await page.waitForFunction(() => window.game.scene.isActive('Game') && window.game.scene.getScene('Game').elapsedSec > 0.3, null, { timeout: 20000 });
    await page.evaluate(() => {
      const s = window.game.scene.getScene('Game');
      s.health = { ...s.health, lives: 1, invulnerableUntil: Number.MAX_SAFE_INTEGER };
      s.gainXp = () => {}; // вікно рівня не ставить паузу
      window.freeze = async (file) => {
        window.game.scene.pause('Game');
        await window.wait(120);
        await window.shot(file);
        window.game.scene.resume('Game');
      };
      window.boss = (type) => s.enemies.getChildren().find((e) => e.active && e.type === type);
    });
    const bad = await page.evaluate(inPage);
    for (const b of bad) failures.push(`${name}: ${b}`);
  } catch (e) {
    failures.push(`${name}: ${e.message}`);
  }
  if (errs.length) failures.push(`${name}: помилки сторінки ${errs.slice(0, 3).join(' | ')}`);
  await ctx.close();
}

// На 1-му колі атаки 2-го кола відкриваються лише з половини HP (і не раніше)
await run('spiderNet', '?boss=1', async () => {
  const s = window.game.scene.getScene('Game');
  if (!(await window.until(() => window.boss('boss') && s.stage === 'fight', 25000))) return ['павучиха не з\'явилась'];
  const b = window.boss('boss');
  const out = [];
  await window.until(() => b.state !== 'enter', 8000);
  if (b.enhanced) out.push('перевіряємо 1-ше коло, а павучиха посилена');
  for (let i = 0; i < 12; i++) b.nextAttack();
  if (b.netNo) out.push('сітка до половини HP');
  b.hp = b.maxHp * 0.5;
  for (let i = 0; i < 12 && b.state !== 'net'; i++) b.nextAttack();
  if (b.state !== 'net') return [...out, `сітки немає: стан ${b.state}`];
  if (!(await window.until(() => s.enemyProjectiles.getChildren().some((p) => p.type === 'webNet'), 4000))) out.push('сітка не полетіла');
  else {
    await window.wait(250);
    await window.freeze('spider-net');
  }
  return out;
});

await run('bearIcicles', '?bear=1', async () => {
  const s = window.game.scene.getScene('Game');
  if (!(await window.until(() => window.boss('bear') && s.stage === 'fight', 25000))) return ['ведмідь не з\'явився'];
  const b = window.boss('bear');
  const out = [];
  if (!(await window.until(() => b.act === 'crawl', 8000))) out.push(`ведмідь не поповз: ${b.act}`);
  if (b.icicles.length || b.halfHit) out.push('бурульки до половини HP');
  b.hp = b.maxHp * 0.5;
  if (!(await window.until(() => b.icicles.length > 0, 15000))) return [...out, 'бурульок немає'];
  await window.until(() => s.enemyProjectiles.getLength() > 1, 3000);
  await window.freeze('bear-icicles');
  return out;
});

await run('stench', '?seed=5&cards=loot:stench', async () => {
  const s = window.game.scene.getScene('Game');
  const part = () => s.loot.parts?.find?.((p) => p.stenchGas) ?? Object.values(s.loot).find((p) => p?.stenchGas);
  if (!(await window.until(() => part(), 5000))) return ['газу немає'];
  await window.wait(1500);
  const gas = part().stenchGas;
  const out = [];
  const seen = gas.puffs.filter((p) => p.img.alpha > 0.1).length;
  if (seen < 5) out.push(`видно лише ${seen} клубів`);
  const far = gas.puffs.filter((p) => Math.hypot(p.img.x - s.player.x, p.img.y - s.player.y) > gas.radius + 60);
  if (far.length) out.push(`клуби далеко за межею дії: ${far.length}`);
  await window.freeze('stench');
  return out;
});

await run('ballLightning', `?seed=5&weapon=lightning&cards=${Array(14).fill('upgrade:lightning').join(',')}`, async () => {
  const s = window.game.scene.getScene('Game');
  const { default: Bat } = await import('/src/entities/Bat.js');
  const out = [];
  s.spawnEnemies = () => {};
  let hits = 0;
  let ball = null;
  const bat = new Bat(s, { biome: 'cave' });
  s.spawnEnemy(bat);
  const pin = () => { if (bat.active) { bat.hp = 1e6; bat.setPosition(360, 500); bat.body.setVelocity(0, 0); } };
  s.events.on('postupdate', pin);
  if (!(await window.until(() => (ball = s.combat.balls[0]), 15000))) return ['кульова блискавка не з\'явилась за 15 с'];
  const zap = ball.zap.bind(ball);
  ball.zap = () => { hits += 1; zap(); };
  await window.wait(200);
  await window.freeze('ball-lightning');
  if (!(await window.until(() => !s.combat.balls.includes(ball), 6000))) out.push('куля не згасла');
  if (hits !== 4) out.push(`ударів кулі ${hits}, чекали 4`);
  s.events.off('postupdate', pin);
  return out;
});

await run('borscht', '?seed=5&cards=loot:borscht', async () => {
  const s = window.game.scene.getScene('Game');
  await window.until(() => s.progression.relics.includes('borscht'), 4000);
  s.health = { ...s.health, lives: 1 };
  s.loot.onBossKilled('spider');
  return s.health.lives === s.maxLives ? [] : [`після боса життів ${s.health.lives} з ${s.maxLives}`];
});

await run('sizes', '?seed=5', async () => {
  const s = window.game.scene.getScene('Game');
  const load = async (n) => (await import(`/src/entities/${n}.js`)).default;
  const out = [];
  const [Archer, Norytsia, PigZombie, Gift] = await Promise.all(['Archer', 'Norytsia', 'PigZombie', 'Gift'].map(load));
  s.spawnEnemies = () => {};
  s.combat.autoFire = () => {};
  for (const e of s.enemies.getChildren().slice()) e.destroy();
  const list = { archer: new Archer(s, 'right'), norytsia: new Norytsia(s), pigZombie: new PigZombie(s, 'left', 300) };
  for (const [name, e] of Object.entries(list)) {
    s.spawnEnemy(e);
    if (Math.abs(e.scaleY - 1.2) > 0.01) out.push(`${name}: масштаб ${e.scaleY}`);
  }
  if (list.pigZombie.hp !== 42) out.push(`свинорил: ${list.pigZombie.hp} HP`);
  const gift = new Gift(s, 360, 400, s.spawner.giftCfg ?? undefined);
  s.pickups.add(gift);
  if (Math.abs(gift.scaleX - 1.3) > 0.01) out.push(`подарунок: масштаб ${gift.scaleX}`);
  await window.wait(700);
  await window.freeze('sizes');
  return out;
});

await browser.close();
await server.close();
if (failures.length) {
  console.log(`patch1226btest: ПРОВАЛ\n- ${failures.join('\n- ')}`);
  process.exit(1);
}
console.log('patch1226btest: OK');
