// Запис одного забігу гравця у форматі бота балансу (scripts/bot/summarize.js), щоб порівнювати бота з людьми 1:1.
// Чисті функції без Phaser: кожна повертає новий запис. Особистого нічого (ні ніка, ні пристрою).
const BOSS_OF = { boss: 'spider' }; // тип ворога → id боса, як у боті
const r1 = (x) => Math.round(x * 10) / 10;

export function newRecord({ startedAtMs, variant, build }) {
  return { startedAtMs, variant, build, hits: {}, lastSrc: null, cards: [], bosses: {}, fpsSum: 0, fpsN: 0 };
}

export function recordHit(rec, t, src) {
  return { ...rec, hits: { ...rec.hits, [src]: (rec.hits[src] ?? 0) + 1 }, lastSrc: src, lastHitT: r1(t) };
}

export function recordPick(rec, id) {
  return { ...rec, cards: [...rec.cards, id] };
}

/** what: 'reached' | 'killed'; перше значення лишається. «Вбив» без «дійшов» не пишемо — як у боті. */
export function recordBoss(rec, type, what, t) {
  const id = BOSS_OF[type] ?? type;
  const cur = rec.bosses[id];
  if (what === 'reached') {
    if (cur?.reachedT != null) return rec;
    return { ...rec, bosses: { ...rec.bosses, [id]: { reachedT: r1(t), killedT: cur?.killedT ?? null } } };
  }
  if (!cur || cur.killedT != null) return rec;
  return { ...rec, bosses: { ...rec.bosses, [id]: { ...cur, killedT: r1(t) } } };
}

export function recordFps(rec, fps) {
  if (!Number.isFinite(fps)) return rec;
  return { ...rec, fpsSum: rec.fpsSum + fps, fpsN: rec.fpsN + 1 };
}

export function finishRecord(rec, { t, steps, distancePx, biome, stage, loop, maxLevel, slots }) {
  return {
    rid: String(rec.startedAtMs), build: rec.build, variant: rec.variant, skill: 'human', picks: 'human', outcome: 'dead',
    t: r1(t), steps, distancePx: Math.round(distancePx), biome, stage, loop,
    killer: rec.lastSrc ?? '?', maxLevel, cards: rec.cards, bosses: rec.bosses, hits: rec.hits, slots,
    fps: rec.fpsN ? Math.round(rec.fpsSum / rec.fpsN) : null,
  };
}
