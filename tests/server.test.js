import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { beforeEach, describe, expect, test } from 'vitest';
import { handle } from '../server/src/index.js';
import { maxHeightPoints } from '../src/systems/LeaderboardRules.js';
import { createFakeD1 } from './helpers/fakeD1.js';
import { PROGRESS_VERSION } from '../src/config/progressVersion.js';

const schema = readFileSync(join(import.meta.dirname, '..', 'server', 'schema.sql'), 'utf8');
const BASE = 'https://lb.example';
const ID = (n) => n.toString(16).padStart(16, '0');

let env;
let now;
beforeEach(() => {
  env = { DB: createFakeD1(schema) };
  now = 1_000_000;
});

const call = async (method, path, body, headers = {}) => {
  const init = { method, headers: { 'Content-Type': 'application/json', ...headers } };
  if (body !== undefined) init.body = typeof body === 'string' ? body : JSON.stringify(body);
  const res = await handle(new Request(BASE + path, init), env, now);
  const text = await res.text();
  return { status: res.status, body: text ? JSON.parse(text) : null, headers: res.headers };
};
const score = (id, height, nick = 'Гравець', timeSec = 300, pv = PROGRESS_VERSION) =>
  call('POST', '/score', { id: ID(id), nick, height, timeSec, pv });
const top = (id) => call('GET', `/top?id=${ID(id)}`);

describe('POST /score', () => {
  test('рейтинг між гравцями', async () => {
    expect(await score(1, 100)).toMatchObject({ status: 200, body: { rank: 1, best: 100 } });
    now += 1;
    expect((await score(2, 150)).body).toEqual({ rank: 1, best: 150 });
    expect((await top(1)).body.me).toEqual({ rank: 2, height: 100 });
  });

  test('гірший результат не знижує найкращий', async () => {
    await score(1, 100);
    now += 21_000;
    expect((await score(1, 80)).body).toEqual({ rank: 1, best: 100 });
    expect((await top(1)).body.top).toEqual([{ nick: 'Гравець', height: 100 }]);
    now += 21_000;
    expect((await score(1, 130)).body.best).toBe(130);
  });

  test('ліміт частоти — 20 с', async () => {
    await score(1, 100);
    now += 5_000;
    expect((await score(1, 120)).status).toBe(429);
    now += 15_000;
    expect((await score(1, 120)).status).toBe(200);
  });

  test('лише поточна версія прогресу: старий APK не пише, старі рядки не видно', async () => {
    expect((await call('POST', '/score', { id: ID(1), nick: 'Старий', height: 100, timeSec: 300 })).body).toEqual({ error: 'old_version' });
    expect((await score(2, 100, 'Минулий', 300, PROGRESS_VERSION - 1)).status).toBe(422);
    // рядок минулої версії в базі (до підняття версії) — не в топі й не впливає на місце
    await env.DB.prepare("INSERT INTO leaders (pv, id, nick, height, time_sec, updated_at, last_submit_at) VALUES (?, ?, 'Минулий', 9000, 1, 1, 1)")
      .bind(PROGRESS_VERSION - 1, ID(3)).run();
    expect((await score(4, 50)).body).toEqual({ rank: 1, best: 50 });
    const t = await top(3);
    expect(t.body.top).toEqual([{ nick: 'Гравець', height: 50 }]);
    expect(t.body.me).toBeNull();
  });

  test('погані дані', async () => {
    expect((await score(1, 100, 'хуй')).status).toBe(422);
    expect((await score(1, maxHeightPoints(300) + 10)).status).toBe(422);
    expect((await call('POST', '/score', { id: 'abc', nick: 'Гравець', height: 1, timeSec: 10 })).status).toBe(400);
    expect((await call('POST', '/score', 'not json')).status).toBe(400);
    expect((await call('POST', '/score', [1, 2])).status).toBe(400);
  });
});

describe('POST /nick', () => {
  test('змінює нік; новий гравець без висоти не в топі', async () => {
    await score(1, 100, 'Старий');
    now += 21_000;
    expect(await call('POST', '/nick', { id: ID(1), nick: 'Новий' })).toMatchObject({ status: 200, body: { ok: true } });
    expect((await top(1)).body.top[0].nick).toBe('Новий');
    expect((await call('POST', '/nick', { id: ID(2), nick: 'Хтось' })).status).toBe(200);
    const t = await top(2);
    expect(t.body.top).toHaveLength(1);
    expect(t.body.me).toBeNull();
  });
  test('мат і ліміт', async () => {
    expect((await call('POST', '/nick', { id: ID(1), nick: 'сука' })).status).toBe(422);
    expect((await call('POST', '/nick', { id: ID(1), nick: 'Норм' })).status).toBe(200);
    expect((await call('POST', '/nick', { id: ID(1), nick: 'Норм2' })).status).toBe(429);
  });
  test('щойно збережений нік не блокує результат і навпаки', async () => {
    expect((await call('POST', '/nick', { id: ID(1), nick: 'Сашко' })).status).toBe(200);
    now += 1_000;
    expect((await score(1, 100, 'Сашко')).status).toBe(200);
    now += 1_000;
    expect((await call('POST', '/nick', { id: ID(1), nick: 'Сашко2' })).status).toBe(429);
    now += 19_000;
    expect((await call('POST', '/nick', { id: ID(1), nick: 'Сашко2' })).status).toBe(200);
    expect((await top(1)).body.top[0].nick).toBe('Сашко2');
  });
});

describe('GET /top', () => {
  test('50 рядків, спадання, рівні — раніший вище', async () => {
    for (let i = 1; i <= 60; i++) {
      now += 1;
      await score(i, 10 * i);
    }
    now += 1;
    await score(100, 600, 'Пізній'); // така сама висота, як у гравця 60, але пізніше
    const t = await top(1);
    expect(t.body.top).toHaveLength(50);
    expect(t.body.top[0]).toEqual({ nick: 'Гравець', height: 600 });
    expect(t.body.top[1]).toEqual({ nick: 'Пізній', height: 600 });
    expect(t.body.top[2].height).toBe(590);
    expect(t.body.me).toEqual({ rank: 61, height: 10 });
    expect((await top(100)).body.me).toEqual({ rank: 2, height: 600 });
  });
  test('без id — me null', async () => {
    expect((await call('GET', '/top')).body).toEqual({ top: [], me: null });
  });
});

describe('CORS і маршрути', () => {
  test('Capacitor і localhost дозволені, чужі — ні', async () => {
    const ok = await call('OPTIONS', '/score', undefined, { Origin: 'https://localhost' });
    expect(ok.status).toBe(204);
    expect(ok.headers.get('Access-Control-Allow-Origin')).toBe('https://localhost');
    const dev = await call('GET', '/top', undefined, { Origin: 'http://localhost:5173' });
    expect(dev.headers.get('Access-Control-Allow-Origin')).toBe('http://localhost:5173');
    const evil = await call('OPTIONS', '/score', undefined, { Origin: 'https://evil.example' });
    expect(evil.headers.get('Access-Control-Allow-Origin')).toBeNull();
  });
  test('404', async () => {
    expect((await call('GET', '/nope')).status).toBe(404);
  });
});

describe('POST /runs', () => {
  const run = (rid, over = {}) => ({ rid: String(rid), build: 'abc1234', variant: 'Норма', skill: 'human', picks: 'human', outcome: 'dead', t: 100, distancePx: 1000, biome: 'cave', loop: 0, killer: 'bat', maxLevel: 3, fps: 50, cards: [], bosses: {}, hits: {}, ...over });
  const runs = (id, list) => call('POST', '/runs', { id: ID(id), runs: list });
  const count = async () => (await env.DB.prepare('SELECT COUNT(*) AS n FROM runs').first()).n;

  test('пристрій, лічильники й quit зберігаються; чуже поле в dev — ні; відповідь v 2', async () => {
    const dev = { platform: 'android', maker: 'samsung', model: 'SM-A525F', osVer: '14', screen: '412x915', dpr: 2.63, memGb: 4, cores: 8, virtual: false, name: 'Телефон Сергія' };
    const r = await runs(1, [run(1, { dev, jumps: 120, charged: 4, pauses: 2, pauseFrom: { button: 1, app: 1, a: 1, b: 1, c: 1, d: 1 }, pauseSec: 75, offered: { hat: 3, damage: 2 }, dmg: { hat: 1500, shuriken: 2.5 }, dmgBoss: { hat: 400 }, runNo: 9 }), run(2, { outcome: 'quit', killer: 'bat' }), run(3, { outcome: 'win' })]);
    expect(r.body).toEqual({ saved: 3, dropped: 0, v: 2 });
    const data = async (rid) => JSON.parse((await env.DB.prepare('SELECT data FROM runs WHERE rid = ?').bind(rid).first()).data);
    const d1 = await data('1');
    expect(d1).toMatchObject({ jumps: 120, charged: 4, pauses: 2, runNo: 9, dev: { model: 'SM-A525F', memGb: 4, virtual: false } });
    expect(d1.dev.name).toBeUndefined();
    expect(d1.pauseSec).toBe(75);
    expect(Object.keys(d1.pauseFrom)).toHaveLength(5); // v4: причини паузи — не більше 5 ключів
    expect(d1.pauseFrom).toMatchObject({ button: 1, app: 1 });
    expect(d1).toMatchObject({ offered: { hat: 3, damage: 2 }, dmg: { hat: 1500 }, dmgBoss: { hat: 400 } });
    expect(d1.dmg.shuriken).toBeUndefined(); // дробове відкидається — клієнт шле цілі
    expect(await data('2')).toMatchObject({ outcome: 'quit', killer: null });
    expect((await data('3')).outcome).toBe('dead');
    const col = await env.DB.prepare("SELECT killer FROM runs WHERE rid = '2'").first();
    expect(col.killer).toBeNull();
  });
  test('2 валідних → saved 2, рядки з колонками', async () => {
    const r = await runs(1, [run(1), run(2)]);
    expect(r).toMatchObject({ status: 200, body: { saved: 2, dropped: 0 } });
    expect(await count()).toBe(2);
    const row = await env.DB.prepare("SELECT * FROM runs WHERE rid = '1'").first();
    expect(row).toMatchObject({ device: ID(1), build: 'abc1234', variant: 'Норма', t: 100, distance_px: 1000, biome: 'cave', killer: 'bat', max_level: 3, fps: 50, created_at: now });
    expect(JSON.parse(row.data).rid).toBe('1');
  });
  test('повтор тієї самої пачки через 21 с не дублює (ризик 1)', async () => {
    await runs(1, [run(1), run(2)]);
    now += 21_000;
    const r = await runs(1, [run(1), run(2)]);
    expect(r).toMatchObject({ status: 200, body: { saved: 0, dropped: 0 } });
    expect(await count()).toBe(2);
  });
  test('валідний + неправдоподібний → saved 1, dropped 1 (ризик 4)', async () => {
    const r = await runs(1, [run(1), run(2, { distancePx: 10_000_000, t: 5 })]);
    expect(r).toMatchObject({ status: 200, body: { saved: 1, dropped: 1 } });
    expect(await count()).toBe(1);
  });
  test.each([
    ['t поза 0…7200', { t: 8000 }], ['t не число', { t: 'x' }], ['build з великих', { build: 'ABC' }],
    ['build задовгий', { build: 'a'.repeat(13) }], ['variant задовгий', { variant: 'x'.repeat(17) }],
    ['distancePx не ціле', { distancePx: 10.5 }], ['без rid', { rid: undefined }],
  ])('відкидає: %s', async (_name, over) => {
    const r = await runs(1, [run(1, over)]);
    expect(r).toMatchObject({ status: 200, body: { saved: 0, dropped: 1 } });
  });
  test('друга пачка через 5 с → 429', async () => {
    await runs(1, [run(1)]);
    now += 5_000;
    expect((await runs(1, [run(2)])).status).toBe(429);
    expect((await runs(2, [run(2)])).status).toBe(200);
  });
  test('21 рядок / не масив / порожньо / поганий id → 400', async () => {
    expect((await runs(1, Array.from({ length: 21 }, (_, i) => run(i)))).status).toBe(400);
    expect((await runs(1, 'x')).status).toBe(400);
    expect((await runs(1, [])).status).toBe(400);
    expect((await call('POST', '/runs', { id: 'nope', runs: [run(1)] })).status).toBe(400);
    expect(await count()).toBe(0);
  });
  test('data — лише відомі поля, skill/picks/outcome примусово human/dead, списки обрізано', async () => {
    const big = run(1, { junk: 'x'.repeat(3000), skill: 'pro', picks: 'meta', outcome: 'timeout', cards: Array(100).fill('damage'),
      hits: Object.fromEntries(Array.from({ length: 50 }, (_, i) => [`k${i}`, 1])) });
    expect((await runs(1, [big])).body).toEqual({ saved: 1, dropped: 0, v: 2 });
    const row = await env.DB.prepare('SELECT data FROM runs').first();
    const d = JSON.parse(row.data);
    expect(d.junk).toBeUndefined();
    expect(d).toMatchObject({ skill: 'human', picks: 'human', outcome: 'dead', rid: '1', build: 'abc1234' });
    expect(d.cards.length).toBeLessThanOrEqual(60);
    expect(Object.keys(d.hits).length).toBeLessThanOrEqual(30);
    expect(row.data.length).toBeLessThanOrEqual(8000);
  });
  test('довгий забіг на межі списків (60 карток, 30 джерел, 12 босів, повний dev) зберігається, а не відкидається', async () => {
    const dev = Object.fromEntries(['platform', 'maker', 'model', 'os', 'osVer', 'webView', 'screen', 'lang'].map((k) => [k, 'x'.repeat(40)]));
    const long = run(1, {
      dev: { ...dev, dpr: 2.625, memGb: 0.25, cores: 12, virtual: true }, jumps: 99999, charged: 9999, pauses: 99, runNo: 9999,
      cards: Array.from({ length: 60 }, (_, i) => `upgrade:weapon-card-${i}`),
      hits: Object.fromEntries(Array.from({ length: 30 }, (_, i) => [`enemy-source-${i}`, 999])),
      bosses: Object.fromEntries(Array.from({ length: 12 }, (_, i) => [`boss-${i}`, { reachedT: 1234.5, killedT: 1300.5 }])),
    });
    expect((await runs(1, [long])).body).toEqual({ saved: 1, dropped: 0, v: 2 });
    const row = await env.DB.prepare('SELECT data FROM runs').first();
    expect(row.data.length).toBeGreaterThan(2000);
    expect(JSON.parse(row.data).dev.model).toHaveLength(32);
  });
  test('v3/v4: довгий забіг на 3 кола — біоми, картки, боси кіл, запропоноване й шкода — влазить у MAX_DATA', async () => {
    const BIOMES = ['cave', 'winter', 'bamboo', 'lava', 'grass', 'hell'];
    const BOSSES = ['spider', 'bear', 'shkodko', 'kolya', 'lavaBear', 'kazan', 'zombie', 'plaksiy'];
    const at = (id, l) => (l ? `${id}@${l + 1}` : id);
    const biomes = {};
    const bosses = {};
    for (let l = 0; l < 3; l++) {
      for (const b of BIOMES) biomes[at(b, l)] = { t: 123.4, hits: Object.fromEntries(['spike', 'arrow', 'bomb', 'plantBullet', 'lavaDrop', 'hellBall'].map((k) => [k, 12])) };
      for (const b of BOSSES) bosses[at(b, l)] = { reachedT: 1234.5, killedT: 1300.5 };
    }
    const long = run(1, {
      v: 3, biomes, bosses, cards: Object.fromEntries(Array.from({ length: 60 }, (_, i) => [`upgrade:weapon-card-${i}`, 3])),
      hits: Object.fromEntries(Array.from({ length: 25 }, (_, i) => [`enemy-source-${i}`, 999])),
      stepsFrom: { kill: 4000, boss: 1500, gift: 40, loot: 30 }, xpFrom: { kill: 90000, boss: 20000, gift: 300, rain: 500, loot: 100, santa: 70 },
      forms: { swarm: 12, train: 10, clones: 9, raise: 3 }, invis: 40, oneHp: { n: 9, healed: 7, died: 1, form: 3, invis: 2, junk: 5 },
      // v4: усі картки запропоновано, шкода з ~20 джерел (числа на 3 кола — мільйони)
      offered: Object.fromEntries(Array.from({ length: 60 }, (_, i) => [`upgrade:weapon-card-${i}`, 12])),
      dmg: Object.fromEntries(Array.from({ length: 20 }, (_, i) => [`source-${i}`, 12345678])),
      dmgBoss: Object.fromEntries(Array.from({ length: 20 }, (_, i) => [`source-${i}`, 1234567])),
      pauseFrom: { button: 3, app: 2, back: 1 }, pauseSec: 900,
    });
    expect((await runs(1, [long])).body).toEqual({ saved: 1, dropped: 0, v: 2 });
    const row = await env.DB.prepare('SELECT data FROM runs').first();
    const d = JSON.parse(row.data);
    expect(Object.keys(d.biomes)).toHaveLength(18);
    expect(d.bosses['kazan@3']).toEqual({ reachedT: 1234.5, killedT: 1300.5 });
    expect(d.cards['upgrade:weapon-card-59']).toBe(3);
    expect(d.oneHp).toEqual({ n: 9, healed: 7, died: 1, form: 3, invis: 2 });
    expect(d).toMatchObject({ v: 3, invis: 40, stepsFrom: { kill: 4000 } });
    expect(row.data.length).toBeGreaterThan(8000); // v4: старої стелі 8000 уже не вистачало б
    expect(row.data.length).toBeLessThan(16000);
  });
  test('v3: сміття в нових полях вичищається', async () => {
    const bad = run(1, {
      cards: { damage: -1, speed: 2.5, ok: 2 }, biomes: { cave: 'x', winter: { t: 'NaN', hits: { a: 'b', c: 1 } } },
      stepsFrom: [1, 2], forms: { swarm: 'lots' }, invis: -3, oneHp: 'yes',
    });
    expect((await runs(1, [bad])).body.saved).toBe(1);
    const d = JSON.parse((await env.DB.prepare('SELECT data FROM runs').first()).data);
    expect(d.cards).toEqual({ ok: 2 });
    expect(d.biomes).toEqual({ winter: { t: null, hits: { c: 1 } } });
    expect(d).toMatchObject({ stepsFrom: {}, forms: {}, invis: null, oneHp: null });
  });
  test('спільна стеля: різні вигадані id не заллють базу (429 після ліміту на годину)', async () => {
    let saved = 0;
    let limited = 0;
    for (let d = 1; d <= 30; d++) {
      const r = await runs(d, Array.from({ length: 20 }, (_, i) => run(i + 1)));
      if (r.status === 429) limited += 1;
      else saved += r.body.saved;
    }
    expect(saved).toBeLessThanOrEqual(300);
    expect(limited).toBeGreaterThan(0);
    now += 3_600_001;
    expect((await runs(99, [run(1)])).status).toBe(200);
  });
});

describe('POST /reports (фідбек-14 етап 0б)', () => {
  const SHOT = `data:image/jpeg;base64,${'A'.repeat(200)}`;
  const report = (id = 1, over = {}) => ({
    id: ID(id), build: 'abc1234', text: 'Бос зник', shot: SHOT, dev: { model: 'X', name: 'Телефон Сергія' },
    state: { t: 61.2, biome: 'lava', loop: 0, lives: 2, boss: { type: 'kazan', hp: 300 } },
    log: [{ t: 60, k: 'hit', src: 'bat' }],
    ...over,
  });
  const rows = () => env.DB.prepare('SELECT * FROM reports ORDER BY id').all().then((r) => r.results);

  test('зберігає звіт зі скриншотом; зайве не проходить', async () => {
    const r = await call('POST', '/reports', report());
    expect(r.status).toBe(200);
    expect(r.body).toEqual({ ok: true, shot: true });
    const [row] = await rows();
    expect(row).toMatchObject({ device: ID(1), build: 'abc1234', t: 61.2, biome: 'lava', loop: 0, text: 'Бос зник', shot: SHOT, created_at: now });
    const data = JSON.parse(row.data);
    expect(data.state.boss).toEqual({ type: 'kazan', hp: 300 });
    expect(data.log).toEqual([{ t: 60, k: 'hit', src: 'bat' }]);
    expect(data.dev).not.toHaveProperty('name');
  });
  test('поганий скриншот — звіт без нього', async () => {
    const r = await call('POST', '/reports', report(1, { shot: 'data:image/svg+xml;base64,PHN2Zz4=' }));
    expect(r.body).toEqual({ ok: true, shot: false });
    const [row] = await rows();
    expect(row.shot).toBeNull();
    expect(JSON.parse(row.data).shotDropped).toBe(true);
  });
  test('поганий ID, JSON чи збірка → 400/422', async () => {
    expect((await call('POST', '/reports', report(1, { id: 'nope' }))).status).toBe(400);
    expect((await call('POST', '/reports', '{oops')).status).toBe(400);
    expect((await call('POST', '/reports', report(1, { build: 'X Y' }))).status).toBe(422);
    expect(await rows()).toEqual([]);
  });
  test('завеликий запит → 413, нічого не пише', async () => {
    const r = await call('POST', '/reports', report(1, { text: 'я'.repeat(250_000) }));
    expect(r.status).toBe(413);
    expect(await rows()).toEqual([]);
  });
  test('ліміт 5 на пристрій за годину; через годину — знову можна', async () => {
    for (let i = 0; i < 5; i++) expect((await call('POST', '/reports', report(1))).status).toBe(200);
    expect((await call('POST', '/reports', report(1))).status).toBe(429);
    expect((await call('POST', '/reports', report(2))).status).toBe(200);
    now += 3_600_001;
    expect((await call('POST', '/reports', report(1))).status).toBe(200);
  });
  test('спільна стеля 60 за годину на всі пристрої', async () => {
    for (let i = 0; i < 60; i++) expect((await call('POST', '/reports', report(100 + i))).status).toBe(200);
    expect((await call('POST', '/reports', report(999))).status).toBe(429);
  });
});
