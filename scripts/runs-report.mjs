// Звіт «люди проти бота» зі статистики забігів (D1, таблиця runs) тією самою таблицею, що й бот балансу.
// Вхід — JSONL: по запису на рядок (або {"data": "<запис>"} — як повертає SELECT data FROM runs).
// Використання: node scripts/runs-report.mjs runs.jsonl [--build abc1234] [--bot results.jsonl] [--rid 1764…]
// Як витягти дані — docs/player-stats.md.
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { renderMarkdown, summarize } from './bot/summarize.js';
import { biomeSection, bossSection, economySection, runDetail } from './runs-v3.mjs';
import { damageSection, offerSection } from './runs-v4.mjs';

export function parseJsonl(text) {
  const rows = [];
  for (const line of text.split('\n')) {
    if (!line.trim()) continue;
    try {
      let r = JSON.parse(line);
      if (typeof r?.data === 'string') r = JSON.parse(r.data);
      if (r && typeof r === 'object') rows.push(r);
    } catch { /* битий рядок — пропускаємо */ }
  }
  return rows;
}

const median = (xs) => {
  const v = xs.filter(Number.isFinite).sort((a, b) => a - b);
  if (!v.length) return null;
  const m = Math.floor(v.length / 2);
  return v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2;
};
const fmt = (x, d = 0) => (x == null ? '—' : String(Math.round(x * 10 ** d) / 10 ** d));

/** Кинуті через меню (outcome quit, з v2): скільки, коли й де — у таблицю смертей не входять. */
function quitSection(quits) {
  if (!quits.length) return '';
  const where = {};
  for (const r of quits) where[r.biome ?? '?'] = (where[r.biome ?? '?'] ?? 0) + 1;
  const biomes = Object.entries(where).sort((a, b) => b[1] - a[1]).map(([b, n]) => `${b} ${n}`).join(', ');
  return `## Кинуті через меню\n\n${quits.length} забігів, медіана ${fmt(median(quits.map((r) => r.t)))} с; біоми: ${biomes}.\n`;
}

/** Пристрої (поле dev, з v2): модель, Android, пам'ять і медіана fps — де гра гальмує. */
function deviceSection(rows) {
  const withDev = rows.filter((r) => r.dev && typeof r.dev === 'object');
  if (!withDev.length) return '';
  const groups = new Map();
  for (const r of withDev) {
    const d = r.dev;
    const key = [d.maker, d.model].filter(Boolean).join(' ') || d.platform || '?';
    if (!groups.has(key)) groups.set(key, { key, os: d.osVer, mem: d.memGb, screen: d.screen, rows: [] });
    groups.get(key).rows.push(r);
  }
  const lines = ['## Пристрої', '', "| Модель | Android | пам'ять, ГБ | екран | забігів | fps (медіана) |", '|---|---|---|---|---|---|'];
  for (const g of [...groups.values()].sort((a, b) => b.rows.length - a.rows.length)) {
    lines.push(`| ${g.key} | ${g.os ?? '—'} | ${g.mem ?? '—'} | ${g.screen ?? '—'} | ${g.rows.length} | ${fmt(median(g.rows.map((r) => r.fps)))} |`);
  }
  return `${lines.join('\n')}\n`;
}

/** Стрибки й паузи (з v2): темп гри, частка заряджених, номер забігу — чи гравець ще вчиться. */
function habitSection(rows) {
  const withJ = rows.filter((r) => Number.isInteger(r.jumps) && r.t > 0);
  if (!withJ.length) return '';
  const jumps = withJ.reduce((a, r) => a + r.jumps, 0);
  const charged = withJ.reduce((a, r) => a + (r.charged ?? 0), 0);
  const runNos = withJ.map((r) => r.runNo).filter(Number.isInteger);
  return `${[
    '## Як грають',
    '',
    `Стрибків за хвилину (медіана): ${fmt(median(withJ.map((r) => (r.jumps / r.t) * 60)))}; заряджених: ${charged} з ${jumps} (${jumps ? fmt((charged / jumps) * 100, 1) : '—'}%); пауз за забіг (медіана): ${fmt(median(withJ.map((r) => r.pauses ?? 0)))}.`,
    runNos.length ? `Номер забігу на пристрої: від ${Math.min(...runNos)} до ${Math.max(...runNos)}.` : '',
    pauseLine(withJ),
  ].filter(Boolean).join('\n')}\n`;
}

const PAUSE_FROM = { button: 'кнопка', app: 'згорнули', back: '«Назад»', '?': 'невідомо' };

/** v4: хто відкривав паузу і скільки гра на ній стояла (у записах до v4 причин немає — їх не рахуємо). */
function pauseLine(rows) {
  const v4 = rows.filter((r) => r.pauseFrom && typeof r.pauseFrom === 'object');
  if (!v4.length) return '';
  const from = {};
  for (const r of v4) for (const [k, n] of Object.entries(r.pauseFrom)) from[k] = (from[k] ?? 0) + n;
  const parts = Object.entries(from).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${PAUSE_FROM[k] ?? k} ${n}`);
  const sec = v4.map((r) => r.pauseSec ?? 0);
  return `Паузи (v4, забігів: ${v4.length}): ${parts.join(', ') || 'жодної'}; на паузі за забіг (медіана): ${fmt(median(sec))} с, найдовше ${Math.max(...sec)} с.`;
}

export function runsReport(rows, { build = '', bot = [] } = {}) {
  const humans = build ? rows.filter((r) => r.build === build) : rows;
  const deaths = humans.filter((r) => r.outcome !== 'quit');
  const quits = humans.filter((r) => r.outcome === 'quit');
  const builds = [...new Set(humans.map((r) => r.build))].sort();
  const head = [
    `Люди: ${deaths.length} смертей${quits.length ? ` і ${quits.length} кинутих` : ''}, збірки: ${builds.join(', ') || '—'}${build ? ` (фільтр ${build})` : ''}.`,
    builds.length > 1 ? '⚠ Кілька збірок разом — баланс міг змінитися між ними; порівнюй з --build.' : '',
    bot.length ? `Бот: ${bot.length} рядків.` : '',
  ].filter(Boolean);
  const extra = [
    biomeSection(humans), bossSection(humans), economySection(humans), offerSection(humans), damageSection(humans),
    quitSection(quits), habitSection(humans), deviceSection(humans),
  ].filter(Boolean);
  return `${head.join('\n')}\n\n${renderMarkdown(summarize([...deaths, ...bot]))}${extra.length ? `\n${extra.join('\n')}` : ''}`;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const args = process.argv.slice(2);
  const opt = (k) => (args.includes(k) ? args[args.indexOf(k) + 1] : '');
  const file = args.find((a, i) => !a.startsWith('--') && !['--build', '--bot', '--rid'].includes(args[i - 1]));
  if (!file) {
    console.error('node scripts/runs-report.mjs runs.jsonl [--build abc1234] [--bot results.jsonl] [--rid 1764…]');
    process.exit(1);
  }
  const rows = parseJsonl(readFileSync(file, 'utf8'));
  if (opt('--rid')) {
    process.stdout.write(runDetail(rows.find((r) => r.rid === opt('--rid'))));
    process.exit(0);
  }
  const botFile = opt('--bot');
  process.stdout.write(runsReport(rows, {
    build: opt('--build'), bot: botFile ? parseJsonl(readFileSync(botFile, 'utf8')) : [],
  }));
}
