// Патч 2026-12-21, етап Б: фон лаконічного меню — слайм сам стрибає між стінами від шипів. Чиста логіка без Phaser;
// малює scenes/MenuDemoView.js. Випадковість — косметика (fxRand передає сцена), на геймплей не впливає.

// speed — шипи їдуть униз, px/с; spawnMs ± jitter — між шипами; minGapPx — новий шип не ближче до попереднього;
// reactPx — слайм стрибає, коли шип на його стіні вище за нього ближче цього; jumpMs — тривалість стрибка. [Claude]
export const DEMO = { speed: 260, spawnMs: 1000, jitter: 0.35, minGapPx: 260, reactPx: 170, jumpMs: 360 };

export function createDemo() {
  return { side: 'left', jump: null, spikes: [], untilSpawn: 500 };
}

const other = (side) => (side === 'left' ? 'right' : 'left');

/**
 * Крок демо на dt мс. view: { slimeY, topY (де з'являється шип), bottomY (де зникає) }; rnd — () => [0, 1).
 * Повертає новий стан, старий не міняє.
 */
export function stepDemo(st, dt, view, rnd, cfg = DEMO) {
  const dy = (cfg.speed * dt) / 1000;
  const spikes = st.spikes.map((s) => ({ ...s, y: s.y + dy })).filter((s) => s.y <= view.bottomY);
  let untilSpawn = st.untilSpawn - dt;
  if (untilSpawn <= 0 && !spikes.some((s) => s.y < view.topY + cfg.minGapPx)) {
    spikes.push({ side: rnd() < 0.5 ? 'left' : 'right', y: view.topY });
    untilSpawn = cfg.spawnMs * (1 + cfg.jitter * (rnd() * 2 - 1));
  }
  let { side, jump } = st;
  if (jump) {
    const t = jump.t + dt;
    if (t >= cfg.jumpMs) {
      side = jump.to;
      jump = null;
    } else jump = { ...jump, t };
  }
  if (!jump && spikes.some((s) => s.side === side && s.y < view.slimeY && view.slimeY - s.y < cfg.reactPx)) {
    jump = { from: side, to: other(side), t: 0 };
  }
  return { side, jump, spikes, untilSpawn };
}

/** Де слайм: frac 0 — ліва стіна … 1 — права, lift 0…1 — висота дуги, flip — дивиться ліворуч (сидить на правій). */
export function demoPose(st, cfg = DEMO) {
  if (!st.jump) return { frac: st.side === 'left' ? 0 : 1, lift: 0, flip: st.side === 'right' };
  const f = Math.min(1, st.jump.t / cfg.jumpMs);
  const from = st.jump.from === 'left' ? 0 : 1;
  return { frac: from + (1 - 2 * from) * f, lift: Math.sin(Math.PI * f), flip: st.jump.to === 'right' };
}
