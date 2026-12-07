/**
 * «Сліпі удари» (2026-12-05): чому бота вдарили — не бачив, побачив запізно чи бачив, але не втік.
 *
 * До цього причину кожного удару шукали вручну (HITCTX, покадрова траса) — це забирало більшість часу на локацію.
 * Трекер щокадру (коли бот вирішує) отримує список загроз: ключ об'єкта, назву джерела (як у hurtPlayer) і чи прогноз
 * каже, що ця загроза влучить у гравця на його стіні в найближчі ~1,2 с. На удар — класифікація:
 *   unseen  — джерела не було серед того, що бот розглядає, останні seenWindowS с: прогалина сприйняття;
 *   ignored — об'єкт був на екрані, але бот його відкинув (ще не помітив за скілом, далекий переслідувач, harmless);
 *   late    — бачив, але прогноз показав удар менш ніж за reactS до нього (або не показав): прогноз не той (телепорт,
 *             доворот, попередження, якого бот не читає);
 *   trapped — прогноз показав удар вчасно, а бот не втік: рішення (обидві стіни закриті, panic, стрибок у щось).
 * Удар у польоті (2026-12-06, розбір шипів): трекер прогнозує лише стояння на стіні, тож late/trapped у стрибку брехали:
 *   panic   — стрибок почався з panic: бот знав, що удару не уникнути, і вибрав пізніший (56 з ~80 «late» шипів у sweep);
 *   inJump  — інший стрибок (план, ведмідь, рука, подарунок): у польоті бот нічого не вирішує.
 *   unseen/ignored у стрибку лишаються — це прогалина сприйняття, хоч де б бот був.
 * Збіг — спершу за об'єктом (ключ), інакше за назвою: віртуальні загрози (тінь, смуга) мають інший об'єкт, ніж те, що б'є.
 */
export function createHitTracker({ reactS = 0.3, seenWindowS = 3 } = {}) {
  const byKey = new WeakMap(); // об'єкт → { seenAt, dangerFrom }
  const byName = new Map(); // назва → { seenAt, dangerFrom }
  const upd = (rec, now, predicted, listed) => {
    rec.rawAt = now;
    if (!listed) return;
    rec.seenAt = now;
    if (predicted) rec.dangerFrom ??= now;
    else rec.dangerFrom = null;
  };
  // за кадр одна назва може мати кілька об'єктів: небезпека назви — від найранішого з тих, що зараз небезпечні
  return {
    frame(now, items) {
      const names = new Map();
      for (const it of items) {
        if (it.key && typeof it.key === 'object') {
          const r = byKey.get(it.key) ?? {};
          upd(r, now, it.predicted, it.listed !== false);
          byKey.set(it.key, r);
        }
        if (!it.name) continue;
        const prev = names.get(it.name) ?? { predicted: false, listed: false };
        names.set(it.name, { predicted: prev.predicted || (it.listed !== false && it.predicted), listed: prev.listed || it.listed !== false });
      }
      for (const [name, f] of names) {
        const r = byName.get(name) ?? {};
        upd(r, now, f.predicted, f.listed);
        byName.set(name, r);
      }
    },
    /** now, key — об'єкт, що вдарив (або null), name — назва джерела, jump — поточний стрибок { why } або null.
     *  → { cls, lead } (lead у с або null). */
    hit(now, key, name, jump = null) {
      const recs = [key && typeof key === 'object' ? byKey.get(key) : null, name ? byName.get(name) : null].filter(Boolean);
      const seen = recs.some((r) => now - r.seenAt <= seenWindowS);
      if (!seen) return { cls: recs.some((r) => now - r.rawAt <= seenWindowS) ? 'ignored' : 'unseen', lead: null };
      const leads = recs.filter((r) => r.dangerFrom != null && now - r.seenAt <= seenWindowS).map((r) => now - r.dangerFrom);
      const lead = leads.length ? Math.max(...leads) : null;
      const cls = jump ? (jump.why === 'panic' ? 'panic' : 'inJump') : lead != null && lead >= reactS ? 'trapped' : 'late';
      return { cls, lead: lead == null ? null : +lead.toFixed(2) };
    },
  };
}

export const HIT_CLASSES = ['unseen', 'ignored', 'late', 'trapped', 'panic', 'inJump'];

/** Зведення ударів [{ src, cls }] → { src: { hits, ...HIT_CLASSES } }, найчастіші зверху. */
export function blindSummary(hits) {
  const out = {};
  for (const h of hits) {
    const r = (out[h.src] ??= { hits: 0, ...Object.fromEntries(HIT_CLASSES.map((c) => [c, 0])) });
    r.hits += 1;
    if (h.cls) r[h.cls] += 1;
  }
  return Object.fromEntries(Object.entries(out).sort((a, b) => b[1].hits - a[1].hits));
}
