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
