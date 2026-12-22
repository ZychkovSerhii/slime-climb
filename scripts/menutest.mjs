// Страховка меню (фідбек-10): баг «Лідери → Назад відкриває Що нового».
// Phaser ловить дотик і поза полотном (по HTML-шару) і б'є ним по кнопці під тим самим місцем — «Що нового»
// лежить рівно під «← Назад» шару «Лідери». Тут справжній тап (touch) і клік мишею по «← Назад» шарів
// «Лідери» й довідника: після закриття не має відкритись інше вікно, гра не має стартувати.
// Використання: node scripts/menutest.mjs
import { createServer } from 'vite';
import { chromium } from 'playwright';

const server = await createServer({ server: { port: 5600 + Math.floor(Math.random() * 100) }, logLevel: 'error' });
await server.listen();
const base = server.resolvedUrls.local[0];
const browser = await chromium.launch({
  headless: true,
  executablePath: process.env.CHROME_PATH || undefined,
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});

const failures = [];
for (const mode of ['touch', 'mouse']) {
  const ctx = await browser.newContext({ viewport: { width: 360, height: 640 }, hasTouch: mode === 'touch', isMobile: mode === 'touch' });
  const page = await ctx.newPage();
  const errs = [];
  page.on('pageerror', (e) => errs.push(String(e)));
  await page.goto(base);
  await page.waitForFunction(() => window.game?.scene.isActive('Menu'), null, { timeout: 30000 });
  await page.waitForTimeout(500);
  const tap = async (sel) => {
    const box = await page.locator(sel).first().boundingBox();
    if (!box) throw new Error(`немає ${sel}`);
    const x = box.x + box.width / 2;
    const y = box.y + box.height / 2;
    if (mode === 'touch') await page.touchscreen.tap(x, y);
    else await page.mouse.click(x, y);
    await page.waitForTimeout(400);
  };
  const state = () =>
    page.evaluate(() => ({
      notes: [...document.querySelectorAll('.pn')].some((e) => !e.hidden),
      lb: [...document.querySelectorAll('.lb')].some((e) => !e.hidden),
      game: window.game.scene.isActive('Game'),
      menu: window.game.scene.isActive('Menu'),
    }));
  // «Лідери» — кнопка Phaser; тиснемо по полотну через сцену
  await page.evaluate(async () => {
    const { leaderboard } = await import('/src/leaderboard/index.js');
    leaderboard().open();
  });
  await page.waitForTimeout(300);
  let s = await state();
  if (!s.lb) failures.push(`${mode}: шар «Лідери» не відкрився`);
  await tap('.lb button:has-text("Назад")');
  s = await state();
  if (s.lb) failures.push(`${mode}: «Лідери» не закрились`);
  if (s.notes) failures.push(`${mode}: після «Лідери → Назад» відкрилось «Що нового»`);
  if (s.game) failures.push(`${mode}: після «Лідери → Назад» стартувала гра`);
  if (!s.menu) failures.push(`${mode}: меню зникло`);
  // патч 2026-12-21: іконки меню й далі працюють звичайним тапом — ключ відкриває налаштування, там «Що нового»
  const at = async (sceneKey, find) => {
    const p = await page.evaluate(([k, src]) => {
      const sc = window.game.scene.getScene(k);
      const t = sc.children.list.find(new Function('o', `return ${src}`));
      if (!t) return null;
      const r = window.game.canvas.getBoundingClientRect();
      const kx = r.width / window.game.scale.width;
      return { x: r.left + t.x * kx, y: r.top + t.y * kx };
    }, [sceneKey, find]);
    if (!p) throw new Error(`${sceneKey}: не знайдено ${find}`);
    if (mode === 'touch') await page.touchscreen.tap(p.x, p.y);
    else await page.mouse.click(p.x, p.y);
    await page.waitForTimeout(400);
  };
  await at('Menu', "o.texture?.key === 'iconWrench'");
  s = await state();
  const settings = await page.evaluate(() => window.game.scene.isActive('Settings'));
  if (!settings) failures.push(`${mode}: ключ не відкриває налаштування`);
  if (s.game) failures.push(`${mode}: тап по ключу стартував гру`);
  await at('Settings', "o.text === 'Що нового'");
  s = await state();
  if (!s.notes) failures.push(`${mode}: кнопка «Що нового» в налаштуваннях не відкриває вікно звичайним тапом`);
  if (errs.length) failures.push(`${mode}: помилки ${errs.slice(0, 3).join(' | ')}`);
  console.log(`${mode.padEnd(5)} ${failures.some((f) => f.startsWith(mode)) ? 'ПРОВАЛ' : 'ок'}`);
  await ctx.close();
}
// англійська версія: у меню, налаштуваннях, складності, магазині, досягненнях, HUD і вікнах — жодної кирилиці
// («Difficulty: Норма», 2026-12-22). Чужі ніки в таблиці лідерів — дані, їх не перевіряємо.
{
  const ctx = await browser.newContext({ viewport: { width: 360, height: 640 } });
  await ctx.addInitScript(() => localStorage.setItem('slime-climb:lang', 'en'));
  const page = await ctx.newPage();
  await page.goto(base);
  await page.waitForFunction(() => window.game?.scene.isActive('Menu'), null, { timeout: 30000 });
  await page.waitForTimeout(500);
  const cyr = async (where, sceneKey) => {
    const r = await page.evaluate((k) => {
      const out = [];
      const walk = (list) => list.forEach((o) => {
        if (typeof o.text === 'string') out.push(o.text);
        if (o.list) walk(o.list);
      });
      walk(window.game.scene.getScene(k).children.list);
      return { total: out.length, bad: out.filter((t) => /[а-яіїєґ]/i.test(t)) };
    }, sceneKey);
    if (!r.total) failures.push(`en: ${where} — текстів не знайдено, перевірка нічого не довела`);
    if (r.bad.length) failures.push(`en: ${where} — ${r.bad.join(' | ')}`);
  };
  await cyr('меню', 'Menu');
  const { PRESETS } = await import('../src/systems/Tuning.js');
  const presets = [...Object.values(PRESETS).map((p) => p.values), { ...PRESETS.normal.values, enemyHp: 1.3 }];
  for (const values of presets) {
    await page.evaluate(async (v) => {
      const { saveTuning } = await import('/src/systems/Tuning.js');
      saveTuning(localStorage, v);
    }, values);
    for (const key of ['Settings', 'Tuning', 'Shop', 'Achievements']) {
      await page.evaluate((k) => {
        const m = window.game.scene;
        for (const s of m.getScenes(true)) if (s.scene.key !== k) m.stop(s.scene.key);
        m.start(k);
      }, key);
      await page.waitForFunction((k) => window.game.scene.isActive(k), key);
      await page.waitForTimeout(200);
      await cyr(`${key} (${JSON.stringify(values).slice(0, 40)})`, key);
      await page.evaluate((k) => window.game.scene.stop(k), key);
    }
  }
  await page.evaluate(() => window.game.scene.start('Game'));
  await page.waitForFunction(() => window.game.scene.isActive('Hud'), null, { timeout: 30000 });
  await page.waitForTimeout(300);
  await cyr('HUD зі своїми налаштуваннями', 'Hud');
  const dom = await page.evaluate(async () => {
    (await import('/src/firstnick/index.js')).firstNick().open();
    (await import('/src/codex/index.js')).codex().open();
    (await import('/src/patchnotes/index.js')).patchNotes().open();
    return document.body.innerText;
  });
  const badDom = dom.split('\n').filter((t) => /[а-яіїєґ]/i.test(t));
  if (dom.length < 200) failures.push('en: HTML-вікна порожні, перевірка нічого не довела');
  if (badDom.length) failures.push(`en: HTML-вікна — ${badDom.slice(0, 5).join(' | ')}`);
  console.log(`en    ${failures.some((f) => f.startsWith('en')) ? 'ПРОВАЛ' : 'ок'}`);
  await ctx.close();
}
await browser.close();
await server.close();
if (failures.length) {
  console.log(`menutest: ПРОВАЛ\n${failures.join('\n')}`);
  process.exit(1);
}
console.log('menutest: OK — «Назад» у «Лідерах» більше не тисне кнопку меню під собою');
