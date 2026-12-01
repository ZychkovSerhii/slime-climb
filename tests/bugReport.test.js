import { describe, expect, test, vi } from 'vitest';
import { MAX_PENDING_REPORTS, enqueueReport, flushReports, pendingReports, sendReport } from '../src/systems/BugReport.js';
import { STATS_ID_KEY } from '../src/systems/RunStats.js';

const memStorage = (limit = Infinity) => {
  const m = new Map();
  return {
    getItem: (k) => m.get(k) ?? null,
    setItem: (k, v) => {
      if (String(v).length > limit) throw new Error('QuotaExceededError');
      m.set(k, String(v));
    },
    removeItem: (k) => m.delete(k),
    m,
  };
};
const reply = (status, body = {}) => vi.fn(async () => ({ status, json: async () => body }));
const opts = (fetchFn) => ({ url: 'https://lb.example', fetchFn, timeoutMs: 50 });
const rep = (at, shot = null) => ({ at, build: 'dev', text: `звіт ${at}`, shot });

describe('sendReport', () => {
  test('200 → sent; ID — той самий, що в статистиці забігів', async () => {
    const s = memStorage();
    const f = reply(200, { ok: true });
    expect(await sendReport(s, rep(1), opts(f))).toBe('sent');
    const [url, init] = f.mock.calls[0];
    expect(url).toBe('https://lb.example/reports');
    const body = JSON.parse(init.body);
    expect(body.id).toBe(s.getItem(STATS_ID_KEY));
    expect(body.text).toBe('звіт 1');
    expect(pendingReports(s)).toEqual([]);
  });
  test('немає мережі чи 429 → черга; 422 → відкинуто без черги', async () => {
    const s = memStorage();
    const offline = vi.fn(async () => {
      throw new Error('offline');
    });
    expect(await sendReport(s, rep(1), opts(offline))).toBe('queued');
    expect(await sendReport(s, rep(2), opts(reply(429)))).toBe('queued');
    expect(await sendReport(s, rep(3), opts(reply(422)))).toBe('rejected');
    expect(pendingReports(s).map((r) => r.at)).toEqual([1, 2]);
  });
  test('без адреси сервера — disabled, нічого не шле', async () => {
    const f = reply(200);
    expect(await sendReport(memStorage(), rep(1), { url: '', fetchFn: f })).toBe('disabled');
    expect(f).not.toHaveBeenCalled();
  });
});

describe('черга', () => {
  test('стеля — найстаріші випадають', () => {
    const s = memStorage();
    for (let i = 0; i < MAX_PENDING_REPORTS + 2; i++) enqueueReport(s, rep(i));
    expect(pendingReports(s).map((r) => r.at)).toEqual([2, 3, 4]);
  });
  test('сховище переповнене — зберігає без скриншотів', () => {
    const s = memStorage(2000);
    expect(enqueueReport(s, rep(1, 'x'.repeat(5000)))).toBe(true);
    expect(pendingReports(s)).toEqual([{ ...rep(1), shot: null }]);
  });
  test('flush шле по одному; на 429 зупиняється, решта лишається', async () => {
    const s = memStorage();
    for (const at of [1, 2, 3]) enqueueReport(s, rep(at));
    let n = 0;
    const f = vi.fn(async () => ({ status: ++n === 2 ? 429 : 200, json: async () => ({}) }));
    expect(await flushReports(s, opts(f))).toEqual({ status: 'later', sent: 1 });
    expect(pendingReports(s).map((r) => r.at)).toEqual([2, 3]);
    expect(await flushReports(s, opts(reply(200)))).toEqual({ status: 'sent', sent: 2 });
    expect(pendingReports(s)).toEqual([]);
  });
  test('flush: відкинутий сервером звіт прибирається, а не крутиться вічно', async () => {
    const s = memStorage();
    enqueueReport(s, rep(1));
    expect(await flushReports(s, opts(reply(422)))).toEqual({ status: 'empty', sent: 0 });
    expect(pendingReports(s)).toEqual([]);
  });
});
