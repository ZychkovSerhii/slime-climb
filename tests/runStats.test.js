import { describe, expect, test, vi } from 'vitest';
import { enqueueRun, flushRuns, MAX_PENDING, nextRunNo, pendingRuns, serverTakesQuits, setStatsEnabled, statsEnabled } from '../src/systems/RunStats.js';
import { playerId } from '../src/systems/Leaderboard.js';

const memStorage = () => {
  const m = new Map();
  return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k), m };
};
const brokenStorage = () => ({
  getItem: () => { throw new Error('no'); },
  setItem: () => { throw new Error('no'); },
  removeItem: () => { throw new Error('no'); },
});
const reply = (status, body = {}) => vi.fn(async () => ({ ok: status >= 200 && status < 300, status, json: async () => body }));
const URL = 'https://lb.example';
const opts = (fetchFn) => ({ url: URL, fetchFn, timeoutMs: 50 });
const row = (i) => ({ rid: String(i), t: 10 + i, distancePx: 1000, variant: 'Норма', build: 'dev' });

describe('перемикач', () => {
  test('за замовчуванням увімкнено; вимкнення зберігається', () => {
    const s = memStorage();
    expect(statsEnabled(s)).toBe(true);
    setStatsEnabled(s, false);
    expect(statsEnabled(s)).toBe(false);
    setStatsEnabled(s, true);
    expect(statsEnabled(s)).toBe(true);
  });
  test('вимкнено при повній черзі → нічого не шле, черга порожня (ризик 3)', async () => {
    const s = memStorage();
    for (let i = 0; i < 5; i++) enqueueRun(s, row(i));
    setStatsEnabled(s, false);
    const f = reply(200);
    expect(await flushRuns(s, opts(f))).toEqual({ status: 'disabled' });
    expect(f).not.toHaveBeenCalled();
    expect(pendingRuns(s)).toEqual([]);
    enqueueRun(s, row(9));
    expect(pendingRuns(s)).toEqual([]);
  });
});

describe('черга', () => {
  test(`21 запис → ${MAX_PENDING}, найстаріший випав (ризик 2)`, () => {
    const s = memStorage();
    for (let i = 0; i < 21; i++) enqueueRun(s, row(i));
    const q = pendingRuns(s);
    expect(q).toHaveLength(20);
    expect(q[0].rid).toBe('1');
    expect(q[19].rid).toBe('20');
  });
  test('сміття в сховищі → []', () => {
    const s = memStorage();
    s.setItem('slime-climb.stats.pending', '{oops');
    expect(pendingRuns(s)).toEqual([]);
    s.setItem('slime-climb.stats.pending', '{"a":1}');
    expect(pendingRuns(s)).toEqual([]);
  });
});

describe('flushRuns', () => {
  test('порожня черга → empty; без url → disabled', async () => {
    const s = memStorage();
    expect(await flushRuns(s, opts(reply(200)))).toEqual({ status: 'empty' });
    enqueueRun(s, row(1));
    expect(await flushRuns(s, { fetchFn: reply(200) })).toEqual({ status: 'disabled' });
  });
  test('200 → sent, черга порожня; тіло {id, runs} на /runs', async () => {
    const s = memStorage();
    enqueueRun(s, row(1));
    enqueueRun(s, row(2));
    const f = reply(200, { saved: 2, dropped: 0 });
    expect(await flushRuns(s, opts(f))).toEqual({ status: 'sent' });
    expect(pendingRuns(s)).toEqual([]);
    const [u, init] = f.mock.calls[0];
    expect(u).toBe(`${URL}/runs`);
    const body = JSON.parse(init.body);
    expect(body.id).toMatch(/^[0-9a-f]{16}$/);
    expect(body.runs.map((r) => r.rid)).toEqual(['1', '2']);
  });
  test('запис, доданий під час відправки, не губиться', async () => {
    const s = memStorage();
    enqueueRun(s, row(1));
    const f = vi.fn(async () => {
      enqueueRun(s, row(2));
      return { ok: true, status: 200, json: async () => ({ saved: 1, dropped: 0 }) };
    });
    await flushRuns(s, opts(f));
    expect(pendingRuns(s).map((r) => r.rid)).toEqual(['2']);
  });
  test('422 → rejected, черга порожня (ризик 4); 400 так само', async () => {
    for (const code of [422, 400]) {
      const s = memStorage();
      enqueueRun(s, row(1));
      expect(await flushRuns(s, opts(reply(code)))).toEqual({ status: 'rejected' });
      expect(pendingRuns(s)).toEqual([]);
    }
  });
  test('429 → later, черга та сама', async () => {
    const s = memStorage();
    enqueueRun(s, row(1));
    expect(await flushRuns(s, opts(reply(429)))).toEqual({ status: 'later' });
    expect(pendingRuns(s)).toHaveLength(1);
  });
  test('fetch кидає → offline, черга лишається', async () => {
    const s = memStorage();
    enqueueRun(s, row(1));
    const f = vi.fn(async () => { throw new Error('net'); });
    expect(await flushRuns(s, opts(f))).toEqual({ status: 'offline' });
    expect(pendingRuns(s)).toHaveLength(1);
  });
  test('зламане сховище — нічого не кидає', async () => {
    const s = brokenStorage();
    expect(statsEnabled(s)).toBe(true);
    expect(() => setStatsEnabled(s, false)).not.toThrow();
    expect(() => enqueueRun(s, row(1))).not.toThrow();
    expect(pendingRuns(s)).toEqual([]);
    expect(await flushRuns(s, opts(reply(200)))).toEqual({ status: 'empty' });
  });
});

test('ID статистики ≠ ID таблиці лідерів на тому самому сховищі', async () => {
  const s = memStorage();
  const lb = playerId(s);
  enqueueRun(s, row(1));
  const f = reply(200);
  await flushRuns(s, opts(f));
  const statsId = JSON.parse(f.mock.calls[0][1].body).id;
  expect(statsId).toMatch(/^[0-9a-f]{16}$/);
  expect(statsId).not.toBe(lb);
  expect(playerId(s)).toBe(lb);
  expect(s.getItem('slime-climb.stats.id')).toBe(statsId);
});

describe('номер забігу', () => {
  test('1, 2, 3… і переживає перезапуск', () => {
    const s = memStorage();
    expect([nextRunNo(s), nextRunNo(s), nextRunNo(s)]).toEqual([1, 2, 3]);
  });
  test('сміття в сховищі → з 1; зламане сховище → null, не кидає', () => {
    const s = memStorage();
    s.setItem('slime-climb.stats.runNo', 'abc');
    expect(nextRunNo(s)).toBe(1);
    expect(nextRunNo(brokenStorage())).toBeNull();
  });
});

describe('кинуті забіги (outcome quit)', () => {
  const quit = (i) => ({ ...row(i), outcome: 'quit' });
  test('старий сервер (без v) → quit у чергу не йде, смерть іде', async () => {
    const s = memStorage();
    enqueueRun(s, quit(1));
    expect(pendingRuns(s)).toEqual([]);
    enqueueRun(s, row(2));
    await flushRuns(s, opts(reply(200, { saved: 1, dropped: 0 })));
    expect(serverTakesQuits(s)).toBe(false);
    enqueueRun(s, quit(3));
    expect(pendingRuns(s)).toEqual([]);
  });
  test('сервер відповів v 2 → quit іде в чергу', async () => {
    const s = memStorage();
    enqueueRun(s, row(1));
    await flushRuns(s, opts(reply(200, { saved: 1, dropped: 0, v: 2 })));
    expect(serverTakesQuits(s)).toBe(true);
    enqueueRun(s, quit(2));
    expect(pendingRuns(s).map((r) => r.outcome)).toEqual(['quit']);
  });
});
