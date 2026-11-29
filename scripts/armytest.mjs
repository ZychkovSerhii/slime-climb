// Страховка «Армії мерців» (фідбек-13): трофей Мерця-Велетня з першої секунди (?cards=loot:necro).
// Справжній тап по кнопці «МЕРЦІ»: 5 мерців, б'ють кажанів по 10, гинуть від 2 ударів (бос — від 1), лишають плоть.
// Використання: node scripts/armytest.mjs
import { createServer } from 'vite';
import { chromium } from 'playwright';
import { BALANCE } from '../src/config/balance.js';

const A = BALANCE.zombieLoot.army;
const server = await createServer({ server: { port: 5800 + Math.floor(Math.random() * 100) }, logLevel: 'error' });
await server.listen();
const base = server.resolvedUrls.local[0];
const browser = await chromium.launch({
  headless: true,
  executablePath: process.env.CHROME_PATH || undefined,
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});
const page = await browser.newPage({ viewport: { width: 360, height: 640 } });
const errs = [];
page.on('pageerror', (e) => errs.push(String(e)));
page.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
const bad = [];
const check = (ok, msg) => {
  console.log(`${ok ? 'ok ' : 'ПРОВАЛ'} ${msg}`);
  if (!ok) bad.push(msg);
};

await page.goto(`${base}?cards=loot:necro`);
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

const hud = await page.evaluate(() => {
  const s = window.game.scene.getScene('Game');
  s.spawnEnemies = () => {};
  s.gainXp = () => {};
  s.combat.autoFire = () => {}; // б'ють лише мерці
  s.health = { ...s.health, invulnerableUntil: Infinity }; // слизак безсмертний; з повними життями плоть лежить
  window.__jumps = 0;
  s.player.on('jumped', () => window.__jumps++);
  return s.forms.hud()?.map((f) => f.id);
});
check(JSON.stringify(hud) === JSON.stringify(['raise']), `кнопка «МЕРЦІ»: ${hud}`);

const p = await page.evaluate(async () => {
  const { formButton } = await import('/src/systems/Layout.js');
  const g = window.game;
  const b = formButton(0, g.scale.width, g.scale.height);
  const r = g.canvas.getBoundingClientRect();
  return { x: r.left + (b.x * r.width) / g.scale.width, y: r.top + (b.y * r.height) / g.scale.height };
});
await page.evaluate(async () => {
  const s = window.game.scene.getScene('Game');
  const { default: Bat } = await import('/src/entities/Bat.js');
  window.__bats = [0, 1].map((i) => {
    const b = new Bat(s, { x: 250 + i * 200, y: 300 });
    s.spawnEnemy(b);
    b.hp = 1e6;
    return b;
  });
});
await page.mouse.click(p.x, p.y);
await page.waitForTimeout(200);
const army0 = await page.evaluate(() => window.game.scene.getScene('Game').forms.army.length);
check(army0 === A.count, `з'явилось ${army0} мерців (треба ${A.count})`);

let res;
for (let i = 0; i < 80; i++) {
  res = await page.evaluate(() => {
    const s = window.game.scene.getScene('Game');
    for (const b of window.__bats) if (b.active && b.body) { b.body.setVelocity(0, 0); b.setPosition(b.x, 300); }
    const lost = window.__bats.reduce((a, b) => a + (1e6 - b.hp), 0);
    const flesh = s.pickups.getChildren().filter((o) => o.active && o.kind === 'flesh').length;
    return { army: s.forms.army.length, lost, flesh, charge: s.forms.hud()[0].charge, jumps: window.__jumps };
  });
  if (res.army === 0) break;
  await page.waitForTimeout(150);
}
check(res.lost > 0 && res.lost % A.damage === 0, `мерці б'ють по ${A.damage}: знято ${res.lost}`);
check(res.army === 0, `кажани у відповідь вбили мерців (лишилось ${res.army})`);
check(res.flesh >= 1, `з загиблих випала гнила плоть: ${res.flesh}`);
check(res.charge < 1, 'кнопка на перезарядці');
check(res.jumps === 0, `тап по кнопці не стрибок (${res.jumps})`);

// бос убиває мерця з одного удару
const boss = await page.evaluate(async (A) => {
  const s = window.game.scene.getScene('Game');
  const { default: AllyDead } = await import('/src/entities/AllyDead.js');
  const d = new AllyDead(s, 300, 300, 0);
  const one = d.hurt(1);
  const d2 = new AllyDead(s, 300, 300, 0);
  const dead = d2.hurt(A.hits);
  return { one, dead };
}, A);
check(!boss.one && boss.dead, `1 удар — живий, удар боса — загинув: ${JSON.stringify(boss)}`);

const crash = await page.evaluate(() => /Гра зламалась/.test(document.body.innerText));
check(!crash, 'без екрана «Гра зламалась»');
check(errs.length === 0, `без помилок у консолі ${errs.slice(0, 2).join(' | ')}`);
await browser.close();
await server.close();
if (bad.length) {
  console.log(`\narmytest: ПРОВАЛ\n${bad.join('\n')}`);
  process.exit(1);
}
console.log('\narmytest: OK — кнопка, 5 мерців, удари по 10, смерть від 2 ударів, плоть');
