import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { parseJsonl, runsReport } from '../scripts/runs-report.mjs';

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
});
