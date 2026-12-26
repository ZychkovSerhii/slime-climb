// Страховка візуальних правок (огляд 2026-12-22): ворогів 1-го кола ніщо не підсвічує (контур — лише з 2-го), відгук на удар,
// пауза «Тебе вбив: …» перед GAME OVER (UK/EN), згортання під час неї, накладання тексту в «Складності», «+1 Шаг».
// Використання: node scripts/visualtest.mjs [--shots <папка>] [--shots-only]
//   --shots — зберегти скріни; --shots-only — лише скріни й числа, без перевірок (знімки «до» на старому коді).
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { createServer } from 'vite';
import { chromium } from 'playwright';

const arg = (name) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : null);
const SHOTS = arg('--shots');
const CHECK = !process.argv.includes('--shots-only');
if (SHOTS) mkdirSync(SHOTS, { recursive: true });

const server = await createServer({ server: { port: 5900 + Math.floor(Math.random() * 100) }, logLevel: 'error' });
await server.listen();
const base = server.resolvedUrls.local[0];
const browser = await chromium.launch({
  headless: true,
  executablePath: process.env.CHROME_PATH || undefined,
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});
const failures = [];
const check = (ok, what) => {
  if (CHECK && !ok) failures.push(what);
};

/** Сторінка як телефон 393×873; мережа назовні закрита (dev не має слати нічого в бойовий сервер). */
async function open({ query = '', lang = 'uk' } = {}) {
  const ctx = await browser.newContext({ viewport: { width: 393, height: 873 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
  await ctx.route((u) => !['localhost', '127.0.0.1'].includes(u.hostname), (r) => r.abort());
  await ctx.addInitScript((l) => {
    localStorage.setItem('slime-climb:lang', l);
    window.__vibes = [];
    navigator.vibrate = (p) => window.__vibes.push(p) > 0;
  }, lang);
  const page = await ctx.newPage();
  page.errs = [];
  page.on('pageerror', (e) => page.errs.push(e.message));
  await page.goto(base + query);
  await page.waitForFunction(() => window.game?.scene.isActive('Menu'), null, { timeout: 30000 });
  await page.evaluate(async () => {
    const { patchNotes } = await import('/src/patchnotes/index.js');
    patchNotes().close();
  });
  return page;
}

async function startGame(page) {
  await page.waitForTimeout(300);
  await page.touchscreen.tap(196, 430);
  await page.waitForFunction(() => window.game.scene.isActive('Game') && window.game.scene.isActive('Hud') && window.game.scene.getScene('Game').elapsedSec > 0.4, null, { timeout: 15000 });
}
const shot = (page, name) => (SHOTS ? page.screenshot({ path: join(SHOTS, `${name}.jpg`), type: 'jpeg', quality: 88 }) : null);
/** Незалежні сторінки — по POOL одночасно: увесь скрипт ≈ хвилина. */
const POOL = 3;
async function each(items, run) {
  const queue = [...items];
  await Promise.all(Array.from({ length: POOL }, async () => {
    while (queue.length) {
      const item = queue.shift();
      await run(item).catch((e) => failures.push(`${JSON.stringify(item)}: ${e.message}`));
    }
  }));
}
async function close(page, what) {
  if (page.errs.length) failures.push(`${what}: помилки сторінки ${page.errs.slice(0, 3).join(' | ')}`);
  await page.context().close();
}

// ---- 1. Позначка посилення: на 1-му колі навколо ворогів немає нічого, на 2-му — рівно один контур.
// Рахуємо самі об'єкти сцени за спиною ворога (та сама точка, менша глибина): будь-яке нове «сяйво» теж попадеться.
const marks = async ([biome, query]) => {
  const page = await open({ query });
  await startGame(page);
  const loop = query.includes('loop=1') ? 1 : 0;
  const res = await page.evaluate(async (b) => {
    const s = window.game.scene.getScene('Game');
    const mod = async (n) => (await import(`/src/entities/${n}.js`)).default;
    const [Bat, Lantern, Ninja, Spark, Lion, Salamander] = await Promise.all(['Bat', 'Lantern', 'Ninja', 'Spark', 'Lion', 'Salamander'].map(mod));
    s.spawnEnemies = () => {};
    for (const e of s.enemies.getChildren().slice()) e.destroy();
    s.health = { ...s.health, invulnerableUntil: Infinity };
    const list = [new Bat(s, { biome: b, x: 230, y: 300 }), new Lantern(s), new Ninja(s, 'left', 640), new Spark(s), new Lion(s, 'right'), new Salamander(s, 'left', 120)];
    list.forEach((e) => s.spawnEnemy(e));
    list[1].setPosition(360, 420);
    list[3].setPosition(480, 520);
    list[4].setPosition(620, 700);
    list[2].smoke?.destroy();
    list[2].smoke = null;
    // контур стає на місце після кроку фізики: чекаємо кадри, а не мілісекунди (на повільній машині 60 мс — це 0 кадрів)
    for (let i = 0; i < 3; i++) await new Promise((r) => s.events.once('postupdate', r));
    return list.filter((e) => e.active).map((e) => ({ type: e.type, behind: s.children.list.filter((o) => o !== e && o.texture
      && o.texture.key.endsWith(e.texture.key) && Math.hypot(o.x - e.x, o.y - e.y) < 30 && o.depth < e.depth).length }));
  }, biome.split('-')[0]);
  await shot(page, `marks-${biome}`);
  console.log(`позначки ${biome}: ${res.map((r) => `${r.type} ${r.behind}`).join(', ')}`);
  check(res.length === 6, `${biome}: на екрані ${res.length} ворогів замість 6`);
  for (const r of res) check(r.behind === loop, `${biome}: ${r.type} — позначок ${r.behind}, чекали ${loop}`);
  await close(page, `позначки ${biome}`);
};
await each([['bamboo', '?bamboo=1'], ['lava', '?lava=1'], ['bamboo-loop2', '?bamboo=1&loop=1']], marks);

// ---- 2. Удар і 3. смерть
await each(['uk', 'en'], async (lang) => {
  const page = await open({ query: '?winter=1', lang });
  await startGame(page);
  const hurt = () => page.evaluate(async () => {
    const s = window.game.scene.getScene('Game');
    const { default: Bat } = await import('/src/entities/Bat.js');
    s.spawnEnemies = () => {};
    const bat = s.spawnEnemy(new Bat(s, { biome: 'winter', x: s.player.x + (s.player.x < 360 ? 60 : -60), y: s.player.y - 70 }));
    await new Promise((r) => setTimeout(r, 60));
    s.health = { ...s.health, invulnerableUntil: 0 };
    window.__vibes.length = 0;
    window.__diedAt = performance.now();
    const hit = s.hurtPlayer(1, bat);
    if (s.dead) window.game.events.on('poststep', function wait() {
      if (!window.game.scene.isActive('GameOver')) return;
      window.__overMs = performance.now() - window.__diedAt;
      window.game.events.off('poststep', wait);
    });
    return { hit, shake: s.cameras.main.shakeEffect.isRunning, vibes: window.__vibes.length, flash: Boolean(s.hurtFlash?.active), dead: s.dead };
  });
  await page.evaluate(() => { const s = window.game.scene.getScene('Game'); s.health = { ...s.health, lives: 3 }; });
  const h = await hurt();
  await page.waitForTimeout(40);
  await shot(page, `hit-${lang}`);
  check(h.hit && h.shake && h.flash && h.vibes === 1, `${lang}: відгук на удар ${JSON.stringify(h)}`);
  await page.waitForTimeout(700);
  check(await page.evaluate(() => !window.game.scene.getScene('Game').hurtFlash), `${lang}: спалах удару не зник`);
  // на вибір картки гра могла стати на паузу — смерть лише з живої гри
  await page.evaluate(() => { const s = window.game.scene.getScene('Game'); s.health = { ...s.health, lives: 1 }; });
  const d = await hurt();
  await page.waitForTimeout(350);
  await shot(page, `death-${lang}`);
  const during = await page.evaluate(() => ({
    over: window.game.scene.isActive('GameOver'),
    text: window.game.scene.getScene('Death')?.children?.list.filter((o) => o.text).map((o) => o.text).join(' ') ?? '',
  }));
  check(d.dead && !during.over, `${lang}: GAME OVER без паузи`);
  check(during.text === (lang === 'uk' ? 'Тебе вбила: Зимова летюча миша' : 'Killed by: Winter Bat'), `${lang}: напис смерті «${during.text}»`);
  await page.waitForFunction(() => window.game.scene.isActive('GameOver'), null, { timeout: 5000 }).catch(() => failures.push(`${lang}: GAME OVER не відкрився`));
  await page.waitForTimeout(300);
  const overMs = await page.evaluate(() => window.__overMs ?? 0);
  console.log(`смерть ${lang}: «${during.text}», GAME OVER через ${Math.round(overMs)} мс`);
  check(overMs > 900 && overMs < 2200, `${lang}: пауза смерті ${Math.round(overMs)} мс замість ~1200`);
  check(await page.evaluate(() => !['Game', 'Hud', 'Death'].some((k) => window.game.scene.isActive(k))), `${lang}: після смерті лишились зайві сцени`);
  await shot(page, `gameover-${lang}`);
  await close(page, `смерть ${lang}`);
});

// вбив снаряд: сцена знищує його до hurtPlayer — ім'я й вигляд убивці все одно мають бути
if (CHECK) {
  const page = await open({ query: '?winter=1' });
  await startGame(page);
  const r = await page.evaluate(async () => {
    const s = window.game.scene.getScene('Game');
    const { default: Candy } = await import('/src/entities/Candy.js');
    s.health = { ...s.health, lives: 1, invulnerableUntil: 0 };
    const c = new Candy(s, s.player.x, s.player.y);
    s.enemyProjectiles.add(c);
    for (let i = 0; i < 100 && !window.game.scene.isActive('Death'); i++) await new Promise((ok) => setTimeout(ok, 20));
    const list = window.game.scene.getScene('Death').children.list;
    return { text: list.filter((o) => o.text).map((o) => o.text).join(' '), look: list.some((o) => o.texture?.key === 'candy'), destroyed: !c.active };
  });
  check(r.text === 'Тебе вбив: Льодяник' && r.look && r.destroyed, `смерть від снаряда: ${JSON.stringify(r)}`);
  await close(page, 'смерть від снаряда');
}

// згорнули застосунок під час паузи смерті: одразу GAME OVER, без оверлею «Продовжити» і без загубленого результату
if (CHECK) {
  const page = await open();
  await startGame(page);
  const paused = await page.evaluate(async () => {
    const s = window.game.scene.getScene('Game');
    s.health = { ...s.health, lives: 1, invulnerableUntil: 0 };
    s.hurtPlayer(1, null);
    await new Promise((r) => setTimeout(r, 200));
    s.pauseWithOverlay('app');
    await new Promise((r) => setTimeout(r, 250));
    return { over: window.game.scene.isActive('GameOver'), game: window.game.scene.isActive('Game'), death: window.game.scene.isActive('Death') };
  });
  check(paused.over && !paused.game && !paused.death, `згортання під час смерті: ${JSON.stringify(paused)}`);
  await close(page, 'згортання під час смерті');
}

// ---- 4. «Складність» без накладань і «+1 Шаг»; для довгого й короткого екрана
await each([['uk', 'uk', null], ['en', 'en', null], ['short', 'uk', { width: 360, height: 640 }]], async ([name, lang, size]) => {
  const page = await open({ lang });
  if (size) await page.setViewportSize(size);
  await page.waitForTimeout(300);
  await page.evaluate(() => { window.game.scene.stop('Menu'); window.game.scene.start('Tuning', { from: 'Settings' }); });
  await page.waitForTimeout(400);
  await shot(page, `difficulty-${name}`);
  const over = await page.evaluate(() => {
    const list = window.game.scene.getScene('Tuning').children.list.filter((o) => o.text);
    const bad = [];
    list.forEach((a, i) => list.slice(i + 1).forEach((b) => {
      const [p, q] = [a.getBounds(), b.getBounds()];
      if (p.x < q.right && q.x < p.right && p.y < q.bottom && q.y < p.bottom) bad.push(`«${a.text}» × «${b.text}»`);
    }));
    return bad;
  });
  check(over.length === 0, `«Складність» ${name}: накладання ${over.slice(0, 4).join('; ')}`);
  await page.evaluate(() => { window.game.scene.stop('Tuning'); window.game.scene.start('Settings'); });
  await page.waitForTimeout(300);
  await shot(page, `settings-${name}`);
  await close(page, `«Складність» ${name}`);
});
{
  const page = await open();
  await startGame(page);
  await page.evaluate(() => window.game.scene.getScene('Game').gainSteps(1, 'kill'));
  await page.waitForTimeout(200);
  const hud = await page.evaluate(() => window.game.scene.getScene('Hud').stepsText.text);
  await shot(page, 'one-step');
  check(hud === '+1 Шаг', `HUD: «${hud}» замість «+1 Шаг»`);
  await close(page, '+1 Шаг');
}

// ---- 5. Описи карток не ширші за картку (LevelUpScene: CARD.w 600, опис 26 px без переносу слів)
if (CHECK) {
  for (const lang of ['uk', 'en']) {
    const page = await open({ lang });
    const r = await page.evaluate(async () => {
      const [{ cardText }, { CARD_IDS }, { BOSS_LOOT_IDS }, { BALANCE }] = await Promise.all([
        import('/src/systems/CardText.js'), import('/src/systems/Progression.js'), import('/src/systems/BossLoot.js'), import('/src/config/balance.js'),
      ]);
      const weapons = Object.keys(BALANCE.weapons);
      const ids = [...CARD_IDS, ...weapons.flatMap((w) => [`weapon:${w}`, `upgrade:${w}`]), ...Object.values(BOSS_LOOT_IDS).flat().map((id) => `loot:${id}`), 'lootSkip'];
      const ctx = document.createElement('canvas').getContext('2d');
      ctx.font = '26px sans-serif';
      const wide = new Set();
      let lines = 0;
      for (const id of ids) {
        for (let n = 0; n <= 15; n++) {
          const upgrades = { axe: n, [id.slice(8)]: n };
          for (const line of cardText(id, { [id]: n }, { slots: ['chakra'], main: 'chakra', progress: Object.fromEntries(weapons.map((w) => [w, n % BALANCE.weapons[w].steps])), upgrades }).desc.split('\n')) {
            lines++;
            const w = Math.round(ctx.measureText(line).width);
            if (w > 600) wide.add(`${id} ${w} px «${line}»`);
          }
        }
      }
      return { lines, wide: [...wide] };
    });
    check(r.lines > 500, `картки ${lang}: зміряно лише ${r.lines} рядків`);
    check(r.wide.length === 0, `картки ${lang}, ширші за 600 px: ${r.wide.join('; ')}`);
    await close(page, `ширина карток ${lang}`);
  }
}

await browser.close();
await server.close();
if (failures.length) {
  console.error(`\nvisualtest: FAIL (${failures.length})`);
  for (const f of failures) console.error('  ' + f);
  process.exit(1);
}
console.log(`\nvisualtest: ${CHECK ? 'OK' : 'лише скріни'}`);
