import { describe, it, expect } from 'vitest';
import { slowLook } from '../src/systems/SlowLook.js';

const base = { now: 1000, rootUntil: 0, iceUntil: 0, slowUntil: 0, slowFactor: 1 };

describe('slowLook — відтінок сповільнення', () => {
  it('без влучань — без відтінку (навіть на «Легко», де швидкість ворогів ×0,9)', () => {
    expect(slowLook(base)).toBe(false);
  });
  it('сповільнений влучанням — синій', () => {
    expect(slowLook({ ...base, slowUntil: 2000, slowFactor: 0.6 })).toBe(true);
  });
  it('сповільнення скінчилось — без відтінку', () => {
    expect(slowLook({ ...base, slowUntil: 900, slowFactor: 0.6 })).toBe(false);
  });
  it('крига й павутина мають пріоритет', () => {
    expect(slowLook({ ...base, slowUntil: 2000, slowFactor: 0.6, iceUntil: 2000 })).toBe('ice');
    expect(slowLook({ ...base, iceUntil: 2000, rootUntil: 2000 })).toBe('root');
  });
  it('отрута — зелений, навіть під кригою; павутина головніша', () => {
    expect(slowLook({ ...base, poisonUntil: 2000, iceUntil: 2000 })).toBe('poison');
    expect(slowLook({ ...base, poisonUntil: 2000, rootUntil: 2000 })).toBe('root');
    expect(slowLook({ ...base, poisonUntil: 900 })).toBe(false);
  });
});
