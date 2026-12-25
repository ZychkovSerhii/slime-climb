// Страховка зброї в руках (патч 2026-12-25: зброя одна) й зарядженого стрибка — справжніми тапами по канвасу.
// 1) ?weapon=axe: сокира в руках, кнопки перемикання немає: тап на її старому місці — звичайний стрибок.
// 2) дробовик вкачано до кінця → він одразу замінює сокиру, вікна вибору немає, міні-сокира зникає; картка каже, що замінить.
// 3) утримання пальця: слизак сідає вище й сповзає; заряд на кулдауні, шкала видна; друге утримання — без підйому.
// Використання: node scripts/slotstest.mjs
import { createServer } from 'vite';
import { chromium } from 'playwright';
import { BALANCE } from '../src/config/balance.js';

const server = await createServer({ server: { port: 5600 + Math.floor(Math.random() * 100) }, logLevel: 'error' });
await server.listen();
const base = server.resolvedUrls.local[0];
const browser = await chromium.launch({
  headless: true,
  executablePath: process.env.CHROME_PATH || undefined,
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});
const failures = [];
const check = (ok, msg) => {
  if (!ok) failures.push(msg);
  console.log(`${ok ? 'ok ' : 'FAIL'} ${msg}`);
};

const page = await browser.newPage({ viewport: { width: 360, height: 640 } });
const errs = [];
page.on('pageerror', (e) => errs.push(String(e)));
page.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
try {
  await page.goto(`${base}?weapon=axe`);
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
  // ігрові px → px сторінки
  const toPage = (x, y) =>
    page.evaluate(([gx, gy]) => {
      const c = window.game.canvas.getBoundingClientRect();
      return { x: c.left + (gx * c.width) / window.game.scale.width, y: c.top + (gy * c.height) / window.game.scale.height };
    }, [x, y]);
  await page.evaluate(() => {
    const s = window.game.scene.getScene('Game');
    s.spawnEnemies = () => {};
    s.health = { ...s.health, invulnerableUntil: Number.MAX_SAFE_INTEGER };
  });

  // 1) одна зброя, без кнопки
  const st1 = await page.evaluate(() => {
    const s = window.game.scene.getScene('Game');
    return { slots: s.progression.arsenal.slots, main: s.progression.arsenal.main, w: s.scale.width, h: s.scale.height };
  });
  check(st1.main === 'axe' && JSON.stringify(st1.slots) === '["axe"]', `сокира в руках (${JSON.stringify(st1.slots)})`);
  await page.waitForTimeout(600);
  const p1 = await toPage(st1.w - 110, st1.h - 290); // тут була кнопка «⇄»
  await page.mouse.click(p1.x, p1.y);
  await page.waitForTimeout(80);
  const st2 = await page.evaluate(() => {
    const s = window.game.scene.getScene('Game');
    return { main: s.progression.arsenal.main, jumping: s.player.isJumping };
  });
  check(st2.jumping && st2.main === 'axe', 'на місці старої кнопки тап — звичайний стрибок');
  await page.waitForTimeout(900);

  // 2) нова зброя замінює стару
  const win = await page.evaluate(async (steps) => {
    const { cardText } = await import('/src/systems/CardText.js');
    const s = window.game.scene.getScene('Game');
    for (let i = 0; i < 5; i++) s.applyPicked('upgrade:axe');
    const minis = s.combat.miniAxes.length;
    s.setPaused(true);
    s.levelUpOpen = true;
    s.levelUpQueue = 1;
    for (let i = 0; i < steps - 1; i++) s.applyPicked('weapon:shotgun');
    const before = s.progression.arsenal.main;
    const text = cardText('weapon:shotgun', {}, s.progression.arsenal).desc;
    s.onCardPicked('weapon:shotgun');
    return { minis, before, text };
  }, BALANCE.weapons.shotgun.steps);
  check(win.minis === 1 && win.before === 'axe', `до останньої картки в руках сокира, міні-сокир ${win.minis}`);
  check(win.text.includes('замінить: Сокира Рагнара'), `картка попереджає: ${win.text.split('\n').pop()}`);
  await page.waitForTimeout(500);
  const st3 = await page.evaluate(() => {
    const s = window.game.scene.getScene('Game');
    const a = s.progression.arsenal;
    return { slots: a.slots, main: a.main, view: s.combat.weaponView.main, axeUp: a.upgrades.axe, minis: s.combat.miniAxes.length, paused: s.paused, lu: window.game.scene.isActive('LevelUp') };
  });
  check(JSON.stringify(st3.slots) === '["shotgun"]' && st3.main === 'shotgun' && st3.view === 'shotgun', `дробовик замість сокири (${JSON.stringify(st3)})`);
  check(st3.minis === 0 && st3.axeUp === 5, 'міні-сокира зникла, рівень прокачки сокири збережено');
  check(!st3.paused && !st3.lu, 'гра йде далі без вікна вибору');

  // 3) заряджений стрибок
  await page.waitForTimeout(BALANCE.tapGuardMs + 200);
  const mid = await toPage(360, 500);
  const holdJump = async () => {
    await page.mouse.move(mid.x, mid.y);
    await page.mouse.down();
    await page.waitForTimeout(BALANCE.holdMaxMs + 120);
    await page.mouse.up();
    // чекаємо приземлення
    for (let i = 0; i < 40; i++) {
      if (!(await page.evaluate(() => window.game.scene.getScene('Game').player.isJumping))) break;
      await page.waitForTimeout(50);
    }
    return page.evaluate(() => {
      const p = window.game.scene.getScene('Game').player;
      return { lift: p.lift, dy: p.baseY - p.y, ready: p.chargeReady };
    });
  };
  if (!BALANCE.charge.enabled) {
    // фідбек-14: заряд вимкнено — повне утримання дає лише вищу дугу, слизак сідає на звичайне місце
    const j = await holdJump();
    check(j.lift === 0 && !j.ready, `заряд вимкнено: повне утримання не піднімає (lift ${j.lift})`);
  } else {
    // 2026-11-28: звичайний тап (~120 мс) заряду не витрачає і не піднімає
    {
      await page.mouse.move(mid.x, mid.y);
      await page.mouse.down();
      await page.waitForTimeout(120);
      await page.mouse.up();
      for (let i = 0; i < 40; i++) {
        if (!(await page.evaluate(() => window.game.scene.getScene('Game').player.isJumping))) break;
        await page.waitForTimeout(50);
      }
      const t = await page.evaluate(() => {
        const p = window.game.scene.getScene('Game').player;
        return { lift: p.lift, ready: p.chargeReady };
      });
      check(t.lift === 0 && t.ready, `короткий тап не витрачає заряд (lift ${t.lift}, ready ${t.ready})`);
      await page.waitForTimeout(BALANCE.tapGuardMs + 100);
    }
    const j1 = await holdJump();
    check(j1.lift > BALANCE.charge.liftPx * 0.5 && j1.dy > BALANCE.charge.liftPx * 0.5, `заряджений стрибок сів вище (на ${Math.round(j1.dy)} px)`);
    check(!j1.ready, 'заряд на кулдауні');
    await page.waitForTimeout(BALANCE.charge.slideMs + 300);
    const slid = await page.evaluate(() => window.game.scene.getScene('Game').player.lift);
    check(slid === 0, `сповз на місце (lift ${slid})`);
    const j2 = await holdJump();
    check(j2.lift === 0, `на кулдауні утримання не піднімає (lift ${j2.lift})`);
  }
} catch (e) {
  failures.push(String(e));
  console.log('FAIL', e);
}
check(errs.length === 0, `без помилок у консолі ${errs.slice(0, 3).join(' | ')}`);
await browser.close();
await server.close();
console.log(failures.length ? `\nПРОВАЛ: ${failures.length}` : '\nУсе гаразд');
process.exit(failures.length ? 1 : 0);
