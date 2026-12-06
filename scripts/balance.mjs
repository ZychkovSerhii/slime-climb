// Пакетний прогін бота балансу (2026-11-27): справжня гра в headless Chromium, реальна смерть,
// пресети «Складності» × рівні скілу × стратегії карток × seed. Кожен забіг одразу дописується в
// <out>/results.jsonl (обірваний прогін нічого не втрачає), в кінці — summary.json і summary.md.
// Використання: npm run balance -- [--variants file.json] [--skills mid,noob] [--picks meta,random]
//   [--seeds 1-60] [--workers 2] [--max-seconds 900] [--hours 5] [--out balance-results]
// --variants — JSON { "Назва": { enemyHp: 1.2, … } } (поля — TUNING_FIELDS у src/systems/Tuning.js);
// без нього — три PRESETS («Легко», «Норма», «Важко»). --max-seconds — ліміт часу ГРИ на забіг.
// Потрібен браузер Playwright (npx playwright install chromium) або CHROME_PATH.
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createServer } from 'vite';
import { chromium } from 'playwright';
import { PRESETS } from '../src/systems/Tuning.js';
import { installBot } from './bot/installBot.js';
import { isExternal, withTimeout } from './bot/net.js';
import { renderMarkdown, summarize } from './bot/summarize.js';

const opt = (name, def) => {
  const i = process.argv.indexOf(name);
  return i > -1 ? process.argv[i + 1] : def;
};
const list = (v) => v.split(',').map((x) => x.trim()).filter(Boolean);
function parseSeeds(v) {
  return list(v).flatMap((part) => {
    const m = part.match(/^(\d+)-(\d+)$/);
    if (!m) return [Number(part)];
    const out = [];
    for (let i = Number(m[1]); i <= Number(m[2]); i++) out.push(i);
    return out;
  });
}

const variantsFile = opt('--variants', '');
const VARIANTS = variantsFile
  ? JSON.parse(readFileSync(variantsFile, 'utf8'))
  : Object.fromEntries(Object.values(PRESETS).map((p) => [p.name, p.values]));
const SKILLS = list(opt('--skills', 'mid,noob'));
const PICKS = list(opt('--picks', 'meta,random'));
const SEEDS = parseSeeds(opt('--seeds', '1-60'));
const WORKERS = Math.max(1, Number(opt('--workers', '2'))); // більше — fps падає (swiftshader), а fps < 20 звіт відкидає
const MAX_SEC = Number(opt('--max-seconds', '900'));
const DEADLINE = Date.now() + Number(opt('--hours', '5')) * 3600 * 1000;
const OUT = opt('--out', 'balance-results');
mkdirSync(OUT, { recursive: true });
const RESULTS = join(OUT, 'results.jsonl');

// зовнішній цикл — seed: обірваний бюджетом прогін лишається збалансованим між варіантами
const jobs = [];
for (const seed of SEEDS) for (const variant of Object.keys(VARIANTS)) for (const skill of SKILLS) for (const picks of PICKS) jobs.push({ variant, skill, picks, seed });
console.log(`balance: ${jobs.length} забігів (${Object.keys(VARIANTS).join(', ')} × ${SKILLS.join(',')} × ${PICKS.join(',')} × ${SEEDS.length} seed), ${WORKERS} воркери`);

const server = await createServer({ server: { port: 5700 + Math.floor(Math.random() * 100) }, logLevel: 'error' });
await server.listen();
const base = server.resolvedUrls.local[0];
const browser = await chromium.launch({
  headless: true,
  executablePath: process.env.CHROME_PATH || undefined,
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});

async function runOne(job) {
  const ctx = await browser.newContext({ viewport: { width: 360, height: 640 } });
  const page = await ctx.newPage();
  const errors = [];
  let blocked = 0;
  page.on('pageerror', (e) => errors.push(e.message));
  await page.route('**/*', (route) => {
    if (isExternal(route.request().url(), base)) {
      blocked += 1;
      return route.abort();
    }
    return route.continue();
  });
  await page.addInitScript((values) => localStorage.setItem('slime-climb.tuning', JSON.stringify(values)), VARIANTS[job.variant]);
  const row = { ...job, outcome: 'error' };
  const fps = [];
  try {
    await page.goto(`${base}?seed=${job.seed}`);
    await page.waitForTimeout(800);
    await page.mouse.click(180, 320); // меню → гра
    await page.waitForTimeout(500);
    await withTimeout(page.evaluate(installBot, { mortal: true, skill: job.skill, picks: job.picks, botSeed: job.seed * 7919 + 13 }), 30000, 'installBot');
    const wallLimit = Date.now() + MAX_SEC * 3 * 1000; // запасний ліміт реального часу, якщо гра майже стоїть
    for (;;) {
      await page.waitForTimeout(5000);
      const st = await withTimeout(page.evaluate(() => {
        const s = window.game.scene.getScene('Game');
        return { result: window.__report.result, t: s.elapsedSec ?? -1, active: window.game.scene.isActive('Game'), fps: window.game.loop.actualFps, picks: window.__report.picks, bosses: window.__report.bosses, maxLevel: window.__report.maxLevel, rush: window.__report.rushCaught ?? [], steps: s.runSteps, distancePx: Math.round(s.distancePx), biome: s.biome, loop: s.loop };
      }), 30000, 'опитування сторінки');
      if (st.active) fps.push(st.fps);
      if (st.result) { Object.assign(row, st.result); break; }
      if (errors.length || !st.active) { row.error = errors[0] ?? 'сцена Game зупинилась без смерті'; row.t = +st.t.toFixed(1); break; }
      if (st.t >= MAX_SEC || Date.now() > wallLimit) {
        Object.assign(row, { outcome: st.t >= MAX_SEC ? 'timeout' : 'stalled', t: +st.t.toFixed(1), steps: st.steps, distancePx: st.distancePx, biome: st.biome, loop: st.loop, killer: null, maxLevel: st.maxLevel, cards: st.picks, bosses: st.bosses, rush: st.rush });
        break;
      }
    }
  } catch (e) {
    row.error = String(e?.message ?? e).slice(0, 300);
  }
  row.fps = fps.length ? Math.round(fps.reduce((a, b) => a + b, 0) / fps.length) : null;
  row.blocked = blocked;
  await withTimeout(ctx.close(), 30000, 'закриття сторінки').catch(() => {});
  return row;
}

let next = 0;
let done = 0;
async function worker() {
  while (next < jobs.length && Date.now() < DEADLINE) {
    const job = jobs[next++];
    const row = await runOne(job);
    appendFileSync(RESULTS, `${JSON.stringify(row)}\n`);
    done += 1;
    console.log(`[${done}/${jobs.length}] ${row.variant} ${row.skill} ${row.picks} seed ${row.seed}: ${row.outcome} t=${row.t ?? '-'} fps=${row.fps ?? '-'}${row.error ? ` (${row.error})` : ''}`);
  }
}
await Promise.all(Array.from({ length: WORKERS }, worker));
if (next < jobs.length) console.log(`balance: бюджет часу вичерпано, не запущено ${jobs.length - next} забігів`);
await browser.close();
await server.close();

const rows = existsSync(RESULTS) ? readFileSync(RESULTS, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)) : [];
const groups = summarize(rows);
writeFileSync(join(OUT, 'summary.json'), JSON.stringify(groups, null, 2));
writeFileSync(join(OUT, 'summary.md'), renderMarkdown(groups));
console.log(`balance: ${rows.length} рядків → ${join(OUT, 'summary.md')}`);
