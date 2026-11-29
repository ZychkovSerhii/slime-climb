import { describe, expect, test } from 'vitest';
import { finishRecord, newRecord, recordBoss, recordCharge, recordFps, recordHit, recordJump, recordPause, recordPick } from '../src/systems/RunRecord.js';
import { summarize } from '../scripts/bot/summarize.js';

const END = { t: 150.04, steps: 80, distancePx: 20000.6, biome: 'winter', stage: 'after', loop: 0, maxLevel: 7, slots: ['start', 'shotgun'] };

function fullRun(startedAtMs = 1700000000000) {
  let r = newRecord({ startedAtMs, variant: 'Норма', build: 'abc1234' });
  r = recordHit(r, 10.2, 'spike');
  r = recordPick(r, 'damage');
  r = recordBoss(r, 'boss', 'reached', 60.04);
  r = recordFps(r, 50);
  r = recordFps(r, 41);
  r = recordBoss(r, 'boss', 'killed', 120.5);
  r = recordHit(r, 149.9, 'bat');
  return finishRecord(r, END);
}

describe('RunRecord', () => {
  test('повний сценарій → рядок у форматі бота', () => {
    expect(fullRun()).toEqual({
      rid: '1700000000000', build: 'abc1234', variant: 'Норма', skill: 'human', picks: 'human', outcome: 'dead',
      t: 150, steps: 80, distancePx: 20001, biome: 'winter', stage: 'after', loop: 0, killer: 'bat', maxLevel: 7,
      cards: ['damage'], bosses: { spider: { reachedT: 60, killedT: 120.5 } }, hits: { spike: 1, bat: 1 },
      slots: ['start', 'shotgun'], fps: 46, jumps: 0, charged: 0, pauses: 0, runNo: null, dev: null,
    });
  });
  test('стрибки, заряди, паузи, номер забігу й пристрій', () => {
    let r = newRecord({ startedAtMs: 1, variant: 'Норма', build: 'dev', dev: { model: 'SM-A525F' }, runNo: 7 });
    r = recordJump(recordJump(recordJump(r)));
    r = recordCharge(r);
    r = recordPause(r);
    expect(finishRecord(r, END)).toMatchObject({ jumps: 3, charged: 1, pauses: 1, runNo: 7, dev: { model: 'SM-A525F' } });
  });
  test('кинутий забіг: outcome quit, вбивці немає', () => {
    const r = recordHit(newRecord({ startedAtMs: 1, variant: 'Норма', build: 'dev' }), 3, 'spike');
    expect(finishRecord(r, END, 'quit')).toMatchObject({ outcome: 'quit', killer: null });
  });
  test('summarize групує людей окремо', () => {
    const g = summarize([fullRun(1), fullRun(2)]);
    expect(g).toHaveLength(1);
    expect(g[0]).toMatchObject({ variant: 'Норма', skill: 'human', picks: 'human', n: 2, tMedian: 150 });
    expect(g[0].bosses.spider).toEqual({ reached: 1, killed: 1 });
  });
  test('reachedT не перезаписується', () => {
    let r = newRecord({ startedAtMs: 1, variant: 'Легко', build: 'dev' });
    r = recordBoss(r, 'bear', 'reached', 5);
    r = recordBoss(r, 'bear', 'reached', 9);
    expect(r.bosses.bear.reachedT).toBe(5);
  });
  test('без fps і без ударів → fps null, killer ?', () => {
    const row = finishRecord(newRecord({ startedAtMs: 1, variant: 'Легко', build: 'dev' }), END);
    expect(row.fps).toBeNull();
    expect(row.killer).toBe('?');
  });
  test('функції не мутують вхідний запис', () => {
    const r = newRecord({ startedAtMs: 1, variant: 'Легко', build: 'dev' });
    recordHit(r, 1, 'spike');
    recordPick(r, 'x');
    expect(r.hits).toEqual({});
    expect(r.cards).toEqual([]);
  });
});
