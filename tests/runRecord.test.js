import { describe, expect, test } from 'vitest';
import {
  finishRecord, loopKey, newRecord, recordBiomeTime, recordBoss, recordCharge, recordFps, recordGain, recordHit, recordJump, recordLives,
  recordDamage, recordOffer, recordPause, recordPauseTime, recordPick, recordSkill,
} from '../src/systems/RunRecord.js';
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
      v: 4, rid: '1700000000000', build: 'abc1234', variant: 'Норма', skill: 'human', picks: 'human', outcome: 'dead',
      t: 150, steps: 80, distancePx: 20001, biome: 'winter', stage: 'after', loop: 0, killer: 'bat', maxLevel: 7,
      cards: { damage: 1 }, bosses: { spider: { reachedT: 60, killedT: 120.5 } }, hits: { spike: 1, bat: 1 },
      slots: ['start', 'shotgun'], fps: 46, jumps: 0, charged: 0, pauses: 0, pauseFrom: {}, pauseSec: 0, offered: {}, dmg: {}, dmgBoss: {}, runNo: null, dev: null,
      biomes: {}, stepsFrom: {}, xpFrom: {}, forms: {}, invis: 0, oneHp: { n: 0, healed: 0, died: 0, form: 0, invis: 0 },
    });
  });
  test('стрибки, заряди, паузи, номер забігу й пристрій', () => {
    let r = newRecord({ startedAtMs: 1, variant: 'Норма', build: 'dev', dev: { model: 'SM-A525F' }, runNo: 7 });
    r = recordJump(recordJump(recordJump(r)));
    r = recordCharge(r);
    r = recordPauseTime(recordPause(recordPause(r, 'button'), null), 2_600);
    expect(finishRecord(r, END)).toMatchObject({
      jumps: 3, charged: 1, pauses: 2, pauseFrom: { button: 1, '?': 1 }, pauseSec: 3, runNo: 7, dev: { model: 'SM-A525F' },
    });
  });
  test('v4: запропоновані картки й шкода за джерелом (по босах окремо, цілими)', () => {
    let r = newRecord({ startedAtMs: 1, variant: 'Норма', build: 'dev' });
    r = recordOffer(r, ['damage', 'hat', 'weapon:axe']);
    r = recordPick(r, 'hat');
    r = recordOffer(r, ['damage', 'shuriken', null]);
    r = recordDamage(r, 'hat', 2.4);
    r = recordDamage(r, 'hat', 3.3, true);
    r = recordDamage(r, 'shuriken', 0);
    r = recordDamage(r, null, 1);
    expect(finishRecord(r, END)).toMatchObject({
      offered: { damage: 2, hat: 1, 'weapon:axe': 1, shuriken: 1 }, cards: { hat: 1 }, dmg: { hat: 6, '?': 1 }, dmgBoss: { hat: 3 },
    });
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
    expect(r.cards).toEqual({});
  });
});

describe('RunRecord v3 (фідбек-14 етап 1)', () => {
  const fresh = () => newRecord({ startedAtMs: 1, variant: 'Норма', build: 'dev' });
  test('картки — лічильники без стелі', () => {
    let r = fresh();
    for (let i = 0; i < 70; i++) r = recordPick(r, 'damage');
    r = recordPick(r, 'speed');
    expect(finishRecord(r, END).cards).toEqual({ damage: 70, speed: 1 });
  });
  test('боси кожного кола: 1-ше коло — голий id, далі @2, @3', () => {
    expect(loopKey('kazan', 0)).toBe('kazan');
    expect(loopKey('kazan', 1)).toBe('kazan@2');
    let r = fresh();
    r = recordBoss(r, 'boss', 'reached', 60, 0);
    r = recordBoss(r, 'boss', 'killed', 70, 0);
    r = recordBoss(r, 'boss', 'reached', 900, 1);
    r = recordBoss(r, 'boss', 'killed', 930, 1);
    expect(r.bosses).toEqual({ spider: { reachedT: 60, killedT: 70 }, 'spider@2': { reachedT: 900, killedT: 930 } });
  });
  test('час і удари по біому кожного кола', () => {
    let r = fresh();
    r = recordBiomeTime(r, 'cave', 0.016);
    r = recordBiomeTime(r, 'cave', 10);
    r = recordBiomeTime(r, 'cave', -1); // назад у часі не буває — ігнор
    r = recordHit(r, 5, 'arrow', 'grass@2');
    r = recordHit(r, 6, 'arrow', 'grass@2');
    expect(finishRecord(r, END).biomes).toEqual({ cave: { t: 10, hits: {} }, 'grass@2': { t: 0, hits: { arrow: 2 } } });
    expect(r.hits).toEqual({ arrow: 2 });
  });
  test('звідки Кроки й досвід; нуль і NaN не пишуться', () => {
    let r = fresh();
    r = recordGain(r, 'stepsFrom', 'kill', 3);
    r = recordGain(r, 'stepsFrom', 'kill', 2);
    r = recordGain(r, 'stepsFrom', 'gift', 4);
    r = recordGain(r, 'xpFrom', 'boss', 0);
    r = recordGain(r, 'xpFrom', 'boss', NaN);
    expect(r.stepsFrom).toEqual({ kill: 5, gift: 4 });
    expect(r.xpFrom).toEqual({});
  });
  test('моменти 1 життя: вилікувався, форма й невидимість на 1 житті, смерть', () => {
    let r = fresh();
    r = recordSkill(r, 'swarm'); // на повних життях — лише в forms
    r = recordLives(r, 2);
    r = recordLives(r, 1);
    r = recordSkill(r, 'train');
    r = recordSkill(r, null);
    r = recordLives(r, 3); // вилікувався
    r = recordLives(r, 1);
    r = recordLives(r, 0);
    const row = finishRecord(r, END);
    expect(row.oneHp).toEqual({ n: 2, healed: 1, died: 1, form: 1, invis: 1 });
    expect(row.forms).toEqual({ swarm: 1, train: 1 });
    expect(row.invis).toBe(1);
  });
  test('кинутий на 1 житті — не смерть', () => {
    const r = recordLives(fresh(), 1);
    expect(finishRecord(r, END, 'quit').oneHp.died).toBe(0);
  });
});
