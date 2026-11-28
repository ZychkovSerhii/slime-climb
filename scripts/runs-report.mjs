// Звіт «люди проти бота» зі статистики забігів (D1, таблиця runs) тією самою таблицею, що й бот балансу.
// Вхід — JSONL: по запису на рядок (або {"data": "<запис>"} — як повертає SELECT data FROM runs).
// Використання: node scripts/runs-report.mjs runs.jsonl [--build abc1234] [--bot results.jsonl]
// Як витягти дані — docs/player-stats.md.
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { renderMarkdown, summarize } from './bot/summarize.js';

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

export function runsReport(rows, { build = '', bot = [] } = {}) {
  const humans = build ? rows.filter((r) => r.build === build) : rows;
  const builds = [...new Set(humans.map((r) => r.build))].sort();
  const head = [
    `Люди: ${humans.length} забігів (лише смерті), збірки: ${builds.join(', ') || '—'}${build ? ` (фільтр ${build})` : ''}.`,
    builds.length > 1 ? '⚠ Кілька збірок разом — баланс міг змінитися між ними; порівнюй з --build.' : '',
    bot.length ? `Бот: ${bot.length} рядків.` : '',
  ].filter(Boolean);
  return `${head.join('\n')}\n\n${renderMarkdown(summarize([...humans, ...bot]))}`;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const args = process.argv.slice(2);
  const opt = (k) => (args.includes(k) ? args[args.indexOf(k) + 1] : '');
  const file = args.find((a, i) => !a.startsWith('--') && !['--build', '--bot'].includes(args[i - 1]));
  if (!file) {
    console.error('node scripts/runs-report.mjs runs.jsonl [--build abc1234] [--bot results.jsonl]');
    process.exit(1);
  }
  const botFile = opt('--bot');
  process.stdout.write(runsReport(parseJsonl(readFileSync(file, 'utf8')), {
    build: opt('--build'), bot: botFile ? parseJsonl(readFileSync(botFile, 'utf8')) : [],
  }));
}
