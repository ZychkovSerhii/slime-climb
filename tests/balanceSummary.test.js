import { expect, test } from 'vitest';
import { isExternal, withTimeout } from '../scripts/bot/net.js';
import { renderMarkdown, summarize } from '../scripts/bot/summarize.js';

const row = (t, extra = {}) => ({ variant: 'Норма', skill: 'mid', picks: 'meta', seed: 1, outcome: 'dead', t, distancePx: t * 100, killer: 'spike', fps: 50, bosses: {}, ...extra });

test('isExternal: бойова таблиця лідерів — зовнішня, Vite — ні', () => {
  expect(isExternal('https://slime-climb-leaderboard.zychkov-serhii.workers.dev/scores', 'http://localhost:5180')).toBe(true);
  expect(isExternal('http://localhost:5180/src/main.js', 'http://localhost:5180')).toBe(false);
  expect(isExternal('data:image/png;base64,AAAA', 'http://localhost:5180')).toBe(false);
});

test('summarize: медіана без рядків з низьким fps', () => {
  const [g] = summarize([row(60), row(100), row(140), row(200), row(5, { fps: 12 })]);
  expect(g).toMatchObject({ variant: 'Норма', skill: 'mid', picks: 'meta', n: 5, lowFps: 1, tMedian: 120 });
});

test('summarize: частка дійшли до боса', () => {
  const spider = { spider: { reachedT: 120, killedT: null } };
  const [g] = summarize([row(130, { bosses: spider }), row(140, { bosses: spider }), row(150, { bosses: { spider: { reachedT: 120, killedT: 140 } } }), row(60)]);
  expect(g.bosses.spider.reached).toBe(0.75);
  expect(g.bosses.spider.killed).toBe(0.25);
});

test('summarize: timeout — у медіані як ліміт, error — ні', () => {
  const [g] = summarize([row(100), row(900, { outcome: 'timeout' }), row(0, { outcome: 'error', error: 'boom' })]);
  expect(g.timeouts).toBe(1);
  expect(g.errors).toBe(1);
  expect(g.tMedian).toBe(500);
});

test('summarize: окремі групи за варіантом, скілом і картками; топ вбивць', () => {
  const gs = summarize([row(10), row(20, { variant: 'Легко' }), row(30, { skill: 'noob' }), row(40, { killer: 'bat' }), row(50, { killer: 'bat' })]);
  expect(gs).toHaveLength(3);
  const n = gs.find((g) => g.variant === 'Норма' && g.skill === 'mid');
  expect(n.killers[0]).toEqual(['bat', 2]);
});

test('renderMarkdown: таблиця з назвою варіанта', () => {
  const md = renderMarkdown(summarize([row(60)]));
  expect(md).toMatch(/\| Норма \|/);
});

test('withTimeout: зависле обіцяння відхиляється з міткою, швидке — проходить', async () => {
  await expect(withTimeout(new Promise(() => {}), 20, 'evaluate')).rejects.toThrow(/evaluate.*20/);
  await expect(withTimeout(Promise.resolve(5), 1000, 'x')).resolves.toBe(5);
});

test('summarize: stalled (годинник гри став) — окремо, не в медіанах і частках', () => {
  const [g] = summarize([row(100), row(300), row(20, { outcome: 'stalled', bosses: { spider: { reachedT: 10, killedT: null } } })]);
  expect(g.stalled).toBe(1);
  expect(g.tMedian).toBe(200);
  expect(g.bosses.spider).toBeUndefined();
  expect(renderMarkdown([g])).toMatch(/завис/);
});
