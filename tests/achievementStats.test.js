// Патч 2026-12-26: «отримали N% гравців» — сервер (POST /runs + GET /achievements) і клієнт.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { beforeEach, describe, expect, test } from 'vitest';
import { handle } from '../server/src/index.js';
import { createFakeD1 } from './helpers/fakeD1.js';
import { PROGRESS_VERSION } from '../src/config/progressVersion.js';
import { cachedShares, fetchShares, shareLine } from '../src/systems/AchievementStats.js';
import { enqueueRun, flushRuns } from '../src/systems/RunStats.js';
import { emptyMeta, saveMeta } from '../src/systems/Meta.js';

const schema = readFileSync(join(import.meta.dirname, '..', 'server', 'schema.sql'), 'utf8');
const ID = (n) => n.toString(16).padStart(16, '0');
const run = (rid = '1') => ({ rid, build: 'abc', variant: 'normal', t: 60, distancePx: 1000 });
const mem = () => {
  const m = new Map();
  return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) };
};

let env;
let now;
beforeEach(() => {
  env = { DB: createFakeD1(schema) };
  now = 1_000_000;
});
const req = (path, body) => handle(new Request(`https://lb.example${path}`, body ? { method: 'POST', body: JSON.stringify(body) } : {}), env, now);
const send = (n, ach, extra = {}) => req('/runs', { id: ID(n), runs: [run()], pv: PROGRESS_VERSION, ach, ...extra });
const pct = async () => (await (await req('/achievements')).json()).pct;

describe('сервер', () => {
  test('відсоток — від гравців, що звітували; гравець без досягнень теж рахується', async () => {
    expect(await pct()).toBe(null);
    await send(1, ['boss1', 'bat50']);
    await send(2, ['boss1']);
    await send(3, []);
    expect(await pct()).toEqual({ boss1: 66.7, bat50: 33.3 });
  });
  test('повторний звіт оновлює, а не додає гравця', async () => {
    await send(1, []);
    now += 60_000;
    await req('/runs', { id: ID(1), runs: [run('2')], pv: PROGRESS_VERSION, ach: ['boss1', 'boss1'] });
    expect(await pct()).toEqual({ boss1: 100 });
  });
  test('старий клієнт, інша версія прогресу, сміття й пачка без справжніх забігів — не рахуються', async () => {
    await req('/runs', { id: ID(1), runs: [run()] });
    await send(2, ['boss1'], { pv: PROGRESS_VERSION - 1 });
    await send(3, ['boss1'], { runs: [{ rid: 'x' }] });
    expect(await pct()).toBe(null);
    await send(4, ['boss1', "'; DROP", 5, null]);
    expect(await pct()).toEqual({ boss1: 100 });
  });
  test('таблиці ще немає — забіги все одно зберігаються', async () => {
    env = { DB: createFakeD1(schema.replace(/CREATE TABLE IF NOT EXISTS achievements[\s\S]*?\);/, '')) };
    expect(await (await send(1, ['boss1'])).json()).toMatchObject({ saved: 1 });
  });
});

describe('клієнт', () => {
  const fetchFn = (url, init) => handle(new Request(url, { method: init.method, body: init.body }), env, now);
  const net = { url: 'https://lb.example', fetchFn };
  test('досягнення їдуть із забігами й повертаються відсотком; офлайн — остання відповідь', async () => {
    const st = mem();
    saveMeta(st, { ...emptyMeta(), achievements: { boss1: { claimed: true } } });
    enqueueRun(st, run());
    expect((await flushRuns(st, net)).status).toBe('sent');
    expect(await fetchShares(st, net)).toEqual({ boss1: 100 });
    expect(await fetchShares(st, { ...net, fetchFn: () => Promise.reject(new Error('офлайн')) })).toEqual({ boss1: 100 });
    expect(cachedShares(st)).toEqual({ boss1: 100 });
  });
  test('старий сервер (404) або без адреси — даних немає, рядка немає', async () => {
    expect(await fetchShares(mem(), { ...net, fetchFn: async () => new Response('{"error":"not_found"}', { status: 404 }) })).toBe(null);
    expect(await fetchShares(mem(), {})).toBe(null);
    expect(shareLine(null, 'boss1')).toBe(null);
  });
  test('рядок: цілі відсотки, «<1», 0', () => {
    expect(shareLine({ boss1: 66.7 }, 'boss1')).toBe('Отримали 67% гравців');
    expect(shareLine({ boss1: 0.4 }, 'boss1')).toBe('Отримали <1% гравців');
    expect(shareLine({}, 'boss1')).toBe('Отримали 0% гравців');
    expect(shareLine({}, 'boss1', true)).toBe('Отримали <1% гравців'); // своє щойно отримане ще не дійшло на сервер
  });
});
