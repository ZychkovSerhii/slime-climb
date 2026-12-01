// Перегляд звітів «Баг?» (фідбек-14, етап 0б) з D1, таблиця reports.
// Використання:
//   node scripts/reports.mjs                 — останні 20 звітів з D1 (wrangler, потрібен `wrangler login`)
//   node scripts/reports.mjs --since 2026-12-01 --limit 50
//   node scripts/reports.mjs --local         — локальна D1 від `wrangler dev` (перевірка)
//   node scripts/reports.mjs --file rows.json — вже вивантажене (`wrangler d1 execute … --json`)
// Пише в reports-out/ (у .gitignore): <id>.md — стан і журнал, <id>.jpg — скриншот. У консоль — короткий список.
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const ROOT = join(import.meta.dirname, '..');
const OUT = join(ROOT, 'reports-out');

/** Рядки з виводу `wrangler d1 execute --json` ([{results: [...]}]) або просто масив рядків. */
export function parseRows(text) {
  const j = JSON.parse(text);
  const list = Array.isArray(j) && j[0]?.results ? j.flatMap((x) => x.results ?? []) : Array.isArray(j) ? j : [];
  return list.map((r) => {
    let data = {};
    try {
      data = typeof r.data === 'string' ? JSON.parse(r.data) : r.data ?? {};
    } catch { /* битий data — порожньо */ }
    return { ...r, data };
  });
}

const when = (ms) => new Date(ms).toISOString().replace('T', ' ').slice(0, 16);
const sec = (t) => (t == null ? '—' : `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`);

/** Подія журналу одним рядком: «2:14 hit src=bat n=1». */
export function eventLine(e) {
  const rest = Object.entries(e).filter(([k]) => k !== 't' && k !== 'k').map(([k, v]) => `${k}=${v}`).join(' ');
  return `${sec(e.t)} ${e.k}${rest ? ` ${rest}` : ''}`;
}

/** Один звіт — markdown (стан, пристрій, журнал). */
export function renderReport(r) {
  const st = r.data.state ?? {};
  const dev = r.data.dev ?? {};
  const boss = st.boss ? `${st.boss.type} (HP ${st.boss.hp ?? '?'})` : '—';
  const picks = Object.entries(st.picks ?? {}).map(([k, v]) => (v > 1 ? `${k}×${v}` : k)).join(', ') || '—';
  const lines = [
    `# Звіт #${r.id} — ${when(r.created_at)} UTC`,
    '',
    `> ${r.text ? r.text.replace(/\n/g, '\n> ') : '(без тексту)'}`,
    '',
    `- Збірка: \`${r.build}\`, пристрій ID \`${String(r.device).slice(0, 6)}\``,
    `- Телефон: ${[[dev.maker, dev.model].filter(Boolean).join(' ') || dev.platform || '?', [dev.os, dev.osVer].filter(Boolean).join(' '), `екран ${dev.screen ?? '?'}`].filter(Boolean).join(', ')}`,
    `- Момент: ${sec(st.t)}, біом ${st.biome ?? '?'} (${st.stage ?? '?'}), коло ${(st.loop ?? 0) + 1}, набір ${st.variant ?? '?'}${st.params ? `, URL ${st.params}` : ''}`,
    `- Бос: ${boss}`,
    `- Життя ${st.lives ?? '?'}/${st.maxLives ?? '?'}, рівень ${st.level ?? '?'}, зброя ${(st.slots ?? []).filter(Boolean).join(' + ') || '—'}`,
    `- Картки: ${picks}`,
    `- Форми: ${(st.forms ?? []).join(', ') || '—'}${st.dead ? ' · вже мертвий' : ''}`,
    `- Скриншот: ${r.shot ? `${r.id}.jpg` : r.data.shotDropped ? 'відкинуто сервером (формат/розмір)' : 'немає'}`,
    '',
    `## Журнал (останні 30 с, ${(r.data.log ?? []).length} подій)`,
    '',
    '```',
    ...(r.data.log ?? []).map(eventLine),
    '```',
    '',
  ];
  return lines.join('\n');
}

function fromD1({ since, limit, local }) {
  const where = since ? `WHERE created_at >= ${Date.parse(since) || 0}` : '';
  const sql = `SELECT id, device, build, t, biome, loop, text, data, shot, created_at FROM reports ${where} ORDER BY id DESC LIMIT ${Number(limit) || 20}`;
  const win = process.platform === 'win32';
  // на Windows npx.cmd запускається лише через оболонку, а вона ріже аргументи на пробілах — SQL у лапках
  // (у SQL лише цифри з --since/--limit, тож лапок усередині немає)
  const args = ['wrangler@4', 'd1', 'execute', 'slime-climb', local ? '--local' : '--remote', '--json', '--command', win ? `"${sql}"` : sql];
  return execFileSync(win ? 'npx.cmd' : 'npx', args, {
    cwd: join(ROOT, 'server'),
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
    shell: win,
  });
}

function main(argv) {
  const arg = (name) => {
    const i = argv.indexOf(name);
    return i >= 0 ? argv[i + 1] : undefined;
  };
  const file = arg('--file');
  const rows = parseRows(file ? readFileSync(file, 'utf8') : fromD1({ since: arg('--since'), limit: arg('--limit'), local: argv.includes('--local') }));
  if (!rows.length) {
    console.log('Звітів немає.');
    return;
  }
  mkdirSync(OUT, { recursive: true });
  for (const r of rows) {
    writeFileSync(join(OUT, `${r.id}.md`), renderReport(r));
    if (r.shot) writeFileSync(join(OUT, `${r.id}.jpg`), Buffer.from(r.shot.split(',')[1], 'base64'));
    const st = r.data.state ?? {};
    console.log(`#${r.id} ${when(r.created_at)} ${r.build} ${st.biome ?? '?'} ${sec(st.t)} — ${(r.text || '(без тексту)').slice(0, 70)}`);
  }
  console.log(`\nДеталі й скриншоти: ${OUT}`);
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) main(process.argv.slice(2));
