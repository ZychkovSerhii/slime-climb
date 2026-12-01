import { describe, expect, test } from 'vitest';
import { LOG_MAX_EVENTS, SHOT_MAX, TEXT_MAX, cleanText, sanitizeReport } from '../src/systems/BugReportRules.js';

const SHOT = `data:image/jpeg;base64,${'A'.repeat(100)}`;
const base = (over = {}) => ({
  build: 'abc1234',
  text: 'Бос зник',
  shot: SHOT,
  dev: { model: 'SM-A525F', name: 'Телефон Сергія', screen: '1080x2400' },
  state: {
    t: 125.37, biome: 'lava', stage: 'fight', loop: 0, boss: { type: 'kazan', hp: 812.4 }, lives: 2, maxLives: 4, level: 9,
    slots: ['start', 'axe', 'zzz'], picks: { damage: 2, hat: 1 }, forms: ['iam'], paused: true, dead: false, params: '?kazan=1', nick: 'Вася',
  },
  log: [{ t: 100, k: 'hit', src: 'bat', n: 1 }],
  ...over,
});

describe('sanitizeReport', () => {
  test("повний звіт проходить; зайве (ім'я пристрою, нік) відкинуто", () => {
    const r = sanitizeReport(base());
    expect(r.text).toBe('Бос зник');
    expect(r.shot).toBe(SHOT);
    expect(r.shotDropped).toBe(false);
    expect(r.dev.model).toBe('SM-A525F');
    expect(r.dev).not.toHaveProperty('name');
    expect(r.state).not.toHaveProperty('nick');
    expect(r.state.t).toBe(125.4);
    expect(r.state.boss).toEqual({ type: 'kazan', hp: 812.4 });
    expect(r.state.slots).toEqual(['start', 'axe']);
    expect(r.state.picks).toEqual({ damage: 2, hat: 1 });
    expect(r.log).toEqual([{ t: 100, k: 'hit', src: 'bat', n: 1 }]);
  });
  test('без збірки чи не-обʼєкт → null', () => {
    expect(sanitizeReport(null)).toBeNull();
    expect(sanitizeReport([])).toBeNull();
    expect(sanitizeReport(base({ build: 'DROP TABLE' }))).toBeNull();
  });
  test('не JPEG чи завеликий скриншот — звіт лишається без скриншота', () => {
    for (const shot of ['data:image/png;base64,AAAA', 'javascript:alert(1)', `data:image/jpeg;base64,${'A'.repeat(SHOT_MAX)}`]) {
      const r = sanitizeReport(base({ shot }));
      expect(r.shot).toBeNull();
      expect(r.shotDropped).toBe(true);
    }
    expect(sanitizeReport(base({ shot: null })).shotDropped).toBe(false);
  });
  test('журнал: стеля, лише t/k + 4 короткі поля, сміття відкинуто', () => {
    const log = Array.from({ length: LOG_MAX_EVENTS + 10 }, (_, i) => ({ t: i, k: 'kill' }));
    expect(sanitizeReport(base({ log })).log).toHaveLength(LOG_MAX_EVENTS);
    const r = sanitizeReport(base({ log: [{ t: 1, k: 'x', a: 1, b: 2, c: 3, d: 4, e: 5 }, { k: 'no-t' }, 'str', { t: 2, k: 'y', o: { deep: 1 } }] }));
    expect(r.log).toEqual([{ t: 1, k: 'x', a: 1, b: 2, c: 3, d: 4 }, { t: 2, k: 'y' }]);
  });
  test('текст: обрізка, керувальні символи геть, перенос рядка лишається', () => {
    expect(cleanText('  a\u0000b\nc\u0007  ')).toBe('ab\nc');
    expect(cleanText('я'.repeat(500))).toHaveLength(TEXT_MAX);
    expect(cleanText(42)).toBe('');
  });
});
