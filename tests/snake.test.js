import { afterEach, describe, expect, test } from 'vitest';
import { BALANCE } from '../src/config/balance.js';
import { mulberry32, overrideRand } from '../src/systems/Rng.js';
import {
  addLeg, advanceHead, atLowestRow, createPath, createSnake, divesClear, extendPath, headTimeTo, nextLeg, pathLength, pointAt, snakeLayout,
  upcomingDive,
} from '../src/systems/Snake.js';

const T = BALANCE.shkodko.train;
const W = 720;
const PLAYER_Y = 1280 * BALANCE.playerYRatio;
const CAR_W = 72 * T.carScale;
const CAR_H = 40 * T.carScale;

describe('шлях', () => {
  test('довжина й точка посередині', () => {
    const p = createPath([{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 100, y: 50 }]);
    expect(pathLength(p)).toBe(150);
    expect(pointAt(p, 50)).toMatchObject({ x: 50, y: 0, angle: 0 });
    expect(pointAt(p, 125)).toMatchObject({ x: 100, y: 25 });
    expect(pointAt(p, 125).angle).toBeCloseTo(Math.PI / 2);
    expect(pointAt(p, -10)).toMatchObject({ x: 0, y: 0 });
    expect(pointAt(p, 999)).toMatchObject({ x: 100, y: 50 });
  });
  test('extendPath не змінює вхід', () => {
    const p = createPath([{ x: 0, y: 0 }, { x: 10, y: 0 }]);
    const q = extendPath(p, [{ x: 10, y: 10 }]);
    expect(pathLength(p)).toBe(10);
    expect(pathLength(q)).toBe(20);
  });
});

describe('змійка (фідбек-6 п.18)', () => {
  const L = snakeLayout(W, PLAYER_Y, CAR_W, CAR_H);

  test('ряди не чіпають слизака навіть на найвищому стрибку', () => {
    const peak = BALANCE.jumpArcPx * BALANCE.holdArcMul;
    const lowest = Math.max(...L.rows);
    // тіло вагона квадратне зі стороною CAR_H (Train.Car.spawned); слизак ~48 px заввишки
    expect(lowest + CAR_H / 2).toBeLessThan(PLAYER_Y - peak - 24);
    expect(L.rows.length).toBeGreaterThanOrEqual(2);
  });
  test('ряди від стіни до стіни, повороти відбиваються від верхнього й нижнього', () => {
    let s = createSnake(L, 16, CAR_W);
    const seen = [];
    for (let i = 0; i < 10; i++) {
      s = addLeg(s, L, false);
      seen.push(s.row);
    }
    expect(Math.max(...seen)).toBe(L.rows.length - 1);
    expect(Math.min(...seen)).toBe(0);
    for (const pt of s.path.points.slice(1)) expect(pt.y).toBeLessThan(PLAYER_Y - 200);
  });
  test('пірнання спускається до висоти гравця біля стіни й повертається вгору', () => {
    let s = createSnake(L, 16, CAR_W);
    s = addLeg(s, L, true);
    const d = s.dives[0];
    expect(d.side).toBe('right');
    const bottom = pointAt(s.path, d.bottomD);
    expect(bottom.y).toBe(PLAYER_Y);
    expect(bottom.x).toBe(L.xEnd('right'));
    expect(pointAt(s.path, d.endD).y).toBeLessThan(PLAYER_Y - 200);
  });
  test('нове пірнання — лише коли хвіст попереднього піднявся', () => {
    const len = 16 * CAR_W;
    const dives = [{ side: 'left', startD: 1000, bottomD: 1600, endD: 2200 }];
    expect(divesClear([], 0, len)).toBe(true);
    expect(divesClear(dives, 2200 + len, len)).toBe(false);
    expect(divesClear(dives, 2200 + len + T.snake.diveClearPx + 1, len)).toBe(true);
  });
  test('попередження за warnPx до пірнання, до того як паровоз дійде вниз', () => {
    const dives = [{ side: 'left', startD: 1000, bottomD: 1600, endD: 2200 }];
    expect(upcomingDive(dives, 1000 - T.snake.warnPx - 1)).toBeNull();
    expect(upcomingDive(dives, 900)).toBe(dives[0]);
    expect(upcomingDive(dives, 1700)).toBeNull();
  });
});

describe('фідбек-9: змійка не відбивається від нижнього ряду, а пірнає на гравця', () => {
  const L = snakeLayout(W, PLAYER_Y, CAR_W, CAR_H);
  test('на нижньому ряду (їдучи вниз) — час пірнати; вгору — ні', () => {
    let s = createSnake(L, 16, CAR_W);
    expect(atLowestRow(s, L)).toBe(L.rows.length === 1);
    while (s.row < L.rows.length - 1) s = addLeg(s, L, false);
    expect(atLowestRow(s, L)).toBe(true);
    s = addLeg(s, L, false); // відбився вгору
    expect(atLowestRow(s, L)).toBe(false);
  });
  test('якщо пірнати на нижньому ряду, паровоз доходить до висоти гравця', () => {
    let s = createSnake(L, 16, CAR_W);
    while (!atLowestRow(s, L)) s = addLeg(s, L, false);
    s = addLeg(s, L, divesClear(s.dives, pathLength(s.path), 16 * CAR_W));
    expect(s.dives.length).toBe(1);
    expect(pointAt(s.path, s.dives[0].bottomD).y).toBe(PLAYER_Y);
  });
});

describe('фідбек-17: стіна пірнання випадкова', () => {
  const L = snakeLayout(W, PLAYER_Y, CAR_W, CAR_H);
  const LEN = 16 * CAR_W;
  afterEach(() => overrideRand(null));

  test('сторона першого пірнання на 1000 seed — ліва в 40–60%', () => {
    let left = 0;
    for (let seed = 1; seed <= 1000; seed++) {
      overrideRand(mulberry32(seed));
      let s = createSnake(L, 16, CAR_W);
      for (let i = 0; i < 3 && !s.dives.length; i++) s = nextLeg(s, L, true, LEN);
      expect(s.dives.length).toBe(1);
      if (s.dives[0].side === 'left') left++;
    }
    expect(left).toBeGreaterThanOrEqual(400);
    expect(left).toBeLessThanOrEqual(600);
  });

  test('не та стіна — паровоз доїжджає ряд, розвертається і пірнає на потрібній', () => {
    overrideRand(() => 0.1); // ліва
    let s = createSnake(L, 16, CAR_W); // ряд закінчується біля правої стіни
    s = nextLeg(s, L, true, LEN);
    expect(s.dives.length).toBe(0);
    expect(s.side).toBe('left');
    overrideRand(() => 0.9); // сторона вже обрана — рандом її не міняє
    s = nextLeg(s, L, true, LEN);
    expect(s.dives.length).toBe(1);
    expect(s.dives[0].side).toBe('left');
  });

  test('та сама стіна — пірнає одразу', () => {
    overrideRand(() => 0.9); // права
    const s = nextLeg(createSnake(L, 16, CAR_W), L, true, LEN);
    expect(s.dives.map((d) => d.side)).toEqual(['right']);
  });

  test('без бажання пірнати рандом не береться і пірнання немає', () => {
    let calls = 0;
    overrideRand(() => { calls++; return 0.5; });
    const s = nextLeg(createSnake(L, 16, CAR_W), L, false, LEN);
    expect(s.dives.length).toBe(0);
    expect(calls).toBe(0);
  });

  const toLowest = () => {
    let s = createSnake(L, 16, CAR_W);
    while (!atLowestRow(s, L)) s = addLeg(s, L, false);
    return s;
  };

  test('вимушене пірнання (нижній ряд) на 1000 seed — кожна стіна ≥ 40%', () => {
    const want = (sn) => atLowestRow(sn, L); // лише вимушене: за часом не пірнає
    let left = 0;
    for (let seed = 1; seed <= 1000; seed++) {
      overrideRand(mulberry32(seed));
      let s = toLowest();
      for (let i = 0; i < 3 && !s.dives.length; i++) s = nextLeg(s, L, want(s), LEN);
      expect(s.dives.length).toBe(1);
      if (s.dives[0].side === 'left') left++;
    }
    expect(left).toBeGreaterThanOrEqual(400);
    expect(1000 - left).toBeGreaterThanOrEqual(400);
  });

  test('вимушене на іншій стіні: розворот угору й пірнання на ряд пізніше, навіть коли час ще не настав', () => {
    let s = toLowest();
    const other = s.side === 'left' ? 'right' : 'left';
    overrideRand(() => (other === 'left' ? 0.1 : 0.9));
    s = nextLeg(s, L, true, LEN);
    expect(s.dives.length).toBe(0);
    expect(s.side).toBe(other);
    expect(atLowestRow(s, L)).toBe(L.rows.length === 1);
    s = nextLeg(s, L, false, LEN); // обрана стіна = зобов'язання пірнути, хоч want уже хибне
    expect(s.dives.map((d) => d.side)).toEqual([other]);
    expect(pointAt(s.path, s.dives[0].bottomD).y).toBe(PLAYER_Y);
  });

  test('два пірнання поспіль на одну стіну бувають, але кожне — лише після підйому хвоста попереднього', () => {
    let sameWall = 0;
    for (let seed = 1; seed <= 200; seed++) {
      overrideRand(mulberry32(seed));
      let s = createSnake(L, 16, CAR_W);
      for (let i = 0; i < 60; i++) s = nextLeg(s, L, true, LEN);
      expect(s.dives.length).toBeGreaterThan(3);
      for (let i = 1; i < s.dives.length; i++) {
        const prev = s.dives[i - 1];
        expect(s.dives[i].startD - LEN - T.snake.diveClearPx).toBeGreaterThan(prev.endD);
        if (s.dives[i].side === prev.side) sameWall++;
      }
    }
    expect(sameWall).toBeGreaterThan(0);
  });
});

describe('фідбек-17: +20% швидкості на пірнанні', () => {
  const dive = { side: 'left', startD: 1000, bottomD: 1600, endD: 2200 };
  const V = T.speed;

  test('diveSpeedMul = 1,2', () => {
    expect(T.diveSpeedMul).toBe(1.2);
  });
  test('поза пірнанням — speed', () => {
    expect(advanceHead(0, [dive], V, 1)).toBeCloseTo(V);
    expect(advanceHead(3000, [dive], V, 0.5)).toBeCloseTo(3000 + V / 2);
  });
  test('на ділянці пірнання — speed × 1,2', () => {
    expect(advanceHead(1100, [dive], V, 0.5)).toBeCloseTo(1100 + V * 1.2 * 0.5);
  });
  test('час проходу ділянки = довжина / (speed × 1,2), кроками по 1 мс', () => {
    let d = dive.startD;
    let ms = 0;
    while (d < dive.endD) {
      d = advanceHead(d, [dive], V, 0.001);
      ms++;
    }
    expect(ms / 1000).toBeCloseTo((dive.endD - dive.startD) / (V * 1.2), 2);
  });
  test('межа посеред кадру: до межі — speed, після — speed × 1,2 і назад', () => {
    const before = 100;
    const t = 1; // секунда: before px на звичайній швидкості, решта — на пірнанні
    expect(advanceHead(dive.startD - before, [dive], V, t)).toBeCloseTo(dive.startD + (t - before / V) * V * 1.2);
    const tail = 50;
    expect(advanceHead(dive.endD - tail, [dive], V, t)).toBeCloseTo(dive.endD + (t - tail / (V * 1.2)) * V);
  });
  test('headTimeTo — обернена до advanceHead (час, за який паровоз дійде до відстані)', () => {
    for (const [from, t] of [[0, 1], [900, 0.7], [1100, 2], [2100, 3], [500, 10]]) {
      const to = advanceHead(from, [dive], V, t);
      expect(headTimeTo(from, to, [dive], V)).toBeCloseTo(t, 6);
    }
    expect(headTimeTo(1500, 1500 - V, [dive], V)).toBeCloseTo(-1); // уже позаду — від'ємний час
  });
  test('множник гравця (сповільнення) — у base', () => {
    expect(advanceHead(1100, [dive], V * 0.5, 0.5)).toBeCloseTo(1100 + V * 0.5 * 1.2 * 0.5);
  });
});

describe('фідбек-17: стрілка пізніше на 20%', () => {
  test('warnPx 975 → 780', () => {
    expect(T.snake.warnPx).toBe(780);
  });
});
