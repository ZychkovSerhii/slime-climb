import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, test } from 'vitest';
import { parseJsonl, runsReport } from '../scripts/runs-report.mjs';
import { runDetail } from '../scripts/runs-v3.mjs';

const text = readFileSync(join(import.meta.dirname, 'fixtures', 'runs.jsonl'), 'utf8');

test('люди — рядком human у таблиці бота', () => {
  const md = runsReport(parseJsonl(text));
  expect(md).toMatch(/\| Норма \| human \| human \| 3 \|/);
});
test('--build фільтрує збірку', () => {
  const md = runsReport(parseJsonl(text), { build: 'abc1234' });
  expect(md).toMatch(/\| Норма \| human \| human \| 2 \|/);
  expect(md).toMatch(/abc1234/);
});
test('--bot додає бота тією самою таблицею; сміттєві рядки пропускає', () => {
  const bot = '{"variant":"Норма","skill":"mid","picks":"meta","outcome":"dead","t":50,"distancePx":5000,"fps":40,"killer":"spike","bosses":{}}\n{oops\n';
  const md = runsReport(parseJsonl(text), { bot: parseJsonl(bot) });
  expect(md).toMatch(/\| Норма \| mid \| meta \| 1 \|/);
  expect(md).toMatch(/\| Норма \| human \| human \| 3 \|/);
});
test('D1 повертає data як рядок — розгортаємо {data: "..."}', () => {
  const wrapped = text.trim().split('\n').map((l) => JSON.stringify({ data: l })).join('\n');
  expect(runsReport(parseJsonl(wrapped))).toMatch(/\| human \| human \| 3 \|/);
});
test('v2: кинуті окремо (не в таблиці смертей), пристрої й стрибки', () => {
  const dev = { maker: 'samsung', model: 'SM-A525F', osVer: '14', memGb: 4, screen: '412x915' };
  const base = { build: 'b2', variant: 'Норма', skill: 'human', picks: 'human', distancePx: 1000, bosses: {}, killer: 'bat' };
  const rows = [
    { ...base, rid: '1', outcome: 'dead', t: 60, fps: 58, jumps: 60, charged: 3, pauses: 1, runNo: 1, dev },
    { ...base, rid: '2', outcome: 'dead', t: 120, fps: 50, jumps: 100, charged: 1, pauses: 0, runNo: 2, dev },
    { ...base, rid: '3', outcome: 'quit', t: 30, biome: 'cave', killer: null, jumps: 20, charged: 0, pauses: 2, runNo: 3, dev },
  ];
  const md = runsReport(rows);
  expect(md).toMatch(/Люди: 2 смертей і 1 кинутих/);
  expect(md).toMatch(/\| Норма \| human \| human \| 2 \|/);
  expect(md).toMatch(/## Кинуті через меню\n\n1 забігів, медіана 30 с; біоми: cave 1/);
  expect(md).toMatch(/\| samsung SM-A525F \| 14 \| 4 \| 412x915 \| 3 \| 54 \|/);
  expect(md).toMatch(/заряджених: 4 з 180 \(2.2%\)/);
  expect(md).toMatch(/від 1 до 3/);
  expect(md).not.toMatch(/Паузи \(v4/); // до v4 причин немає
});
test('v4: причини пауз і час на паузі', () => {
  const base = { build: 'b4', variant: 'Норма', skill: 'human', picks: 'human', distancePx: 1000, bosses: {}, killer: 'bat', outcome: 'dead', v: 4 };
  const md = runsReport([
    { ...base, rid: '1', t: 60, jumps: 60, pauses: 2, pauseFrom: { app: 1, button: 1 }, pauseSec: 40 },
    { ...base, rid: '2', t: 90, jumps: 80, pauses: 1, pauseFrom: { app: 1 }, pauseSec: 10 },
    { ...base, rid: '3', t: 30, jumps: 20, pauses: 0, pauseFrom: {}, pauseSec: 0 },
  ]);
  expect(md).toMatch(/Паузи \(v4, забігів: 3\): згорнули 2, кнопка 1; на паузі за забіг \(медіана\): 10 с, найдовше 40 с\./);
});

describe('v3 (фідбек-14 етап 1): коло × біом, боси кіл, Кроки, --rid', () => {
  const base = { build: 'b3', variant: 'Норма', skill: 'human', picks: 'human', distancePx: 1000, outcome: 'dead', v: 3 };
  const rows = [
    {
      ...base, rid: '1', t: 600, steps: 120, killer: 'arrow',
      biomes: { cave: { t: 100, hits: { spike: 2 } }, 'grass@2': { t: 60, hits: { arrow: 3, spike: 1 } } },
      bosses: { spider: { reachedT: 90, killedT: 100 }, 'spider@2': { reachedT: 400, killedT: 430 } },
      stepsFrom: { kill: 100, boss: 20 }, xpFrom: { kill: 900 }, oneHp: { n: 2, healed: 1, died: 1, form: 1, invis: 0 },
      forms: { swarm: 3 }, invis: 2, cards: { damage: 3 },
    },
    { ...base, rid: '2', v: undefined, t: 60, steps: 5, killer: 'bat', bosses: {}, cards: ['damage', 'damage'] }, // v2 — без нових розділів
  ];
  test('звіт: таблиці коло × біом, боси кожного кола, Кроки за хвилину', () => {
    const md = runsReport(rows);
    expect(md).toMatch(/\| 1 \| cave \| 1 \| 100 \/ 100 \| 2 \| 1\.2 \| spike 2 \|/);
    expect(md).toMatch(/\| 2 \| grass \| 1 \| 60 \/ 60 \| 4 \| 4 \| arrow 3, spike 1 \|/);
    expect(md).toMatch(/\| 2 \| spider \| 1 \| 1 \| 30 \| 30 \|/);
    expect(md).toMatch(/Кроки за забіг: медіана 120, за хвилину 12 \(забігів: 1\)\. Звідки \(усього\): kill 100, boss 20/);
    expect(md).toMatch(/Моменти «1 життя»: 2; вилікувались 1, загинули 1/);
  });
  test('--rid: один забіг; старий масив карток теж читається', () => {
    expect(runDetail(rows[0])).toMatch(/Загинув від «arrow» на 600 с/);
    expect(runDetail(rows[0])).toMatch(/\| 2 \| grass \| 60 \| arrow 3, spike 1 \|/);
    expect(runDetail(rows[1])).toMatch(/Картки \(2\): damage 2/);
    expect(runDetail(undefined)).toMatch(/не знайдено/);
  });
});

describe('v4: запропоновані картки й шкода за джерелом', () => {
  const base = { build: 'b4', variant: 'Норма', skill: 'human', picks: 'human', distancePx: 1000, bosses: {}, killer: 'bat', outcome: 'dead', v: 4 };
  const rows = [
    { ...base, rid: '1', t: 60, offered: { hat: 2, damage: 2, shuriken: 1 }, cards: { hat: 2 }, dmg: { start: 300, hat: 100 }, dmgBoss: { hat: 100 } },
    { ...base, rid: '2', t: 60, offered: { damage: 2, shuriken: 1 }, cards: { damage: 1, shuriken: 1 }, dmg: { start: 100, shuriken: 300 }, dmgBoss: {} },
    { ...base, rid: '3', t: 60, cards: ['damage'] }, // v2 — у розділи v4 не йде
  ];
  test('картки: відкидані згори, частка взяття', () => {
    const md = runsReport(rows);
    expect(md).toMatch(/## Картки: запропоновано і взято \(v4, забігів: 2\)/);
    expect(md).toMatch(/\| damage \| 4 \| 1 \| 25% \|\n\| shuriken \| 2 \| 1 \| 50% \|\n\| hat \| 2 \| 2 \| 100% \|/);
  });
  test('шкода: частка, за хвилину гри, частка по босах', () => {
    const md = runsReport(rows);
    expect(md).toMatch(/## Шкода за джерелом \(v4, забігів: 2, 2 хв гри\)/);
    expect(md).toMatch(/\| start \| 400 \| 50% \| 200 \| 0% \|/);
    expect(md).toMatch(/\| hat \| 100 \| 13% \| 50 \| 100% \|/);
  });
  test('без записів v4 розділів немає', () => {
    const md = runsReport([rows[2]]);
    expect(md).not.toMatch(/## Картки: запропоновано|## Шкода за джерелом/);
  });
});
