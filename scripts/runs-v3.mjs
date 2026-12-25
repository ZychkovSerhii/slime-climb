// Розділи звіту забігів із полів запису v3 (фідбек-14 етап 1, systems/RunRecord.js): коло × біом, бої з босами,
// Кроки й досвід за джерелом, моменти «1 життя», окремий забіг (--rid). Записи без цих полів (v2) пропускаються.
const BIOME_ORDER = ['cave', 'winter', 'bamboo', 'lava', 'grass', 'hell'];

const median = (xs) => {
  const v = xs.filter(Number.isFinite).sort((a, b) => a - b);
  if (!v.length) return null;
  const m = Math.floor(v.length / 2);
  return v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2;
};
const fmt = (x, d = 0) => (x == null ? '—' : String(Math.round(x * 10 ** d) / 10 ** d));
const sum = (xs) => xs.reduce((a, x) => a + (Number.isFinite(x) ? x : 0), 0);
const top = (obj, n = 4) => Object.entries(obj).sort((a, b) => b[1] - a[1]).slice(0, n).map(([k, v]) => `${k} ${v}`).join(', ') || '—';
const add = (acc, obj) => {
  for (const [k, v] of Object.entries(obj ?? {})) if (Number.isFinite(v)) acc[k] = (acc[k] ?? 0) + v;
  return acc;
};

/** 'grass@2' → { id: 'grass', loop: 2 }; голий id — 1-ше коло. */
export function splitKey(key) {
  const [id, l] = String(key).split('@');
  return { id, loop: l ? Number(l) : 1 };
}
const keyOrder = (order) => (a, b) => {
  const x = splitKey(a);
  const y = splitKey(b);
  return x.loop - y.loop || (order.indexOf(x.id) + 1 || 99) - (order.indexOf(y.id) + 1 || 99) || x.id.localeCompare(y.id);
};

const v3 = (rows) => rows.filter((r) => r.biomes && typeof r.biomes === 'object');

/** Коло × біом: у скількох забігах був, сумарний і медіанний час, удари на хвилину, хто б'є. */
export function biomeSection(rows) {
  const rs = v3(rows);
  if (!rs.length) return '';
  const acc = new Map();
  for (const r of rs) {
    for (const [k, b] of Object.entries(r.biomes)) {
      if (!acc.has(k)) acc.set(k, { runs: 0, ts: [], hits: {} });
      const a = acc.get(k);
      a.runs += 1;
      a.ts.push(b?.t);
      add(a.hits, b?.hits);
    }
  }
  const lines = [
    '## Коло × біом (запис v3)', '', `Забігів з полем biomes: ${rs.length}. Удари — справжнє джерело (з фідбеку-14 етапу 1).`, '',
    '| Коло | Біом | забігів | час: медіана / усього, с | удари | ударів за хв | хто б\'є |', '|---|---|---|---|---|---|---|',
  ];
  for (const k of [...acc.keys()].sort(keyOrder(BIOME_ORDER))) {
    const a = acc.get(k);
    const { id, loop } = splitKey(k);
    const total = sum(a.ts);
    const hits = sum(Object.values(a.hits));
    lines.push(`| ${loop} | ${id} | ${a.runs} | ${fmt(median(a.ts))} / ${fmt(total)} | ${hits} | ${total > 0 ? fmt((hits / total) * 60, 1) : '—'} | ${top(a.hits)} |`);
  }
  return `${lines.join('\n')}\n`;
}

/** Бої з босами по колах: скільки дійшли, скільки вбили, медіана тривалості бою (killedT − reachedT). */
export function bossSection(rows) {
  const rs = rows.filter((r) => r.v >= 3 && r.bosses && typeof r.bosses === 'object');
  if (!rs.length) return '';
  const acc = new Map();
  for (const r of rs) {
    for (const [k, b] of Object.entries(r.bosses)) {
      if (b?.reachedT == null) continue;
      if (!acc.has(k)) acc.set(k, { reached: 0, killed: 0, fights: [] });
      const a = acc.get(k);
      a.reached += 1;
      if (b.killedT != null) {
        a.killed += 1;
        a.fights.push(b.killedT - b.reachedT);
      }
    }
  }
  if (!acc.size) return '';
  const lines = ['## Боси по колах', '', '| Коло | Бос | дійшли | вбили | бій, с (медіана) | найшвидший, с |', '|---|---|---|---|---|---|'];
  const BOSSES = ['spider', 'bear', 'shkodko', 'kolya', 'lavaBear', 'kazan', 'zombie', 'plaksiy'];
  for (const k of [...acc.keys()].sort(keyOrder(BOSSES))) {
    const a = acc.get(k);
    const { id, loop } = splitKey(k);
    lines.push(`| ${loop} | ${id} | ${a.reached} | ${a.killed} | ${fmt(median(a.fights), 1)} | ${a.fights.length ? fmt(Math.min(...a.fights), 1) : '—'} |`);
  }
  return `${lines.join('\n')}\n`;
}

/** Кроки й досвід: за забіг і за хвилину, звідки; моменти «1 життя»; форми й невидимість. */
export function economySection(rows) {
  const rs = rows.filter((r) => r.v >= 3);
  if (!rs.length) return '';
  const steps = rs.map((r) => r.steps);
  const perMin = rs.filter((r) => r.t > 0).map((r) => (r.steps / r.t) * 60);
  const stepsFrom = rs.reduce((a, r) => add(a, r.stepsFrom), {});
  const xpFrom = rs.reduce((a, r) => add(a, r.xpFrom), {});
  const oneHp = rs.reduce((a, r) => add(a, r.oneHp), {});
  const forms = rs.reduce((a, r) => add(a, r.forms), {});
  const invis = sum(rs.map((r) => r.invis));
  return `${[
    '## Кроки, досвід, «1 життя»',
    '',
    `Кроки за забіг: медіана ${fmt(median(steps))}, за хвилину ${fmt(median(perMin), 1)} (забігів: ${rs.length}). Звідки (усього): ${top(stepsFrom, 6)}.`,
    `Досвід звідки (усього): ${top(xpFrom, 6)}.`,
    `Моменти «1 життя»: ${oneHp.n ?? 0}; вилікувались ${oneHp.healed ?? 0}, загинули ${oneHp.died ?? 0}; на 1 житті форм ${oneHp.form ?? 0}, невидимостей ${oneHp.invis ?? 0}.`,
    `Форми (усього): ${top(forms, 6)}; невидимість: ${invis}.`,
  ].join('\n')}\n`;
}

/** Один забіг (--rid): підсумок, біоми з ударами, боси, картки, Кроки. */
export function runDetail(r) {
  if (!r) return 'Забіг не знайдено.\n';
  const lines = [
    `# Забіг ${r.rid} (збірка ${r.build ?? '?'}, ${r.variant ?? '?'}, запис v${r.v ?? 2})`,
    '',
    `${r.outcome === 'quit' ? 'Кинутий' : `Загинув від «${r.killer ?? '?'}»`} на ${fmt(r.t)} с: ${r.biome ?? '?'}, коло ${(r.loop ?? 0) + 1}, рівень ${r.maxLevel ?? '?'}, Кроків ${r.steps ?? '?'}, fps ${r.fps ?? '—'}.`,
    `Зброя: ${(r.slots ?? []).filter(Boolean).join(' + ') || '—'}. Удари: ${top(r.hits ?? {}, 8)}.`,
  ];
  if (r.biomes) {
    lines.push('', '| Коло | Біом | час, с | хто б\'є |', '|---|---|---|---|');
    for (const k of Object.keys(r.biomes).sort(keyOrder(BIOME_ORDER))) {
      const { id, loop } = splitKey(k);
      lines.push(`| ${loop} | ${id} | ${fmt(r.biomes[k]?.t)} | ${top(r.biomes[k]?.hits ?? {}, 6)} |`);
    }
  }
  const bosses = Object.entries(r.bosses ?? {});
  if (bosses.length) {
    lines.push('', `Боси: ${bosses.map(([k, b]) => `${k} ${b.killedT != null ? `${fmt(b.killedT - b.reachedT, 1)} с` : 'не вбив'}`).join(', ')}.`);
  }
  const cards = Array.isArray(r.cards) ? r.cards.reduce((a, c) => add(a, { [c]: 1 }), {}) : r.cards ?? {};
  lines.push(`Картки (${sum(Object.values(cards))}): ${top(cards, 12)}.`);
  if (r.v >= 3) {
    lines.push(`Кроки звідки: ${top(r.stepsFrom ?? {}, 6)}; досвід звідки: ${top(r.xpFrom ?? {}, 6)}.`);
    const o = r.oneHp ?? {};
    lines.push(`«1 життя»: ${o.n ?? 0} разів, вилікувався ${o.healed ?? 0}, форм ${o.form ?? 0}, невидимостей ${o.invis ?? 0}; форми: ${top(r.forms ?? {}, 6)}; невидимість ${r.invis ?? 0}.`);
  }
  return `${lines.join('\n')}\n`;
}
