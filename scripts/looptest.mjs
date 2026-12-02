// Страховка нових атак босів 2-го кола (фідбек-14 етап 4б): кожен бос на ?loop=1 у справжньому бою показує свою нову
// атаку першою (сітка, бурульки, гарячий слід, матрьошка, слиз, гейзер, мерці з могил, повінь), без помилок у консолі.
// Де можна — і дію: сітка тримає слизака, гейзер б'є того, хто стоїть, слиз сповільнює, повінь лишає одну суху стіну.
// Баланс і відчуття НЕ перевіряє. Використання: node scripts/looptest.mjs (~2–3 хв)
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

/** Виконується в сторінці: чекає бою з босом type і перевіряє нову атаку (what). */
async function check({ type, what }) {
  const scene = window.game.scene.getScene('Game');
  const wait = (ms) => new Promise((res) => setTimeout(res, ms));
  const until = async (fn, ms) => {
    for (const t0 = Date.now(); Date.now() - t0 < ms; await wait(20)) if (fn()) return true;
    return fn();
  };
  const { busySides } = await import('/src/systems/WallZone.js');
  const { isSlimed } = await import('/src/systems/Status.js');
  const bad = [];
  const safe = () => (scene.health = { ...scene.health, lives: scene.maxLives, invulnerableUntil: Infinity });
  const open = () => (scene.health = { ...scene.health, lives: scene.maxLives, invulnerableUntil: 0 });
  safe();
  scene.gainXp = () => {};
  if (!(await until(() => scene.stage === 'fight' && !scene.introOpen && !scene.paused, 45000))) return ['бій не почався'];
  const boss = scene.enemies.getChildren().find((e) => e.active && e.type === type);
  if (!boss) return [`боса ${type} немає`];
  if (!boss.enhanced) bad.push('бос не посилений на ?loop=1');
  const shots = (t) => scene.enemyProjectiles.getChildren().filter((s) => s.active && s.type === t);
  const zones = (kind) => (boss.zones?.list ?? []).filter((z) => z.kind === kind);
  const T = 25000;

  if (what === 'web') {
    if (!(await until(() => boss.state === 'net', T))) return [...bad, 'сітки немає'];
    if (!(await until(() => shots('webNet').length > 0, 3000))) bad.push('сітка не полетіла');
    if (!(await until(() => scene.player.isStuck, 4000))) bad.push('сітка не тримає слизака');
    else {
      scene.player.press();
      if (scene.player.isJumping) bad.push('прилиплий слизак стрибнув');
      scene.player.release();
      if (scene.health.lives !== scene.maxLives) bad.push('сітка зняла життя');
    }
  }
  if (what === 'ice') {
    if (!(await until(() => zones('ice').length > 0, T))) return [...bad, 'тріску над стіною немає'];
    const side = zones('ice')[0].side;
    if (side !== scene.player.side) bad.push(`бурульки над ${side}, гравець на ${scene.player.side}`);
    if (!(await until(() => shots('icicle').length > 0, 3000))) bad.push('бурульки не впали');
  }
  if (what === 'hot') {
    if (!(await until(() => zones('hot').length > 0, T))) return [...bad, 'гарячого сліду немає'];
    const z = zones('hot')[0];
    if (z.side !== boss.side) bad.push(`слід на ${z.side}, ведмідь на ${boss.side}`);
  }
  if (what === 'nesting') {
    if (!(await until(() => shots('nestingCandy').some((s) => s.constructor.name === 'NestingCandy'), T))) return [...bad, 'матрьошки немає'];
    if (!(await until(() => shots('nestingCandy').filter((s) => s.constructor.name !== 'NestingCandy').length >= 3, 3000))) bad.push('матрьошка не розкрилась на 3');
  }
  if (what === 'slime') {
    if (!(await until(() => zones('slime').length > 0, T))) return [...bad, 'слизу немає'];
    if (!(await until(() => isSlimed(scene.status, scene.nowMs), 2000))) bad.push('слиз під слизаком не сповільнює');
  }
  if (what === 'steam') {
    open();
    if (!(await until(() => zones('steam').length > 0, T))) return [...bad, 'гейзера немає'];
    const z = zones('steam')[0];
    if (z.side !== scene.player.side) bad.push(`гейзер на ${z.side}, гравець на ${scene.player.side}`);
    if (!(await until(() => scene.lastHurtSrc === 'kazanGeyser', 5000))) bad.push('гейзер не вдарив того, хто стоїть');
    safe();
    if (boss.pours.some((p) => p.side !== z.side && scene.nowMs < p.pourTo)) bad.push('під час гейзера лава на іншій стіні');
  }
  if (what === 'raise') {
    const minis = () => scene.enemies.getChildren().filter((e) => e.active && e.type === 'zombieMini');
    if (!(await until(() => boss.raise, T))) return [...bad, 'земля не тріскає'];
    if (!(await until(() => minis().length >= 2, 3000))) bad.push(`мерців з могил ${minis().length}, чекали 2`);
    else if (!minis().some((m) => m.x < scene.scale.width / 2) || !minis().some((m) => m.x > scene.scale.width / 2)) bad.push('мерці не біля обох стін');
  }
  if (what === 'tears') {
    if (!(await until(() => zones('tears').length >= 2, T))) return [...bad, 'повені немає'];
    const busy = busySides(boss.zones.list, scene.nowMs, scene.player.baseY);
    if (busy.left === busy.right) bad.push(`на висоті слизака стіни ${JSON.stringify(busy)} — має бути одна суха`);
  }
  await wait(1500); // ще трохи бою: помилки після атаки
  return bad;
}

const CASES = [
  { url: 'boss=1', type: 'boss', what: 'web' },
  { url: 'bear=1', type: 'bear', what: 'ice' },
  { url: 'lavabear=1', type: 'lavaBear', what: 'hot' },
  { url: 'shkodko=1', type: 'shkodko', what: 'nesting' },
  { url: 'kolya=1', type: 'kolya', what: 'slime' },
  { url: 'kazan=1', type: 'kazan', what: 'steam' },
  { url: 'zombie=1', type: 'zombie', what: 'raise' },
  { url: 'plaksiy=1', type: 'plaksiy', what: 'tears' },
];

const fails = [];
for (const c of CASES) {
  const page = await browser.newPage({ viewport: { width: 360, height: 640 } });
  const errs = [];
  page.on('pageerror', (e) => errs.push(String(e)));
  page.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
  let bad = [];
  try {
    await page.goto(`${base}?${c.url}&loop=1&seed=7`);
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
    bad = await page.evaluate(check, c);
  } catch (e) {
    bad.push(String(e));
  }
  if (errs.length) bad.push(`помилки: ${errs.slice(0, 3).join(' | ')}`);
  console.log(`${c.what.padEnd(8)} ${bad.length ? 'ПРОВАЛ: ' + bad.join('; ') : 'OK'}`);
  if (bad.length) fails.push(c.what);
  await page.close();
}
await browser.close();
await server.close();
if (fails.length) {
  console.log(`looptest: ПРОВАЛ (${fails.join(', ')})`);
  process.exit(1);
}
console.log('looptest: OK — усі 8 нових атак 2-го кола');
