// Зведення забігів бота балансу (results.jsonl → summary.json / summary.md).
// Рядки з fps < LOW_FPS не йдуть у медіани й частки: maxDeltaMs сповільнює гру, і час там уже не той.
// timeout — бот живий на ліміті часу (t = ліміт, у медіані як цензурований знизу); error — забіг зламався, не рахується;
// stalled — спрацював запасний ліміт реального часу, бо годинник гри стояв (картка не взялась, пауза) — теж не рахується.

export const LOW_FPS = 20;
export const BOSS_IDS = ['spider', 'bear', 'shkodko', 'kolya', 'lavaBear', 'kazan', 'zombie', 'plaksiy'];

const quantile = (xs, q) => {
  if (!xs.length) return null;
  const a = [...xs].sort((x, y) => x - y);
  const i = (a.length - 1) * q;
  const lo = Math.floor(i);
  const hi = Math.ceil(i);
  return Math.round((a[lo] + (a[hi] - a[lo]) * (i - lo)) * 10) / 10;
};

export function summarize(rows) {
  const groups = new Map();
  for (const r of rows) {
    const key = `${r.variant}|${r.skill}|${r.picks}`;
    if (!groups.has(key)) groups.set(key, { variant: r.variant, skill: r.skill, picks: r.picks, rows: [] });
    groups.get(key).rows.push(r);
  }
  return [...groups.values()].map(({ variant, skill, picks, rows: rs }) => {
    const broken = (r) => r.outcome === 'error' || r.outcome === 'stalled';
    const valid = rs.filter((r) => !broken(r) && (r.fps ?? 60) >= LOW_FPS);
    const ts = valid.map((r) => r.t);
    const bosses = {};
    for (const id of BOSS_IDS) {
      const reached = valid.filter((r) => r.bosses?.[id]?.reachedT != null).length;
      const killed = valid.filter((r) => r.bosses?.[id]?.killedT != null).length;
      if (reached) bosses[id] = { reached: reached / valid.length, killed: killed / valid.length };
    }
    const killers = {};
    for (const r of valid) if (r.outcome === 'dead') killers[r.killer] = (killers[r.killer] ?? 0) + 1;
    return {
      variant, skill, picks,
      n: rs.length,
      lowFps: rs.filter((r) => !broken(r) && (r.fps ?? 60) < LOW_FPS).length,
      errors: rs.filter((r) => r.outcome === 'error').length,
      timeouts: rs.filter((r) => r.outcome === 'timeout').length,
      stalled: rs.filter((r) => r.outcome === 'stalled').length,
      tMedian: quantile(ts, 0.5), tP25: quantile(ts, 0.25), tP75: quantile(ts, 0.75),
      distMedian: quantile(valid.map((r) => r.distancePx), 0.5),
      bosses,
      killers: Object.entries(killers).sort((a, b) => b[1] - a[1]).slice(0, 5),
    };
  });
}

const pct = (x) => (x == null ? '—' : `${Math.round(x * 100)}%`);

export function renderMarkdown(groups) {
  const lines = [
    '# Звіт бота балансу',
    '',
    `Рядки з fps < ${LOW_FPS}, зламані й «зависли» (годинник гри стояв) у медіани й частки не входять. «до/вбив» — частка забігів, що дійшли до боса / вбили його.`,
    '',
    `| Варіант | Скіл | Картки | n | fps<${LOW_FPS} | помилки | зависли | ліміт часу | смерть p25 / медіана / p75, с | висота (медіана, px) | ${BOSS_IDS.join(' | ')} | хто вбиває |`,
    `|${'---|'.repeat(11 + BOSS_IDS.length)}`,
  ];
  for (const g of groups) {
    const b = BOSS_IDS.map((id) => (g.bosses[id] ? `${pct(g.bosses[id].reached)}/${pct(g.bosses[id].killed)}` : '—'));
    const k = g.killers.map(([who, c]) => `${who} ${c}`).join(', ') || '—';
    lines.push(`| ${g.variant} | ${g.skill} | ${g.picks} | ${g.n} | ${g.lowFps} | ${g.errors} | ${g.stalled} | ${g.timeouts} | ${g.tP25 ?? '—'} / ${g.tMedian ?? '—'} / ${g.tP75 ?? '—'} | ${g.distMedian ?? '—'} | ${b.join(' | ')} | ${k} |`);
  }
  return `${lines.join('\n')}\n`;
}
