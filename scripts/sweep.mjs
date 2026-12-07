// Нічний прогін по локаціях (2026-12-05): кожна локація стартує одразу з неї, з колодою свого рівня, бот без смерті.
// Замість одного `balance` 32 на годину після кожного кроку — одна таблиця на всі локації: удари за хвилину, хто б'є
// і чому («сліпі удари»: unseen — не бачив, ignored — відкинув, late — запізно, trapped — бачив, не втік, panic — стрибок без виходу, inJump — у польоті), чи вбито боса.
// Використання: node scripts/sweep.mjs [--seeds 1-3] [--seconds 180] [--only winter,kolya] [--out balance-results/sweep]
// Локації — по одній (ботів паралельно не ганяти: fps падає). Кожен бій пишеться одразу в <out>/<локація>-<seed>.json,
// тож перерваний прогін продовжується з того ж місця (готові бої пропускаються).
// Потрібен Chromium Playwright, тож запускати з Bash (у вкладці PowerShell його немає).
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { HIT_CLASSES, blindSummary } from './bot/blindHits.js';

const opt = (name, def) => { const i = process.argv.indexOf(name); return i > -1 ? process.argv[i + 1] : def; };
const range = (s) => { const m = /^(\d+)-(\d+)$/.exec(s); if (!m) return s.split(',').map(Number); const out = []; for (let i = +m[1]; i <= +m[2]; i++) out.push(i); return out; };
const SEEDS = range(opt('--seeds', '1-3'));
const SECONDS = Number(opt('--seconds', 180));
const OUT = opt('--out', 'balance-results/sweep');
const ONLY = opt('--only', null)?.split(',');

// Колода бота mid meta seed 7 з `balance` 2026-12-05 (рівень 18, загинув у бамбуку на 562 с), дублі трофеїв прибрано.
// Для зими й Шкодька — її початок (рівень, з яким бот туди доходить); з лави — +4 картки на біом [Claude]: бот туди
// не доходить, а люди — з вищим рівнем. Без карток бот з --lava/--grass/--hell нікого не вбиває.
const DECK = 'attackSpeed,damage,damage,damage,damage,damage,slow,slow,attackSpeed,damage,damage,slow,loot:armor,damage,damage,damage,extraLife,damage,attackSpeed,attackSpeed,slow,loot:iam,invisibility,damage,damage'.split(',');
const MORE = (n) => Array.from({ length: n }, (_, i) => (i % 2 ? 'attackSpeed' : 'damage'));
const deck = (n, extra = 0) => [...DECK.slice(0, n), ...MORE(extra)].join(',');
const SCENARIOS = [
  { id: 'winter', flags: ['--winter'], cards: deck(9) },
  { id: 'bear', flags: ['--bear'], cards: deck(10) },
  { id: 'shkodko', flags: ['--shkodko'], cards: deck(13) },
  { id: 'bamboo', flags: ['--bamboo'], cards: deck(25) },
  { id: 'kolya', flags: ['--kolya'], cards: deck(25) },
  { id: 'lava', flags: ['--lava'], cards: deck(25, 4) },
  { id: 'kazan', flags: ['--kazan'], cards: deck(25, 4) },
  { id: 'grass', flags: ['--grass'], cards: deck(25, 8) },
  { id: 'zombie', flags: ['--zombie'], cards: deck(25, 8) },
  { id: 'hell', flags: ['--hell'], cards: deck(25, 12) },
  { id: 'plaksiy', flags: ['--plaksiy'], cards: deck(25, 12) },
  // 2-ге коло: нова атака боса — перша в бою (бурульки, гейзер, повінь; фідбек-14 4б)
  { id: 'loop-bear', flags: ['--loop', '--bear'], cards: deck(25, 16) },
  { id: 'loop-kazan', flags: ['--loop', '--kazan'], cards: deck(25, 16) },
  { id: 'loop-plaksiy', flags: ['--loop', '--plaksiy'], cards: deck(25, 16) },
].filter((s) => !ONLY || ONLY.includes(s.id));

mkdirSync(OUT, { recursive: true });
const jobs = SCENARIOS.flatMap((sc) => SEEDS.map((seed) => ({ sc, seed, file: join(OUT, `${sc.id}-${seed}.json`) })));
console.log(`sweep: ${SCENARIOS.length} локацій × ${SEEDS.length} seed × ${SECONDS} с = ${jobs.length} боїв, ~${Math.round((jobs.length * (SECONDS + 20)) / 60)} хв`);
let n = 0;
for (const j of jobs) {
  n += 1;
  if (existsSync(j.file)) { console.log(`[${n}/${jobs.length}] ${j.sc.id} seed ${j.seed}: вже є`); continue; }
  const t0 = Date.now();
  const r = spawnSync(process.execPath, ['scripts/playtest.mjs', ...j.sc.flags, '--cards', j.sc.cards, '--skill', 'mid', '--picks', 'meta', '--seed', String(j.seed), '--seconds', String(SECONDS), '--json', j.file], { encoding: 'utf8', timeout: (SECONDS + 180) * 1000 });
  const ok = existsSync(j.file);
  const rep = ok ? JSON.parse(readFileSync(j.file, 'utf8'))[0] : null;
  const line = rep ? `${rep.hits.length} ударів за ${rep.endT} с, fps ${rep.fps}${rep.errors?.length ? `, ПОМИЛКИ ${rep.errors.length}` : ''}` : `НЕ ВДАЛОСЬ (${r.status ?? r.error?.message}) ${String(r.stderr || '').slice(-300)}`;
  console.log(`[${n}/${jobs.length}] ${j.sc.id} seed ${j.seed}: ${line} (${Math.round((Date.now() - t0) / 1000)} с)`);
}

// зведення: на локацію — удари/хв, хто б'є і чому, вбивство боса, panic
const BOSS = { bear: 'bear', shkodko: 'shkodko', kolya: 'kolya', kazan: 'kazan', zombie: 'zombie', plaksiy: 'plaksiy', 'loop-bear': 'bear', 'loop-kazan': 'kazan', 'loop-plaksiy': 'plaksiy' };
const md = [`# Нічний прогін по локаціях`, '', `seed ${SEEDS.join(',')}, ${SECONDS} с, mid meta, без смерті. Класи: unseen — не бачив, ignored — відкинув, late — запізно (<0,3 с), trapped — бачив, не втік, panic — panic-стрибок (знав, що вдарить), inJump — удар в іншому стрибку.`, ''];
md.push('| локація | бої | удари/хв | panic | розвороти | бос вбито, с | unseen | ignored | late | trapped | panic | inJump | хто б\'є (класи) |', '|---|---|---|---|---|---|---|---|---|---|---|---|---|');
const summary = {};
for (const sc of SCENARIOS) {
  const reps = SEEDS.map((seed) => join(OUT, `${sc.id}-${seed}.json`)).filter(existsSync).map((f) => JSON.parse(readFileSync(f, 'utf8'))[0]);
  if (!reps.length) continue;
  const hits = reps.flatMap((r) => r.hits);
  const mins = reps.reduce((a, r) => a + r.endT, 0) / 60;
  const dec = reps.reduce((m, r) => { for (const [k, v] of Object.entries(r.decisions ?? {})) m[k] = (m[k] || 0) + v; return m; }, {});
  const frames = Object.values(dec).reduce((a, b) => a + b, 0) || 1;
  const killed = reps.map((r) => (BOSS[sc.id] ? r[`${BOSS[sc.id]}Killed`] : null)).map((x) => (x == null ? '—' : x)).join(' / ');
  const cls = (c) => hits.filter((h) => h.cls === c).length;
  const revs = reps.reduce((a, r) => a + Object.values(r.reverses ?? {}).reduce((x, y) => x + y, 0), 0);
  const by = blindSummary(hits);
  const who = Object.entries(by).slice(0, 6).map(([k, v]) => `${k} ${v.hits} (${HIT_CLASSES.filter((c) => v[c]).map((c) => `${c === 'inJump' ? 'j' : c[0]}${v[c]}`).join(' ')})`).join(', ');
  md.push(`| ${sc.id} | ${reps.length} | ${(hits.length / mins).toFixed(2)} | ${((100 * (dec.panic || 0)) / frames).toFixed(0)}% | ${revs} | ${BOSS[sc.id] ? killed : ''} | ${cls('unseen')} | ${cls('ignored')} | ${cls('late')} | ${cls('trapped')} | ${cls('panic')} | ${cls('inJump')} | ${who} |`);
  summary[sc.id] = { fights: reps.length, hitsPerMin: +(hits.length / mins).toFixed(2), panicPct: +((100 * (dec.panic || 0)) / frames).toFixed(1), reverses: revs, bossKilled: killed, by, errors: reps.flatMap((r) => r.errors ?? []) };
}
writeFileSync(join(OUT, 'sweep.md'), md.join('\n') + '\n');
writeFileSync(join(OUT, 'sweep.json'), JSON.stringify(summary, null, 1));
console.log('\n' + md.join('\n'));
