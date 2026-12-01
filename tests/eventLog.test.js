import { describe, expect, test } from 'vitest';
import { createLog, logEvent, recentEvents } from '../src/systems/EventLog.js';

describe('EventLog', () => {
  test('тримає лише останні 30 с часу гри', () => {
    let log = createLog();
    log = logEvent(log, 1, 'hit', { src: 'bat' });
    log = logEvent(log, 20, 'kill', { type: 'bat' });
    log = logEvent(log, 40.04, 'lives', { v: 2 });
    expect(log.events).toEqual([{ t: 20, k: 'kill', type: 'bat' }, { t: 40, k: 'lives', v: 2 }]);
  });
  test('стеля кількості — викидає найстаріші', () => {
    let log = createLog({ max: 3 });
    for (let i = 0; i < 5; i++) log = logEvent(log, i, 'kill');
    expect(log.events.map((e) => e.t)).toEqual([2, 3, 4]);
  });
  test('recentEvents відсікає старе, якщо нових подій давно не було', () => {
    let log = createLog();
    log = logEvent(log, 5, 'hit');
    log = logEvent(log, 30, 'hit');
    expect(recentEvents(log, 50)).toEqual([{ t: 30, k: 'hit' }]);
  });
  test('не мутує попередній журнал', () => {
    const a = createLog();
    const b = logEvent(a, 1, 'hit');
    expect(a.events).toEqual([]);
    expect(b.events).toHaveLength(1);
  });
});
