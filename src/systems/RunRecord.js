// Запис одного забігу гравця у форматі бота балансу (scripts/bot/summarize.js), щоб порівнювати бота з людьми 1:1.
// Чисті функції без Phaser: кожна повертає новий запис. Особистого нічого: ні ніка, ні ID; dev — лише модель/ОС/екран
// (systems/DeviceInfo.js), runNo — котрий це забіг на пристрої (крива навчання).
const BOSS_OF = { boss: 'spider' }; // тип ворога → id боса, як у боті
const r1 = (x) => Math.round(x * 10) / 10;

export function newRecord({ startedAtMs, variant, build, dev = null, runNo = null }) {
  return {
    startedAtMs, variant, build, dev, runNo, hits: {}, lastSrc: null, cards: [], bosses: {}, fpsSum: 0, fpsN: 0,
    jumps: 0, charged: 0, pauses: 0,
  };
}

/** Стрибок; charged — заряд справді спрацював (повне утримання, подія Player 'chargeFired'). */
export function recordJump(rec) {
  return { ...rec, jumps: rec.jumps + 1 };
}

export function recordCharge(rec) {
  return { ...rec, charged: rec.charged + 1 };
}

export function recordPause(rec) {
  return { ...rec, pauses: rec.pauses + 1 };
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

/** outcome: 'dead' (смерть) | 'quit' (вийшов у меню з паузи — у кинутого забігу вбивці немає). */
export function finishRecord(rec, { t, steps, distancePx, biome, stage, loop, maxLevel, slots }, outcome = 'dead') {
  return {
    rid: String(rec.startedAtMs), build: rec.build, variant: rec.variant, skill: 'human', picks: 'human', outcome,
    t: r1(t), steps, distancePx: Math.round(distancePx), biome, stage, loop,
    killer: outcome === 'dead' ? rec.lastSrc ?? '?' : null, maxLevel, cards: rec.cards, bosses: rec.bosses, hits: rec.hits, slots,
    fps: rec.fpsN ? Math.round(rec.fpsSum / rec.fpsN) : null,
    jumps: rec.jumps ?? 0, charged: rec.charged ?? 0, pauses: rec.pauses ?? 0, runNo: rec.runNo ?? null, dev: rec.dev ?? null,
  };
}
