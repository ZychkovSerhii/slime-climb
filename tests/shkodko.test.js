import { describe, expect, test } from 'vitest';
import { BALANCE } from '../src/config/balance.js';
import {
  afterTrainHp, blastHits, bombFuseMs, bombTargets, candyAngles, candyClear, createRush, danceBounds, danceTarget, peekDamage,
  phaseFor, pickCandyX, pickGiftX, rushDueCount, rushHeal, rushOver,
} from '../src/systems/ShkodkoPlanner.js';

const S = BALANCE.shkodko;
const seq = (...v) => { let i = 0; return () => v[i++ % v.length]; };

describe('фази Шкодька', () => {
  test('пороги 80 / 50 / 30%', () => {
    expect(phaseFor(1)).toBe(1);
    expect(phaseFor(0.8)).toBe(2);
    expect(phaseFor(0.5)).toBe(3);
    expect(phaseFor(0.3)).toBe(4);
  });
  test('не відкочуються після лікування', () => {
    expect(phaseFor(0.65, 3)).toBe(3);
  });
});

describe('танець', () => {
  const b = danceBounds(540, 30, 600);
  test('зона між стінами і над гравцем', () => {
    expect(b.minX).toBe(BALANCE.wallWidth + 30);
    expect(b.maxX).toBe(540 - BALANCE.wallWidth - 30);
    expect(b.maxY).toBe(600 - S.zone.bottomGap);
  });
  test('кожна aimEvery-та точка — на гравця, в межах зони', () => {
    const t = danceTarget(4, 4, { x: 10, y: 700 }, b, Math.random);
    expect(t).toEqual({ x: b.minX, y: 700, aimed: true });
    const r = danceTarget(3, 4, { x: 10, y: 700 }, b, seq(0.5));
    expect(r.aimed).toBe(false);
    expect(r.x).toBeCloseTo((b.minX + b.maxX) / 2);
  });
  test('фідбек-15: без ривка зависає над гравцем, а не таранить його', () => {
    expect(danceTarget(4, 4, { x: 10, y: 700 }, b, Math.random, 220)).toEqual({ x: b.minX, y: 480, aimed: true });
    expect(danceTarget(4, 4, { x: 10, y: 300 }, b, Math.random, 220).y).toBe(b.minY);
  });
  test('фідбек-15: цукерки лише згори й не впритул', () => {
    const C = S.candy;
    const p = { x: 100, y: 700 };
    expect(candyClear({ x: 440, y: 700 }, p)).toBe(false); // з висоти гравця, хоч і з іншої стіни
    expect(candyClear({ x: 440, y: 700 - C.minAbovePx }, p)).toBe(true);
    expect(candyClear({ x: 100, y: 700 - C.minAbovePx }, p)).toBe(C.minAbovePx >= C.minPx);
    expect(candyClear({ x: 440, y: 800 }, p)).toBe(false); // знизу
  });
});

describe('бомби', () => {
  test('цілі в межах коридору', () => {
    for (const t of bombTargets(50, { x: 100, y: 600 }, 80, 460, Math.random)) {
      expect(t.x).toBeGreaterThanOrEqual(80);
      expect(t.x).toBeLessThanOrEqual(460);
      expect(t.y).toBeLessThanOrEqual(600);
    }
  });
  test('запал 2–3 с', () => {
    expect(bombFuseMs(() => 0)).toBe(S.bomb.fuseMinMs);
    expect(bombFuseMs(() => 0.999)).toBeLessThan(S.bomb.fuseMaxMs);
  });
  test('вибух б\'є лише в радіусі', () => {
    expect(blastHits({ x: 0, y: 0 }, { x: S.bomb.radiusPx - 1, y: 0 })).toBe(true);
    expect(blastHits({ x: 0, y: 0 }, { x: S.bomb.radiusPx + 1, y: 0 })).toBe(false);
  });
});

describe('подарунковий дощ', () => {
  const R = S.rush;
  test('рівномірно за durationMs, перший одразу', () => {
    const r = createRush(1000);
    expect(rushDueCount(r, 1000)).toBe(1);
    expect(rushDueCount(r, 1000 + R.durationMs / 2)).toBe(R.count / 2 + 1);
    expect(rushDueCount(r, 1000 + R.durationMs * 2)).toBe(R.count);
  });
  test('кінець — після часу падіння останнього', () => {
    const r = createRush(0);
    expect(rushOver(r, R.durationMs, 2000)).toBe(false);
    expect(rushOver(r, R.durationMs + 2000, 2000)).toBe(true);
  });
  test('ціль виконано — не лікує; ні — +25% (фідбек-6), не вище 75%', () => {
    expect(rushHeal(40, 100, R.goal)).toBe(40);
    expect(rushHeal(40, 100, 8)).toBe(40);
    expect(rushHeal(30, 100, 5)).toBeCloseTo(55); // фідбек-6: +25% за провал, скільки б не зібрав
    expect(rushHeal(30, 100, 0)).toBeCloseTo(55);
    expect(rushHeal(50, 100, 0)).toBe(75); // дощ на 50% → провал дає рівно +25% (стеля healCap)
    expect(rushHeal(60, 100, 0)).toBe(75);
    expect(rushHeal(80, 100, 0)).toBe(80); // ніколи не знижує
  });
});

describe('потяг', () => {
  test('визирання не збиває нижче 15%', () => {
    expect(peekDamage(30, 100, 5)).toBe(25);
    expect(peekDamage(16, 100, 5)).toBe(15);
    expect(peekDamage(15, 100, 5)).toBe(15);
  });
  test('після потяга HP ≤ 15%', () => {
    expect(afterTrainHp(28, 100)).toBe(15);
    expect(afterTrainHp(12, 100)).toBe(12);
    expect(afterTrainHp(0.4, 100)).toBe(1);
  });
});

test('віяло цукерок симетричне', () => {
  const a = candyAngles(0);
  expect(a.length).toBe(S.candy.count);
  expect(a[0]).toBeCloseTo(-a[a.length - 1]);
});

describe('фідбек-7: подарунки дощу не накладаються', () => {
  test('pickGiftX тримає minGap від попередніх, коли є місце', () => {
    const gap = BALANCE.shkodko.rush.minGapX;
    let seed = 7;
    const rng = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const xs = [];
    for (let i = 0; i < 3; i++) xs.push(pickGiftX(rng, 60, 660, xs, gap));
    for (let i = 1; i < xs.length; i++) expect(Math.min(...xs.slice(0, i).map((p) => Math.abs(p - xs[i])))).toBeGreaterThanOrEqual(gap);
  });
  test('x лишається в смузі з відступом 20%', () => {
    const x = pickGiftX(() => 0, 60, 660, [], 110);
    expect(x).toBeGreaterThanOrEqual(60 + 120);
  });
  test('швидкість дощу −10% від колишніх 520, бафф при провалі +10%', () => {
    expect(BALANCE.shkodko.rush.fallSpeed).toBe(468);
    expect(BALANCE.shkodko.rush.failBuff).toBe(1.1);
  });
});

describe('фідбек-11: цукерки дощу', () => {
  test('цукерка не ближче minGap до подарунків, якщо місце є; у смузі подарунків', () => {
    for (let i = 0; i < 50; i++) {
      const x = pickCandyX(Math.random, 60, 660, [300], 150);
      expect(Math.abs(x - 300)).toBeGreaterThanOrEqual(150);
      expect(x).toBeGreaterThanOrEqual(180);
      expect(x).toBeLessThanOrEqual(540);
    }
  });
  test('місця нема — null (цукерку відкладають)', () => {
    expect(pickCandyX(() => 0, 60, 660, [200, 360, 520], 150)).toBeNull();
  });
});
