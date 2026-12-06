// Зонд продуктивності: той самий бій, що й playtest/sweep, але кожні 10 с пише fps і скільки живе об'єктів на сцені.
// Знайшов причину 47–50 fps у бамбуку (2026-12-06): два шари туману на весь екран; тепер туман запечено у фон.
// Використання: node scripts/perfprobe.mjs --shkodko --cards <deck> --seed 1 --seconds 120 [--out file.json]
// Потрібен Chromium Playwright (запускати з Bash).
import { createServer } from 'vite';
import { chromium } from 'playwright';
import { writeFileSync } from 'node:fs';
import { installBot } from './bot/installBot.js';

const sv = (name, def) => { const i = process.argv.indexOf(name); return i > -1 ? process.argv[i + 1] : def; };
const SECONDS = Number(sv('--seconds', 120));
const SEED = Number(sv('--seed', 1));
const CARDS = sv('--cards', null);
const OUT = sv('--out', null);
const FLAGS = ['winter', 'shkodko', 'bamboo', 'kolya', 'bear', 'lava', 'kazan', 'grass', 'zombie', 'hell', 'plaksiy', 'loop'].filter((f) => process.argv.includes(`--${f}`));

const server = await createServer({ server: { port: 5180 + Math.floor(Math.random() * 100) }, logLevel: 'error' });
await server.listen();
const url = server.resolvedUrls.local[0];
const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROME_PATH || undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 360, height: 640 } });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
const q = [`seed=${SEED}`, CARDS && `cards=${CARDS}`, ...FLAGS.map((f) => `${f}=1`)].filter(Boolean).join('&');
await page.goto(`${url}?${q}`);
await page.waitForTimeout(800);
await page.mouse.click(180, 320);
await page.waitForTimeout(500);
await page.evaluate(installBot, { mortal: false, skill: 'mid', picks: 'meta', botSeed: SEED });

const snap = () => page.evaluate(() => {
  const g = window.game;
  const count = (list) => {
    let n = 0, vis = 0; const byType = {};
    const walk = (arr) => { for (const o of arr) { n++; if (o.visible) vis++; const k = o.texture?.key && o.type === 'Image' || o.type === 'Sprite' ? `${o.type}:${o.texture.key}` : o.type; byType[k] = (byType[k] || 0) + 1; if (o.list) walk(o.list); } };
    walk(list); return { n, vis, byType };
  };
  const out = { t: +(g.scene.getScene('Game').elapsedSec ?? -1).toFixed(0), fps: +g.loop.actualFps.toFixed(1), scenes: {} };
  for (const s of g.scene.getScenes(true)) {
    const d = count(s.children.list);
    let particles = 0, emitters = 0;
    const walkP = (arr) => { for (const o of arr) { if (o.type === 'ParticleEmitter') { emitters++; particles += o.getAliveParticleCount?.() ?? o.alive?.length ?? 0; } if (o.list) walkP(o.list); } };
    walkP(s.children.list);
    out.scenes[s.scene.key] = { display: d.n, visible: d.vis, update: s.sys.updateList?.length ?? 0, tweens: s.tweens?.getTweens?.().length ?? s.tweens?._active?.length ?? 0, timers: s.time?._active?.length ?? 0, bodies: s.physics?.world?.bodies?.size ?? 0, staticBodies: s.physics?.world?.staticBodies?.size ?? 0, emitters, particles, top: Object.entries(d.byType).sort((a, b) => b[1] - a[1]).slice(0, 12) };
  }
  return out;
});

const samples = [];
const t0 = Date.now();
while (Date.now() - t0 < SECONDS * 1000) {
  await page.waitForTimeout(10000);
  const s = await snap();
  samples.push(s);
  const G = s.scenes.Game ?? {};
  console.log(`t=${s.t}s fps=${s.fps} | Game display=${G.display} vis=${G.visible} update=${G.update} tweens=${G.tweens} timers=${G.timers} bodies=${G.bodies} emitters=${G.emitters} particles=${G.particles} | Hud display=${s.scenes.Hud?.display}`);
  console.log(`   top: ${(G.top ?? []).map(([k, v]) => `${k}=${v}`).join(' ')}`);
}
if (OUT) writeFileSync(OUT, JSON.stringify({ flags: FLAGS, seed: SEED, samples, errors }, null, 1));
if (errors.length) console.log('ERRORS', errors);
await browser.close();
await server.close();
