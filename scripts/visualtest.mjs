// Страховка візуальних правок (огляд 2026-12-22): контраст контуру ліхтарика й ніндзя (у кажанів контуру немає) з фоном, відгук на удар,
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
const MIN_CONTRAST = 3;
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

// ---- 1. Видимість: однакова розстановка ворогів, далі контраст контуру з фоном навколо (формула WCAG)
const visibility = async ([biome, query]) => {
  const page = await open({ query });
  await startGame(page);
  await page.evaluate(async (b) => {
    const s = window.game.scene.getScene('Game');
    const [{ default: Bat }, { default: Lantern }, { default: Ninja }] = await Promise.all(['Bat', 'Lantern', 'Ninja'].map((n) => import(`/src/entities/${n}.js`)));
    s.spawnEnemies = () => {};
    for (const e of s.enemies.getChildren().slice()) e.destroy();
    const list = [new Bat(s, { biome: b, x: 230, y: 420 }), new Bat(s, { biome: b, x: 470, y: 560 }), new Lantern(s), new Ninja(s, 'left', 640), new Ninja(s, 'right', 860)];
    list.forEach((e) => s.spawnEnemy(e));
    list[2].setPosition(360, 760);
    list.slice(3).forEach((n) => { n.smoke?.destroy(); n.smoke = null; n.bornAt -= 599; });
    window.__foes = list;
  }, biome.split('-')[0]);
  await page.waitForTimeout(120);
  await page.evaluate(() => {
    const s = window.game.scene.getScene('Game');
    [[230, 420], [470, 560], [360, 760]].forEach(([x, y], i) => window.__foes[i].setPosition(x, y));
    window.__foes.forEach((e) => { if (e.ninja) e.setAlpha(1); e.syncMarks?.(); });
    window.game.scene.pause('Game');
    s.player.release();
  });
  await page.waitForTimeout(200);
  const png = (await page.screenshot()).toString('base64');
  await shot(page, `visibility-${biome}`);
  const res = await page.evaluate(async (b64) => {
    const g = window.game;
    const img = new Image();
    img.src = `data:image/png;base64,${b64}`;
    await img.decode();
    const c = document.createElement('canvas');
    c.width = img.width; c.height = img.height;
    const ctx = c.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(img, 0, 0);
    const r = g.canvas.getBoundingClientRect();
    const k = (r.width / g.scale.width) * (img.width / window.innerWidth);
    const lum = (x, y) => {
      const d = ctx.getImageData(Math.round(r.left * 2 + x * k), Math.round(r.top * 2 + y * k), 1, 1).data;
      const [R, G, B] = [0, 1, 2].map((i) => { const v = d[i] / 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
      return 0.2126 * R + 0.7152 * G + 0.0722 * B;
    };
    const med = (a) => a.sort((p, q) => p - q)[a.length >> 1];
    const ratio = (a, b) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    return window.__foes.filter((e) => e.active).map((e) => {
      const t = g.textures;
      const rimKey = e.rim?.texture.key;
      const at = (key, dx, dy) => {
        const f = t.getFrame(key, e.frame.name);
        const lx = Math.floor((e.flipX ? -dx : dx) + f.width / 2);
        const ly = Math.floor(dy + f.height / 2);
        return lx >= 0 && ly >= 0 && lx < f.width && ly < f.height && t.getPixelAlpha(lx, ly, key, e.frame.name) > 128;
      };
      const [body, rim, bg] = [[], [], []];
      const [hw, hh] = [e.width / 2 + 14, e.height / 2 + 14];
      for (let dy = -hh + 1; dy < hh; dy += 2) for (let dx = -hw + 1; dx < hw; dx += 2) {
        const x = e.x + dx, y = e.y + dy;
        const inBody = at(e.texture.key, dx, dy);
        const inRim = rimKey && at(rimKey, dx, dy);
        if (inBody) body.push(lum(x, y));
        else if (inRim) rim.push(lum(x, y));
        else if (x > 62 && x < g.scale.width - 62 && (Math.abs(dx) > hw - 6 || Math.abs(dy) > hh - 6)) bg.push(lum(x, y));
      }
      const B = med(bg);
      return { type: `${e.type}@${Math.round(e.x)}`, body: +ratio(med(body), B).toFixed(2), rim: rim.length ? +ratio(med(rim), B).toFixed(2) : null };
    });
  }, png);
  console.log(`видимість ${biome}: ${res.map((r) => `${r.type} тіло ${r.body} контур ${r.rim ?? '—'}`).join('; ')}`);
  check(res.length === 5, `${biome}: на екрані ${res.length} ворогів замість 5`);
  for (const r of res) if (r.type.startsWith('bat')) check(r.rim === null, `${biome}: у кажана знову світіння`); else check(r.rim >= MIN_CONTRAST, `${biome}: ${r.type} — контраст контуру ${r.rim} < ${MIN_CONTRAST}`);
  await close(page, `видимість ${biome}`);
};
await each([
  ['cave', ''], ['winter', '?winter=1'], ['bamboo', '?bamboo=1'], ['lava', '?lava=1'], ['grass', '?grass=1'], ['hell', '?hell=1'],
  ['bamboo-loop2', '?bamboo=1&loop=1'],
], visibility);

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
