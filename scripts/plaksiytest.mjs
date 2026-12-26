// Страховка боса 6 «Плаксій» (пекло): справжній бій у браузері, без бота.
// Перевіряє: висить над гравцем (не перекриває прохід), ривки вбік у межах коридору на швидкості ТЗ, крик перед пострілом,
// куля влучає й підпалює, стрибок рятує, сильний удар не проскакує 55%, крик: невразливий, сталактити падають і б'ють,
// НІКОЛИ не на обидві стіни разом, кінець крику — лють (музика), смерть — +Шаги, каміння зникає, печера наступного кола.
// Баланс і тривалість бою НЕ перевіряє. Використання: node scripts/plaksiytest.mjs (~1,5 хв)
import { createServer } from 'vite';
import { chromium } from 'playwright';

const server = await createServer({ server: { port: 5600 + Math.floor(Math.random() * 100) }, logLevel: 'error' });
await server.listen();
const base = server.resolvedUrls.local[0];
const browser = await chromium.launch({
  headless: true,
  executablePath: process.env.CHROME_PATH || undefined,
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'],
});

async function fight() {
  const scene = window.game.scene.getScene('Game');
  const wait = (ms) => new Promise((res) => setTimeout(res, ms));
  const PLAKSIY = ['tearfall', 'crown', 'mercy', 'pity', 'hanky'].map((id) => `loot:${id}`); // трофеї-5 (у сторінці імпорту немає)
  const until = async (fn, ms) => {
    for (const t0 = Date.now(); Date.now() - t0 < ms; await wait(20)) if (fn()) return true;
    return fn();
  };
  const { BALANCE } = await import('/src/config/balance.js');
  const { stalactiteBusy } = await import('/src/systems/PlaksiyPlanner.js');
  const A = await import('/src/systems/Audio.js');
  const P = BALANCE.plaksiy;
  const bad = [];
  const safe = () => (scene.health = { ...scene.health, lives: scene.maxLives, invulnerableUntil: Infinity });
  const open = () => (scene.health = { ...scene.health, lives: scene.maxLives, invulnerableUntil: 0 });
  const quiet = () => {
    for (const e of scene.enemies.getChildren().slice()) if (e.type !== 'plaksiy') e.destroy();
    for (const h of scene.hazards.getChildren().slice()) h.destroy();
  };
  safe();
  scene.gainXp = () => {}; // без вікон рівня посеред перевірки
  scene.spawnEnemies = () => {}; // лише бос: інші вороги заважали б рахувати удари
  if (!(await until(() => scene.stage === 'fight' && !scene.introOpen && !scene.paused, 40000))) return ['бій не почався'];
  const boss = () => scene.enemies.getChildren().find((e) => e.active && e.type === 'plaksiy');
  if (!boss()) return ['боса немає'];
  const b = boss();
  if (!(await until(() => b.act === 'fight', 20000))) return ['Плаксій не спустився'];
  quiet();
  if (A.currentMusic() !== 'bossPlaksiy') bad.push(`музика бою ${A.currentMusic()}`);
  const gap = scene.player.baseY - (b.y + b.displayHeight / 2);
  if (gap < P.hoverAbovePx - 30) bad.push(`щупальця надто низько: ${gap.toFixed(0)} px над гравцем`);
  if (b.body.width > P.bodyW + 1 || b.body.height > P.bodyH + 1) bad.push(`хітбокс ${b.body.width}×${b.body.height}`);

  // 1) ривки: x змінюється, у межах коридору, швидкість ТЗ
  const xs = new Set();
  let vmax = 0;
  const cx = scene.scale.width / 2;
  for (const t0 = Date.now(); Date.now() - t0 < 5000; await wait(30)) {
    xs.add(Math.round(b.x));
    vmax = Math.max(vmax, Math.abs(b.screenVelocity().vx));
    if (Math.abs(b.x - cx) > P.dash.rangePx + 1) bad.push(`вилетів за межі: x ${b.x}`);
  }
  if (xs.size < 3) bad.push('Плаксій не рухається');
  if (Math.abs(vmax - P.speed) > 1) bad.push(`швидкість ривка ${vmax}, чекали ${P.speed}`);

  // 2) крик перед пострілом, куля влучає й підпалює
  const balls = () => scene.enemyProjectiles.getChildren().filter((p) => p.active && p.burns);
  await until(() => b.mode !== 'warn', 3000);
  if (!(await until(() => b.mode === 'warn', 8000))) bad.push('замаху немає');
  else {
    if (b.frame.name !== 0 && b.anims.isPlaying) bad.push('під час замаху грає анімація');
    open();
    if (!(await until(() => balls().length > 0, 3000))) bad.push('кулі немає');
    else {
      const ball = balls()[0];
      if (Math.abs(ball.scaleX - P.shot.scale) > 0.01) bad.push(`куля ×${ball.scaleX}`);
      await until(() => !ball.active, 4000);
      if (scene.health.lives !== scene.maxLives - 1) bad.push(`куля не влучила: життів ${scene.health.lives}`);
      if (!scene.hell.flame) bad.push('куля не підпалила');
    }
  }
  // 3) стрибок рятує
  safe();
  await until(() => b.mode !== 'warn', 3000);
  if (!(await until(() => b.mode === 'warn', 8000))) bad.push('другого замаху немає');
  else {
    await until(() => balls().length > 0, 3000);
    const ball = balls()[0];
    open();
    scene.player.press();
    await wait(30);
    scene.player.release();
    if (ball) await until(() => !ball.active, 4000);
    await wait(200);
    if (scene.health.lives !== scene.maxLives) bad.push(`стрибок не врятував від кулі: життів ${scene.health.lives}`);
  }
  safe();

  // 4) сильний удар не проскакує 55% — одразу крик
  b.takeHit(100000, null, scene.nowMs);
  if (Math.abs(b.hp - b.maxHp * P.phases.scream) > 1) bad.push(`HP ${b.hp} після удару, чекали ${b.maxHp * P.phases.scream}`);
  if (!b.screaming || !b.invulnerable) bad.push('крику немає або не невразливий');
  const hp55 = b.hp;
  b.takeHit(50, null, scene.nowMs);
  if (b.hp !== hp55) bad.push('під час крику шкода проходить');

  // 5) сталактити: падають, б'ють гравця на своїй стіні, ніколи на обидві стіни разом
  quiet();
  let both = 0;
  let stones = 0;
  const seen = new Set();
  open();
  const lives0 = scene.health.lives;
  let hit = false;
  for (const t0 = Date.now(); Date.now() - t0 < 6000 && b.screaming; await wait(15)) {
    const py = scene.player.baseY;
    if (stalactiteBusy(b.stones.left, py) && stalactiteBusy(b.stones.right, py)) both += 1;
    if (b.stones.left.length && b.stones.right.length) both += 1;
    for (const p of scene.enemyProjectiles.getChildren()) if (p.plaksiyStone && !seen.has(p)) {
      seen.add(p);
      stones += 1;
    }
    if (!hit && scene.health.lives < lives0) {
      hit = true;
      open(); // знову відкрито: гравець стоїть, рахуємо лише що б'ють
    }
  }
  if (stones < 3) bad.push(`сталактитів за 6 с: ${stones}`);
  if (both) bad.push(`каміння над обома стінами разом: ${both} кадрів`);
  if (!hit) bad.push('сталактит не влучив у гравця, що стоїть під ним');
  safe();

  // 6) кінець крику — лють
  b.screamUntil = scene.nowMs + 50;
  if (!(await until(() => b.raged, 3000))) bad.push('після крику немає люті');
  else {
    if (b.invulnerable) bad.push('у люті лишився невразливим');
    await wait(200);
    if (A.currentMusic() !== 'ragePlaksiy') bad.push(`музика люті ${A.currentMusic()}`);
  }

  // 7) смерть: Шаги, каміння й кулі зникають, печера наступного кола
  const steps0 = scene.runSteps;
  const kills0 = scene.meta.kills.plaksiy ?? 0;
  b.takeHit(100000, null, scene.nowMs);
  await wait(100);
  if (b.active) bad.push('Плаксій не загинув');
  if (scene.runSteps - steps0 < BALANCE.meta.stepsPerKill.plaksiy) bad.push(`Шагів +${scene.runSteps - steps0}`);
  if ((scene.meta.kills.plaksiy ?? 0) !== kills0 + 1) bad.push('вбивство не пораховано');
  if (scene.seg.biome !== 'cave' || scene.seg.loop !== 1) bad.push(`після Плаксія ${scene.seg.biome}, коло ${scene.seg.loop}`);
  await wait(900);
  if (scene.enemyProjectiles.getChildren().some((p) => p.active && p.plaksiyStone)) bad.push('каміння лишилось після смерті');
  // трофеї-5: Плаксій тепер дає 2 трофеї на вибір. gainXp тут вимкнено (рядок вище), тож вікно не відкривається —
  // перевіряємо лише, що трофеї запропоновано, і прибираємо їх (саме вікно трофеїв перевіряє bosstest)
  if (!(await until(() => scene.lootCards, 3000))) bad.push('трофеї Плаксія не запропоновано');
  else if (scene.lootCards.length !== 2 || !scene.lootCards.every((c) => PLAKSIY.includes(c))) bad.push(`трофеї ${scene.lootCards}`);
  // патч 2026-12-26: доки трофеї не розібрано, катсцени немає; далі — катсцена (гра на паузі, ще пекло), потім печера
  const g = window.game.scene;
  await wait(200);
  if (g.isActive('Finale')) bad.push('катсцена почалась раніше за вибір трофея');
  scene.lootCards = null;
  if (!(await until(() => g.isActive('Finale'), 3000))) bad.push('катсцени після Плаксія немає');
  else {
    const f = g.getScene('Finale');
    if (!scene.paused || scene.biome !== 'hell') bad.push(`під катсценою: пауза ${scene.paused}, біом ${scene.biome}`);
    const seen = [];
    await until(() => {
      if (f.step && seen.at(-1) !== f.step.id) seen.push(f.step.id);
      return !g.isActive('Finale');
    }, 30000);
    if (seen.join() !== 'zoom,won,exhale,dots,god,hello,laugh,lift,trials') bad.push(`кроки катсцени: ${seen}`);
    if (f.broken !== 3) bad.push(`пробито стель: ${f.broken}`);
    if (scene.paused || scene.introOpen) bad.push('після катсцени гра не пішла');
  }
  if (!(await until(() => scene.biome === 'cave', 6000))) bad.push(`біом ${scene.biome}`);
  return bad;
}

const page = await browser.newPage({ viewport: { width: 360, height: 640 } });
const errs = [];
page.on('pageerror', (e) => errs.push(String(e)));
page.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
let bad = [];
try {
  await page.goto(`${base}?plaksiy=1&seed=5`);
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
  bad = await page.evaluate(fight);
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
  console.log(`plaksiytest: ПРОВАЛ\n${bad.join('\n')}`);
  process.exit(1);
}
console.log('plaksiytest: OK — ривки, постріл, підпал, ухилення, крик, сталактити, лють, смерть');
