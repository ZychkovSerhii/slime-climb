// Бот-плейтест: справжня гра в headless Chromium, бот сам стрибає і вибирає картки.
// Смерть вимкнена: рахуємо кожен удар (з джерелом і часом), щоб оцінити, чи реально дожити до боса і вбити його.
// Використання: node scripts/playtest.mjs [--json out.json] [--seconds 160] [--runs 1] [--seed N] [--mortal] [--skill pro|mid|noob] [--picks meta|random|human|weapon:<id>] [--no-enemies] [--weapon axe|chakra|shotgun] [--cards hat,hat,extraLife] [--winter] [--shkodko] [--bamboo] [--kolya] [--bear] [--lava] [--kazan] [--grass] [--zombie] [--hell] [--portal] [--plaksiy]
// --winter — одразу зимовий біом без павучихи (?winter=1); --shkodko — зима і Шкодько на 6-й с (?shkodko=1)
// --bamboo — одразу бамбук без боса (?bamboo=1); --kolya — бамбук і Коля на 6-й с (?kolya=1)
// --bear — зима і ведмідь-міні-бос на 6-й с (?bear=1), далі Шкодько (етап 10)
// --lava — одразу лава без боса (?lava=1); --kazan — лава і Пан Казан на 6-й с (?kazan=1) (етап 11)
// --grass — одразу трава без боса (?grass=1); --zombie — трава і Мрець-Велетень на 6-й с (?zombie=1) (біом 5)
// --hell — одразу пекло без боса (?hell=1); --portal — трава з порталом на 5-й с (?portal=1); --plaksiy — пекло і Плаксій на 6-й с (біом 6)
// Потрібен браузер Playwright (npx playwright install chromium) або CHROME_PATH. PLAYTEST_GPU=1 — рендер на відеокарті.
import { createServer } from 'vite';
import { chromium } from 'playwright';
import { installBot } from './bot/installBot.js';
import { blindSummary } from './bot/blindHits.js';

const arg = (name, def) => {
  const i = process.argv.indexOf(name);
  return i > -1 ? Number(process.argv[i + 1]) : def;
};
const SECONDS = arg('--seconds', 160);
const RUNS = arg('--runs', 1);
const NO_ENEMIES = process.argv.includes('--no-enemies');
const wIdx = process.argv.indexOf('--weapon');
const WEAPON = wIdx > -1 ? process.argv[wIdx + 1] : null; // з цією зброєю з першої секунди
const cIdx = process.argv.indexOf('--cards');
const CARDS = cIdx > -1 ? process.argv[cIdx + 1] : null; // з цими картками з першої секунди (?cards=)
const WINTER = process.argv.includes('--winter');
const SHKODKO = process.argv.includes('--shkodko');
const BAMBOO = process.argv.includes('--bamboo');
const KOLYA = process.argv.includes('--kolya');
const BEAR = process.argv.includes('--bear');
const LAVA = process.argv.includes('--lava');
const KAZAN = process.argv.includes('--kazan');
const GRASS = process.argv.includes('--grass');
const ZOMBIE = process.argv.includes('--zombie');
const HELL = process.argv.includes('--hell');
const PLAKSIY = process.argv.includes('--plaksiy');
const PORTAL = process.argv.includes('--portal');
const LOOP = process.argv.includes('--loop'); // 2-ге коло (?loop=1): посилені вороги з контуром
const MORTAL = process.argv.includes('--mortal'); // справжня смерть: забіг закінчується
const sv = (name, def) => { const i = process.argv.indexOf(name); return i > -1 ? process.argv[i + 1] : def; };
const SKILL = sv('--skill', 'pro'); // pro | mid | noob (scripts/bot/policy.js)
const PICKS = sv('--picks', 'meta'); // meta | random | human | weapon:<id>
const SEED = arg('--seed', null); // --seed N — той самий забіг (?seed=N, systems/Rng.js)
const JSON_OUT = sv('--json', null); // --json file — повні звіти забігів (hits з часом, bosses, decisionsBy) для розбору

const server = await createServer({ server: { port: 5180 + Math.floor(Math.random() * 100) }, logLevel: 'error' });
await server.listen();
const url = server.resolvedUrls.local[0];
const browser = await chromium.launch({
  headless: true,
  executablePath: process.env.CHROME_PATH || undefined,
  // PLAYTEST_GPU=1 — справжня відеокарта (ANGLE через EGL). На ноутбуці (i5-1135G7, Iris Xe, 2026-12-06) SwiftShader дає
  // 28 fps, GPU — 61 fps. За замовчуванням — SwiftShader (CPU), як і всі старі заміри.
  args: process.env.PLAYTEST_GPU === '1' ? ['--use-angle=gl-egl'] : ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});

const results = [];
for (let r = 0; r < RUNS; r++) {
  const page = await browser.newPage({ viewport: { width: 360, height: 640 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const q = [SEED !== null && `seed=${SEED}`, WEAPON && `weapon=${WEAPON}`, CARDS && `cards=${CARDS}`, WINTER && 'winter=1', SHKODKO && 'shkodko=1', BAMBOO && 'bamboo=1', KOLYA && 'kolya=1', BEAR && 'bear=1', LAVA && 'lava=1', KAZAN && 'kazan=1', GRASS && 'grass=1', ZOMBIE && 'zombie=1', HELL && 'hell=1', PORTAL && 'portal=1', PLAKSIY && 'plaksiy=1', LOOP && 'loop=1'].filter(Boolean).join('&');
  await page.goto(q ? `${url}?${q}` : url);
  await page.waitForTimeout(800);
  await page.mouse.click(180, 320); // меню → гра
  await page.waitForTimeout(500);
  await page.evaluate(installBot, { mortal: MORTAL, skill: SKILL, picks: PICKS, botSeed: (SEED ?? 1) + r });
  if (process.env.HITCTX) await page.evaluate(() => { window.__hitctx = true; });
  if (NO_ENEMIES) {
    await page.evaluate(() => {
      const s = window.game.scene.getScene('Game');
      s.spawnEnemies = () => {};
      s.seg.atSec = Infinity;
    });
  }
  const t0 = Date.now();
  while (Date.now() - t0 < SECONDS * 1000) {
    await page.waitForTimeout(5000);
    const rep = await page.evaluate(() => ({
      t: +(window.game.scene.getScene('Game').elapsedSec ?? -1).toFixed(0),
      hits: window.__report.hits.length,
      dead: !!window.__report.result,
      scenes: window.game.scene.getScenes(true).map((x) => x.scene.key).join(','),
    }));
    if (rep.dead) break;
    if (rep.t < 0) {
      console.log(`\n  гра зупинилась: активні сцени ${rep.scenes}; помилки:`, errors);
      break;
    }
    process.stdout.write(`\r  run ${r + 1}: ${rep.t}s, hits ${rep.hits}   `);
  }
  const rep = await page.evaluate(() => {
    const s = window.game.scene.getScene('Game');
    return { ...window.__report, relics: s.progression.relics, steps: s.runSteps, endT: +s.elapsedSec.toFixed(1), fps: +window.game.loop.actualFps.toFixed(0) };
  });
  rep.errors = errors;
  results.push(rep);
  await page.screenshot({ path: `playtest-${r + 1}.png` });
  await page.close();
  console.log('');
}

for (const [i, rep] of results.entries()) {
  const bySrc = {};
  for (const h of rep.hits) bySrc[h.src] = (bySrc[h.src] || 0) + 1;
  // «смерть» = друге влучання в межах одного життя (після першого — 5 с невразливості, далі ще одне)
  console.log(`\nRun ${i + 1}: seed ${SEED ?? '-'}, played ${rep.endT}s, fps ${rep.fps}, level ${rep.maxLevel}`);
  console.log(`  deaths (with real lives & healing): ${rep.deaths.length ? rep.deaths.join(', ') : 'none'}`);
  console.log(`  hits ${rep.hits.length}:`, JSON.stringify(bySrc));
  console.log(`  чому вдарили (unseen — не бачив, ignored — відкинув, late — запізно, trapped — бачив, не втік, panic — стрибок без виходу, inJump — у польоті):`, JSON.stringify(blindSummary(rep.hits)));
  console.log(`  hit times:`, rep.hits.map((h) => `${h.t}(${h.src})`).join(' '));
  console.log(`  Шаги: ${rep.steps} (на першій смерті: ${rep.stepsAtDeath ?? '-'}), вбивства: ${JSON.stringify(rep.kills ?? {})}`);
  if (rep.bats) console.log(`  Кажани: ${JSON.stringify(rep.bats)}`);
  if (rep.relics) console.log(`  relics: ${rep.relics.join(', ')}`);
  console.log(`  зима: ричань по гравцю ${rep.winter.roars}, подарунків ${rep.winter.gifts}, Санта ${rep.winter.santa}`);
  console.log(`  boss start ${rep.bossStart ?? '-'}, boss killed ${rep.bossKilled ?? '-'}, Шкодько killed ${rep.shkodkoKilled ?? '-'}, Коля killed ${rep.kolyaKilled ?? '-'}, ведмідь killed ${rep.bearKilled ?? "-"}, Казан killed ${rep.kazanKilled ?? "-"}, Мрець killed ${rep.zombieKilled ?? "-"}, Плаксій killed ${rep.plaksiyKilled ?? "-"}, phases: ${rep.boss.join(' ') || '-'}`);
  if (rep.biomes) console.log(`  біоми (коло:біом@с): ${rep.biomes.map((b) => `${b.at}@${b.t}(р${b.lvl})`).join(' → ')}`);
  console.log(`  боси (поява/смерть): ${Object.entries(rep.bosses ?? {}).map(([k, b]) => `${k} ${b.reachedT ?? '-'}/${b.killedT ?? '-'}`).join(', ') || '-'}`);
  console.log(`  picks: ${rep.picks.join(', ')}`, 'decisions', JSON.stringify(rep.decisions), 'panicBy', JSON.stringify(rep.panicBy));
  console.log(`  розвороти в польоті: ${JSON.stringify(rep.reverses ?? {})}, panic з виходом через розворот: ${JSON.stringify(rep.panicRescue ?? {})}`);
  if (rep.hitCtx) console.log('  hitCtx:', JSON.stringify(rep.hitCtx));
  if (rep.result) console.log('  result:', JSON.stringify(rep.result));
  if (rep.errors.length) console.log('  ERRORS:', rep.errors);
}
if (JSON_OUT) (await import('node:fs')).writeFileSync(JSON_OUT, JSON.stringify(results.map((r) => ({ seed: SEED, skill: SKILL, picks: PICKS, ...r }))));
await browser.close();
await server.close();
