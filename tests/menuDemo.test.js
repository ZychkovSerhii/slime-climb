// Патч 2026-12-21, етап Б: фон меню — слайм стрибає від шипів. Чиста логіка (systems/MenuDemo.js).
import { describe, expect, test } from 'vitest';
import { DEMO, createDemo, demoPose, stepDemo } from '../src/systems/MenuDemo.js';

const view = { slimeY: 800, topY: -40, bottomY: 1320 };
const seq = (...xs) => {
  let i = 0;
  return () => xs[i++ % xs.length];
};

describe('фон меню: слайм тікає від шипів', () => {
  test('старт: зліва, без шипів, без стрибка', () => {
    const st = createDemo();
    expect(st.side).toBe('left');
    expect(st.jump).toBe(null);
    expect(st.spikes).toEqual([]);
  });

  test('шипи їдуть униз і зникають за краєм', () => {
    let st = { ...createDemo(), untilSpawn: 1e9, spikes: [{ side: 'right', y: 100 }, { side: 'right', y: 1310 }] };
    st = stepDemo(st, 100, view, seq(0.5));
    expect(st.spikes).toEqual([{ side: 'right', y: 100 + DEMO.speed * 0.1 }]);
  });

  test('шип на його стіні близько згори — стрибає на іншу', () => {
    let st = { ...createDemo(), untilSpawn: 1e9, spikes: [{ side: 'left', y: view.slimeY - DEMO.reactPx + 10 }] };
    st = stepDemo(st, 16, view, seq(0.5));
    expect(st.jump).toEqual({ from: 'left', to: 'right', t: 0 });
    st = stepDemo(st, DEMO.jumpMs, view, seq(0.5));
    expect(st.side).toBe('right');
    expect(st.jump).toBe(null);
  });

  test('далекий шип, шип на іншій стіні чи вже нижче — не стрибає', () => {
    const far = { ...createDemo(), untilSpawn: 1e9, spikes: [{ side: 'left', y: view.slimeY - DEMO.reactPx - 200 }] };
    expect(stepDemo(far, 16, view, seq(0.5)).jump).toBe(null);
    const other = { ...createDemo(), untilSpawn: 1e9, spikes: [{ side: 'right', y: view.slimeY - 50 }] };
    expect(stepDemo(other, 16, view, seq(0.5)).jump).toBe(null);
    const below = { ...createDemo(), untilSpawn: 1e9, spikes: [{ side: 'left', y: view.slimeY + 60 }] };
    expect(stepDemo(below, 16, view, seq(0.5)).jump).toBe(null);
  });

  test('новий шип не ближче minGapPx до попереднього', () => {
    const st = { ...createDemo(), untilSpawn: 0, spikes: [{ side: 'left', y: view.topY + DEMO.minGapPx - 50 }] };
    expect(stepDemo(st, 1, view, seq(0.1)).spikes.length).toBe(1);
    const free = { ...createDemo(), untilSpawn: 0, spikes: [] };
    const after = stepDemo(free, 1, view, seq(0.9, 0.5));
    expect(after.spikes).toEqual([{ side: 'right', y: view.topY }]);
    expect(after.untilSpawn).toBeGreaterThan(0);
  });

  test('довгий прогін: слайм жодного разу не стоїть на шипі', () => {
    let s = 12345;
    const rnd = () => ((s = (s * 1103515245 + 12345) % 2147483648) / 2147483648);
    let st = createDemo();
    let jumps = 0;
    for (let i = 0; i < 6000; i++) {
      const was = st.jump;
      st = stepDemo(st, 16, view, rnd);
      if (!was && st.jump) jumps++;
      if (!st.jump) for (const sp of st.spikes) expect(sp.side === st.side && Math.abs(sp.y - view.slimeY) < 30).toBe(false);
    }
    expect(jumps).toBeGreaterThan(10);
  });

  test('поза: на стіні frac 0/1, у стрибку між ними з дугою', () => {
    expect(demoPose(createDemo())).toEqual({ frac: 0, lift: 0, flip: false });
    const mid = demoPose({ side: 'left', jump: { from: 'left', to: 'right', t: DEMO.jumpMs / 2 }, spikes: [] });
    expect(mid.frac).toBeCloseTo(0.5, 9);
    expect(mid.lift).toBeCloseTo(1, 9);
    expect(demoPose({ side: 'right', jump: null, spikes: [] })).toEqual({ frac: 1, lift: 0, flip: true });
  });
});
