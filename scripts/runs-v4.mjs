// Розділи звіту забігів для записів v4 (scripts/runs-report.mjs): які картки відкидають і хто скільки шкоди завдає.
// Записи до v4 полів offered/dmg не мають — їх тут не рахуємо (інакше частки занижаться).

const fmt = (x, d = 0) => (x == null || !Number.isFinite(x) ? '—' : String(Math.round(x * 10 ** d) / 10 ** d));
const sumInto = (acc, obj) => {
  for (const [k, n] of Object.entries(obj ?? {})) if (Number.isFinite(n)) acc[k] = (acc[k] ?? 0) + n;
  return acc;
};
const isObj = (x) => x && typeof x === 'object' && !Array.isArray(x);

/** Картки: скільки разів запропонували, скільки взяли і частка взяття. Нижче — найчастіше відкидані. */
export function offerSection(rows) {
  const v4 = rows.filter((r) => isObj(r.offered) && isObj(r.cards));
  const offered = v4.reduce((a, r) => sumInto(a, r.offered), {});
  if (!Object.keys(offered).length) return '';
  const picked = v4.reduce((a, r) => sumInto(a, r.cards), {});
  const lines = Object.entries(offered)
    .map(([id, n]) => ({ id, n, p: Math.min(picked[id] ?? 0, n) }))
    .sort((a, b) => a.p / a.n - b.p / b.n || b.n - a.n)
    .map(({ id, n, p }) => `| ${id} | ${n} | ${p} | ${fmt((p / n) * 100)}% |`);
  return `${[
    `## Картки: запропоновано і взято (v4, забігів: ${v4.length})`,
    '',
    'Згори — найчастіше відкидані. Частка з кількох пропозицій — шум.',
    '',
    '| Картка | Запропоновано | Взято | Взяли |',
    '|---|---|---|---|',
    ...lines,
  ].join('\n')}\n`;
}

/** Шкода за джерелом (зброя, скіл, трофей, форма, клони): частка, шкода за хвилину гри, частка по босах. */
export function damageSection(rows) {
  const v4 = rows.filter((r) => isObj(r.dmg) && r.t > 0);
  const dmg = v4.reduce((a, r) => sumInto(a, r.dmg), {});
  const total = Object.values(dmg).reduce((a, n) => a + n, 0);
  if (!total) return '';
  const boss = v4.reduce((a, r) => sumInto(a, r.dmgBoss), {});
  const bossTotal = Object.values(boss).reduce((a, n) => a + n, 0);
  const minutes = v4.reduce((a, r) => a + r.t, 0) / 60;
  const lines = Object.entries(dmg)
    .sort((a, b) => b[1] - a[1])
    .map(([src, n]) => `| ${src} | ${fmt(n)} | ${fmt((n / total) * 100)}% | ${fmt(n / minutes)} | ${bossTotal ? `${fmt(((boss[src] ?? 0) / bossTotal) * 100)}%` : '—'} |`);
  return `${[
    `## Шкода за джерелом (v4, забігів: ${v4.length}, ${fmt(minutes, 1)} хв гри)`,
    '',
    'clones — клони «Я КОЛЯ» будь-якою зброєю; ? — джерело не підписане (баг запису).',
    '',
    '| Джерело | Шкода | Частка | За хвилину | Частка по босах |',
    '|---|---|---|---|---|',
    ...lines,
  ].join('\n')}\n`;
}
