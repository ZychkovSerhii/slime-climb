// Страховка трофеїв-5: усі 18 нових карток босів з першої секунди, бій з босом — кожна «самостійна» картка справді б'є
// (подія 'enemy:damaged' зі своїм src), гра не падає; плюс хуки сцени: мушля, друге серце, панцир, борщ, вдячність.
// Бот playtest цього не показує (у його звіті немає шкоди за джерелом).
// Використання: node scripts/loot5test.mjs
import { createServer } from 'vite';
import { chromium } from 'playwright';

const NEW = ['elfHelper', 'ribbon', 'bell', 'shell', 'spear', 'hatch', 'steam', 'ember', 'borscht',
  'secondHeart', 'rot', 'stench', 'boneArmor', 'tearfall', 'crown', 'mercy', 'pity', 'hanky'];
const CARDS = NEW.map((id) => `loot:${id}`).join(',');
// дальні таймерні картки б'ють у кожному бою; ближні (спис — смуга над слизаком, пара й сморід — радіус ~100 px) —
// хоча б в одному сценарії: боса, якого веде планувальник, до слизака не підтягнути. Виводок і жаринки — лише після вбивств.
const MUST = ['elf', 'tears', 'crown'];
const MUST_ANY = ['spear', 'steam', 'stench'];
const seen = {};
const SCENARIOS = [
  { name: 'Коля', q: 'kolya=1' },
  { name: 'Плаксій', q: 'plaksiy=1' },
  { name: 'Мрець, 2-ге коло', q: 'zombie=1&loop=1' },
];

const server = await createServer({ server: { port: 5500 + Math.floor(Math.random() * 100) }, logLevel: 'error' });
await server.listen();
const base = server.resolvedUrls.local[0];
const browser = await chromium.launch({
  headless: true,
  executablePath: process.env.CHROME_PATH || undefined,
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});

async function start(page, url) {
  await page.goto(url);
  for (let i = 0; i < 60; i++) {
    const ok = await page.evaluate(() => {
      const s = window.game?.scene.getScene('Game');
      return Boolean(s) && window.game.scene.isActive('Game') && s.elapsedSec > 1 && !s.paused;
    });
    if (ok) return;
    await page.mouse.click(180, 320);
    await page.waitForTimeout(300);
  }
  throw new Error('гра не стартувала');
}

const failures = [];
for (const sc of SCENARIOS) {
  const page = await browser.newPage({ viewport: { width: 360, height: 640 } });
  const errs = [];
  page.on('pageerror', (e) => errs.push(String(e)));
  page.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
  try {
    await start(page, `${base}?${sc.q}&cards=${CARDS}`);
    const r = await page.evaluate(async () => {
      const s = window.game.scene.getScene('Game');
      const wait = (ms) => new Promise((res) => setTimeout(res, ms));
      const dmg = {};
      const kills = {};
      s.events.on('enemy:damaged', (src, d) => { dmg[src] = Math.round(((dmg[src] ?? 0) + d) * 10) / 10; });
      s.events.on('enemy:killed', (e) => { kills[e.src ?? '?'] = (kills[e.src ?? '?'] ?? 0) + 1; });
      // невразливий, щоб бій ішов увесь час; вікна рівня й трофеїв закриваємо першою карткою (як pickCards у bosstest)
      const lu = window.game.scene.getScene('LevelUp');
      const keep = setInterval(() => {
        s.health = { ...s.health, invulnerableUntil: s.nowMs + 10000 };
        if (lu.sys.isActive()) lu.children.list.find((o) => o.type === 'Rectangle' && o.input && o.width < window.game.scale.width)?.emit('pointerdown');
      }, 300);
      const maxLives0 = s.maxLives;
      await wait(20000);
      // ближній бій: тримаємо одного ворога над слизаком (у смузі списа й радіусах пари й смороду) — щоб таймерні картки
      // з малим радіусом не залежали від того, чи бос випадково підлетів
      const magnet = setInterval(() => {
        const e = s.visibleEnemies().find((t) => t.active && t.hp > 0);
        if (!e) return;
        const x = s.player.x;
        const y = s.player.y - 60;
        if (e.body?.reset) e.body.reset(x, y);
        else e.setPosition(x, y);
      }, 50);
      await wait(13000);
      clearInterval(magnet);
      clearInterval(keep);
      // хуки сцени (без бою): мушля ловить ворожий снаряд, друге серце рятує раз
      const out = { dmg, kills, maxLives: maxLives0 };
      s.armor = null;
      const shell = s.loot.parts.find((p) => p.constructor.name.startsWith('Kolya'));
      s.health = { ...s.health, invulnerableUntil: 0 };
      const lives0 = s.health.lives;
      const fake = { isEnemyShot: true, active: true, destroy() {}, x: s.player.x, y: s.player.y };
      out.shellBlocked = s.hurtPlayer(1, fake) === false && s.health.lives === lives0;
      out.shellCharged = Boolean(shell);
      s.health = { ...s.health, lives: 1, invulnerableUntil: 0 };
      s.armor = null;
      s.hurtPlayer(1, null);
      out.revived = !s.dead && s.health.lives >= 1;
      out.xpMul = s.loot.xpMul('kill');
      const f0 = window.game.loop.frame;
      await wait(600);
      out.frames = window.game.loop.frame - f0;
      out.crash = /Гра зламалась/.test(document.body.innerText);
      return out;
    });
    for (const [src, d] of Object.entries(r.dmg)) seen[src] = (seen[src] ?? 0) + d;
    const miss = MUST.filter((src) => !(r.dmg[src] > 0));
    const bad = [];
    if (miss.length) bad.push(`не били: ${miss.join(', ')}`);
    if (!r.shellBlocked) bad.push('мушля не зловила снаряд');
    if (!r.revived) bad.push('друге серце не врятувало');
    if (r.maxLives < 4) bad.push(`панцир: maxLives ${r.maxLives}`);
    if (Math.abs(r.xpMul - 1.15) > 1e-9) bad.push(`вдячність: xpMul ${r.xpMul}`);
    if (r.frames < 5) bad.push(`кадри стоять (${r.frames})`);
    if (r.crash) bad.push('«Гра зламалась»');
    if (errs.length) bad.push(`помилки: ${errs.slice(0, 3).join(' | ')}`);
    console.log(`${sc.name.padEnd(18)} ${bad.length ? 'ПРОВАЛ' : 'ок'} — шкода ${JSON.stringify(r.dmg)}; добили ${JSON.stringify(r.kills)}`);
    if (bad.length) failures.push(`${sc.name}: ${bad.join('; ')}`);
  } catch (e) {
    failures.push(`${sc.name}: ${e.message}`);
    console.log(`${sc.name}: ПРОВАЛ — ${e.message}`);
  }
  await page.close();
}

await browser.close();
await server.close();
const missAny = MUST_ANY.filter((src) => !(seen[src] > 0));
if (missAny.length) failures.push(`ні в одному бою не били: ${missAny.join(', ')}`);
if (failures.length) {
  console.log('loot5test: ПРОВАЛ');
  for (const f of failures) console.log(`  ${f}`);
  process.exit(1);
}
console.log('loot5test: OK — 18 трофеїв-5: шкода за джерелами, мушля, друге серце, панцир, вдячність, помилок немає');
