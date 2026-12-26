// Страховка патча 2026-12-26 у браузері: подарунок і сердечко не зникають перед босом; рівень, набраний за вагони
// потяга Шкодька, відкриває вікно картки й лікує.
// Використання: node scripts/patch1226test.mjs [назва розділу]
import { createServer } from 'vite';
import { chromium } from 'playwright';

const only = process.argv[2] ?? null;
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
    const bad = await page.evaluate(inPage);
    for (const b of bad) failures.push(`${name}: ${b}`);
  } catch (e) {
    failures.push(`${name}: ${e.message}`);
  }
  if (errs.length) failures.push(`${name}: помилки сторінки ${errs.slice(0, 3).join(' | ')}`);
  await ctx.close();
}

await run('gift', '?bear=1', async () => {
  const s = window.game.scene.getScene('Game');
  const { default: Gift } = await import('/src/entities/Gift.js');
  const { default: HeartPickup } = await import('/src/entities/HeartPickup.js');
  const out = [];
  s.health = { ...s.health, invulnerableUntil: Number.MAX_SAFE_INTEGER };
  s.spawner.giftState = null; // лише наші
  const gift = new Gift(s, s.scale.width / 2, 60);
  const heart = new HeartPickup(s, 'right', 60);
  s.pickups.addMultiple([gift, heart]);
  if (!(await window.until(() => s.stage === 'prep' || s.stage === 'fight', 15000))) return ['до боса не дійшло'];
  await window.wait(900); // довше за FADE_MS
  for (const [o, n] of [[gift, 'подарунок'], [heart, 'сердечко']]) {
    if (!o.active || !s.pickups.contains(o)) out.push(`${n} зник перед босом`);
  }
  if (!out.length) {
    const before = s.pickups.getLength();
    s.collectGift(gift);
    if (s.pickups.getLength() !== before - 1) out.push('подарунок біля боса не підбирається');
  }
  return out;
});

await run('train', '?shkodko=1', async () => {
  const s = window.game.scene.getScene('Game');
  const { BALANCE } = await import('/src/config/balance.js');
  const out = [];
  s.health = { ...s.health, invulnerableUntil: Number.MAX_SAFE_INTEGER };
  s.combat.autoFire = () => {};
  s.spawner.giftState = null;
  if (!(await window.until(() => s.introOpen, 20000))) return ['Шкодько не з\'явився'];
  await window.until(() => { s.events.emit('intro:closed'); return !s.introOpen; }, 3000);
  const b = s.enemies.getChildren().find((e) => e.type === 'shkodko');
  await window.until(() => b.state === 'pause', 8000);
  b.rushDone = true;
  b.phase = 3;
  b.hp = b.maxHp * 0.29;
  b.checkPhase();
  if (!(await window.until(() => b.state === 'train' && b.train, 8000))) return ['потяг не з\'явився'];
  // рівень 8 → 9: непарний, тож звичайне правило «після 7-го лікує лише парний» життя не дало б
  const { xpToNext } = await import('/src/systems/Progression.js');
  const kill = async (level, what) => {
    const w = b.train.wagons.find((x) => x.active);
    s.maxLives = 3;
    s.health = { ...s.health, lives: 1 };
    s.progression = { ...s.progression, level, xp: xpToNext(level) - 1 };
    w.takeHit(1e6, null, s.nowMs, 'start');
    await window.wait(400);
    if (s.progression.level !== level + 1) out.push(`${what}: рівень ${s.progression.level}, чекали ${level + 1}`);
    if (!window.game.scene.isActive('LevelUp')) out.push(`${what}: вікно картки не відкрилось (levelUpOpen ${s.levelUpOpen}, черга ${s.levelUpQueue}, пауза ${s.paused})`);
    if (s.health.lives !== 2) out.push(`${what}: життів ${s.health.lives}, чекали 2`);
    s.scene.stop('LevelUp');
    s.events.emit('levelup:picked', 'damage');
    await window.until(() => !s.paused, 2000);
  };
  const xp0 = s.progression.xp;
  b.train.wagons.find((x) => x.active).takeHit(1e6, null, s.nowMs, 'start');
  console.log('досвід за вагон', s.progression.xp - xp0);
  await kill(7, 'вагон, 8-й рівень');
  await kill(8, 'вагон, 9-й рівень');
  // останній вагон: потяг скінчився, лють, і рівень теж має прийти
  for (const w of b.train.wagons.filter((x) => x.active).slice(1)) w.destroy();
  await kill(10, 'останній вагон, 11-й рівень');
  if (!(await window.until(() => b.rage, 5000))) out.push('після вагонів немає люті');
  return out;
});

await run('hat', '', async () => {
  const s = window.game.scene.getScene('Game');
  const { accessoryOffset } = await import('/src/systems/Accessories.js');
  const out = [];
  s.spawnEnemies = () => {};
  s.visibleEnemies = () => [];
  s.health = { ...s.health, invulnerableUntil: Number.MAX_SAFE_INTEGER };
  s.meta = { ...s.meta, ownedAcc: ['topHat'], acc: { hat: 'topHat' } };
  s.applyPicked('hat');
  await window.wait(300);
  const p = s.player;
  const shown = s.children.list.filter((o) => o.visible && ['hat', 'accTopHat'].includes(o.texture?.key));
  if (shown.length !== 1 || shown[0].texture.key !== 'accTopHat') out.push(`капелюхів на екрані: ${shown.map((o) => o.texture.key)}`);
  const o = accessoryOffset(p.texture.key, p.frame.name, p.flipX, 'hat', 'accTopHat');
  const dy = shown[0].y - (p.y + o.dy * p.scaleY);
  if (Math.abs(dy) > 12 || Math.abs(shown[0].x - p.x - o.dx * p.scaleX) > 3) out.push(`капелюх не на голові: dy ${dy}`);
  return out;
});

await browser.close();
await server.close();
if (failures.length) {
  console.log(`patch1226test: ПРОВАЛ\n- ${failures.join('\n- ')}`);
  process.exit(1);
}
console.log('patch1226test: OK');
