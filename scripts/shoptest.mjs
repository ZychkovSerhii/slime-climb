// Страховка екранів меню (патч 2026-12-26): справжні дотики в магазині й досягненнях.
// Перевіряє: вкладки, підкатегорії, вибір картки, купівля / зняти / бракує Шагів, протягування гортає і не вибирає,
// картка під вітриною не ловить тап, реклама закриває весь екран і дає Шаги, «Забрати» дає нагороду раз.
// Використання: node scripts/shoptest.mjs (~20 с)
import { createServer } from 'vite';
import { chromium } from 'playwright';

const server = await createServer({ server: { port: 5600 + Math.floor(Math.random() * 100) }, logLevel: 'error' });
await server.listen();
const browser = await chromium.launch({
  headless: true,
  executablePath: process.env.CHROME_PATH || undefined,
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});
const page = await browser.newPage({ viewport: { width: 360, height: 640 } });
const bad = [];
const check = (ok, text) => ok || bad.push(text);
page.on('pageerror', (e) => bad.push(String(e)));
await page.goto(server.resolvedUrls.local[0]);
await page.waitForFunction(() => window.game?.scene.isActive('Menu'), null, { timeout: 30000 });

const open = async (key, patch) => {
  await page.evaluate(async ([k, p]) => {
    const M = await import('/src/systems/Meta.js');
    M.saveMeta(localStorage, { ...M.emptyMeta(), ...p });
    const m = window.game.scene;
    for (const s of m.getScenes(true)) m.stop(s.scene.key);
    m.start(k);
  }, [key, patch]);
  await page.waitForTimeout(500);
};
const K = 0.5; // 360 px екрана = 720 px гри
const tap = async (x, y) => {
  await page.mouse.click(x * K, y * K);
  await page.waitForTimeout(150);
};
/** Екранна точка напису (px гри); listCam — напис у прокрутній ділянці. */
const at = (key, text) => page.evaluate(([k, t]) => {
  const s = window.game.scene.getScene(k);
  const o = s.children.list.filter((x) => x.text === t);
  const inList = (x) => s.area.list.includes(x);
  const hit = o.at(-1);
  if (!hit) return null;
  const c = hit.getCenter();
  return { x: c.x, y: inList(hit) ? c.y - s.area.scroll + s.area.top : c.y };
}, [key, text]);
const tapText = async (key, text) => {
  const p = await at(key, text);
  if (!p) return bad.push(`${key}: немає напису «${text}»`);
  return tap(p.x, p.y);
};
const shop = () => page.evaluate(() => {
  const s = window.game.scene.getScene('Shop');
  return { tab: s.tab, group: s.group, sel: { ...s.sel }, steps: s.meta.steps, owned: s.meta.owned, skin: s.meta.skin, acc: s.meta.acc, scroll: s.area.scroll, top: s.area.top, bottom: s.area.bottom };
});

await open('Shop', { steps: 650 });
await tapText('Shop', 'Асасин');
let s = await shop();
check(s.sel.skins === 'assassin' && s.skin === 'slime', `тап по картці: ${JSON.stringify(s.sel)}, вдягнено ${s.skin}`);

// протягування: список їде, вибір не міняється
const mid = ((s.top + s.bottom) / 2) * K;
await page.mouse.move(180, mid + 60);
await page.mouse.down();
await page.mouse.move(180, mid, { steps: 5 });
await page.mouse.move(180, mid - 80, { steps: 5 });
await page.mouse.up();
await page.waitForTimeout(150);
s = await shop();
check(s.scroll > 100, `протягування не гортає: ${s.scroll}`);
check(s.sel.skins === 'assassin', `протягування вибрало ${s.sel.skins}`);
// тап по вітрині: картки, що заїхали під неї, не вибираються
await tap(200, 250);
check((await shop()).sel.skins === 'assassin', 'картка під вітриною зловила тап');

await tapText('Shop', 'Аксесуари');
await tapText('Shop', 'Вуха');
s = await shop();
check(s.tab === 'acc' && s.group === 'ears' && s.scroll === 0, `вкладка ${s.tab}/${s.group}, прокрутка ${s.scroll}`);
await tapText('Shop', 'Вуха ельфа');
const button = { x: 28 + 664 * 0.76, y: 118 + 232 }; // кнопка дії у вітрині (ShopScene.drawStage)
await tap(button.x, button.y);
s = await shop();
check(s.steps === 350 && s.acc.ears === 'elfEars', `купівля вух: ${s.steps}, ${JSON.stringify(s.acc)}`);
await tapText('Shop', 'Білі навушники');
await tap(button.x, button.y);
s = await shop();
check(s.steps === 50 && s.acc.ears === 'elfEars' && s.acc.phones === 'phonesWhite', `навушники разом з вухами: ${s.steps}, ${JSON.stringify(s.acc)}`);
await tap(button.x, button.y);
s = await shop();
check(!s.acc.phones && s.steps === 50, `«Зняти»: ${JSON.stringify(s.acc)}`);
await tapText('Shop', 'Чорні навушники');
await tap(button.x, button.y);
s = await shop();
check(s.steps === 50 && !s.acc.phones, `без Шагів купилось: ${s.steps}`);

// реклама-заглушка: сітка не просвічує, після «Закрити» +50
await tapText('Shop', 'Реклама +50');
check(await page.evaluate(() => !window.game.scene.getScene('Shop').area.cam.visible), 'сітка просвічує крізь ролик');
// Phaser вмикає дотики нового об'єкта з наступного кадру — чекаємо, поки кнопка справді в списку вводу
await page.waitForFunction(() => window.game.scene.getScene('Shop').input._list.some((o) => o.text === 'Закрити'), null, { timeout: 15000 });
await tapText('Shop', 'Закрити');
s = await shop();
check(s.steps === 100, `після реклами ${s.steps} Шагів, чекали 100`);
check(await page.evaluate(() => window.game.scene.getScene('Shop').area.cam.visible), 'після ролика сітка не повернулась');

await open('Achievements', { achievements: { boss1: { claimed: false }, bat50: { claimed: true } } });
for (let i = 0; i < 2; i++) {
  const p = await at('Achievements', '+100');
  if (p) await tap(p.x, p.y);
  const steps = await page.evaluate(() => window.game.scene.getScene('Achievements').meta.steps);
  check(steps === 100, `нагорода: ${steps} Шагів, чекали 100`);
  if (i === 0) check(!(await at('Achievements', '+100')), 'після «Забрати» кнопка лишилась');
}
await browser.close();
await server.close();
if (bad.length) {
  console.log(`shoptest: ПРОВАЛ\n${bad.join('\n')}`);
  process.exit(1);
}
console.log('shoptest: OK — вкладки, підкатегорії, вибір, купівля, зняти, протягування, реклама, «Забрати»');
