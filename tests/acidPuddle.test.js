import { describe, expect, test } from 'vitest';
import { BALANCE } from '../src/config/balance.js';
import { puddleAdvance, puddleTickReady } from '../src/systems/Weapons.js';

const A = BALANCE.weaponUpgrades.acid;

describe('контент-18: калюжа кислоти', () => {
  test('калюжа на puddleMs б\'є 4 рази (спершу тік, потім зникнення)', () => {
    for (const dt of [16, 16.7, 33, 50]) {
      let age = 0;
      let done = 0;
      let ticks = 0;
      for (let i = 0; i < 1000; i++) {
        const r = puddleAdvance(age, done, dt, A.puddleMs, A.puddleTickMs);
        age = r.ageMs;
        done = r.ticksDone;
        if (r.tick) ticks++;
        if (r.expired) break;
      }
      expect(ticks).toBe(A.puddleMs / A.puddleTickMs);
    }
  });

  test('одне вікно тіку на ворога, скільки б калюж його не накривало', () => {
    // 6 калюж з різними фазами; кожна кличе гейт у свої моменти; ворог отримує не більше одного удару на вікно
    let last = null;
    let hits = 0;
    const phases = [0, 80, 160, 240, 320, 400];
    for (let now = 0; now <= 2000; now += 10) {
      for (const ph of phases) {
        if (now >= ph + 500 && (now - ph) % 500 === 0 && puddleTickReady(last, now, A.puddleTickMs)) {
          last = now;
          hits++;
        }
      }
    }
    // за 2 с (4 вікна по 500 мс) — не більше 4 ударів, а не 6 калюж × 3–4
    expect(hits).toBeLessThanOrEqual(4);
    expect(hits).toBeGreaterThanOrEqual(3);
  });

  test('гейт: перший удар проходить, повторний у тому ж вікні — ні, наступне вікно — так', () => {
    expect(puddleTickReady(null, 1000, 500)).toBe(true);
    expect(puddleTickReady(1000, 1100, 500)).toBe(false);
    expect(puddleTickReady(1000, 1499, 500)).toBe(true); // кадр не точно 500 мс — допуск
    expect(puddleTickReady(1000, 1700, 500)).toBe(true);
  });
});
