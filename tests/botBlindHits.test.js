import { expect, test } from 'vitest';
import { blindSummary, createHitTracker } from '../scripts/bot/blindHits.js';

const bat = { id: 'bat' };

test('джерела не було в списку загроз — unseen', () => {
  const tr = createHitTracker();
  tr.frame(0, []);
  expect(tr.hit(1, bat, 'bat')).toEqual({ cls: 'unseen', lead: null });
});

test('бачив давно (довше за вікно) — теж unseen', () => {
  const tr = createHitTracker({ seenWindowS: 3 });
  tr.frame(0, [{ key: bat, name: 'bat', predicted: false }]);
  expect(tr.hit(5, bat, 'bat').cls).toBe('unseen');
});

test('бачив, але прогноз удару не показав — late без lead', () => {
  const tr = createHitTracker();
  tr.frame(0, [{ key: bat, name: 'bat', predicted: false }]);
  tr.frame(0.5, [{ key: bat, name: 'bat', predicted: false }]);
  expect(tr.hit(0.6, bat, 'bat')).toEqual({ cls: 'late', lead: null });
});

test('прогноз показав удар за 0,1 с — late; за 0,8 с — trapped', () => {
  const a = createHitTracker({ reactS: 0.3 });
  a.frame(0, [{ key: bat, name: 'bat', predicted: false }]);
  a.frame(0.9, [{ key: bat, name: 'bat', predicted: true }]);
  expect(a.hit(1, bat, 'bat')).toEqual({ cls: 'late', lead: 0.1 });
  const b = createHitTracker({ reactS: 0.3 });
  b.frame(0.2, [{ key: bat, name: 'bat', predicted: true }]);
  b.frame(0.6, [{ key: bat, name: 'bat', predicted: true }]);
  expect(b.hit(1, bat, 'bat')).toEqual({ cls: 'trapped', lead: 0.8 });
});

test('небезпека зникла з прогнозу — відлік починається знову', () => {
  const tr = createHitTracker();
  tr.frame(0, [{ key: bat, name: 'bat', predicted: true }]);
  tr.frame(0.5, [{ key: bat, name: 'bat', predicted: false }]);
  tr.frame(0.9, [{ key: bat, name: 'bat', predicted: true }]);
  expect(tr.hit(1, bat, 'bat').lead).toBe(0.1);
});

test('віртуальна загроза (інший об\'єкт) зараховується за назвою джерела', () => {
  const tr = createHitTracker();
  tr.frame(0, [{ key: { shadow: 1 }, name: 'spider', predicted: true }]);
  expect(tr.hit(1, { boss: 1 }, 'spider')).toEqual({ cls: 'trapped', lead: 1 });
});

test('зведення рахує класи за джерелом, найчастіші зверху', () => {
  const s = blindSummary([{ src: 'spike', cls: 'trapped' }, { src: 'bat', cls: 'unseen' }, { src: 'bat', cls: 'late' }]);
  expect(Object.keys(s)).toEqual(['bat', 'spike']);
  expect(s.bat).toEqual({ hits: 2, unseen: 1, ignored: 0, late: 1, trapped: 0, panic: 0, inJump: 0 });
});

test("об'єкт був на екрані, але бот його відкинув (не помітив) — ignored, а не unseen", () => {
  const tr = createHitTracker();
  tr.frame(0.5, [{ key: bat, name: 'bat', predicted: true, listed: false }]);
  expect(tr.hit(1, bat, 'bat')).toEqual({ cls: 'ignored', lead: null });
});

test('удар у стрибку, що почався з panic, — panic (бот знав і вибрав), а не late', () => {
  const tr = createHitTracker();
  tr.frame(0.8, [{ key: bat, name: 'spike', predicted: true }]);
  expect(tr.hit(1, bat, 'spike', { why: 'panic' })).toEqual({ cls: 'panic', lead: 0.2 });
  const t2 = createHitTracker();
  t2.frame(0, [{ key: bat, name: 'spike', predicted: true }]);
  expect(t2.hit(1, bat, 'spike', { why: 'panic' }).cls).toBe('panic');
});

test('удар в іншому стрибку — inJump: у польоті трекер не прогнозує', () => {
  const tr = createHitTracker();
  tr.frame(0.5, [{ key: bat, name: 'bat', predicted: false }]);
  expect(tr.hit(1, bat, 'bat', { why: 'plan' })).toEqual({ cls: 'inJump', lead: null });
});

test('у стрибку прогалина сприйняття лишається unseen/ignored', () => {
  const tr = createHitTracker();
  tr.frame(0, []);
  expect(tr.hit(1, bat, 'bat', { why: 'panic' }).cls).toBe('unseen');
  tr.frame(0.5, [{ key: bat, name: 'bat', predicted: true, listed: false }]);
  expect(tr.hit(1, bat, 'bat', { why: 'plan' }).cls).toBe('ignored');
});

test('зведення рахує й нові класи panic та inJump', () => {
  const s = blindSummary([{ src: 'spike', cls: 'panic' }, { src: 'spike', cls: 'inJump' }]);
  expect(s.spike).toEqual({ hits: 2, unseen: 0, ignored: 0, late: 0, trapped: 0, panic: 1, inJump: 1 });
});
