import { describe, expect, test } from 'vitest';
import { resetProgressOnNewVersion } from '../src/systems/ProgressReset.js';
import { loadHighScore, saveHighScore } from '../src/systems/HighScore.js';
import { loadMeta, saveMeta, emptyMeta } from '../src/systems/Meta.js';
import { enqueueResult, pendingResult, saveNick, loadNick, playerId } from '../src/systems/Leaderboard.js';

function memoryStorage() {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) };
}

function played(s) {
  saveHighScore(s, 56000);
  saveMeta(s, { ...emptyMeta(), steps: 895, owned: ['slime'], kills: { bat: 5 } });
  enqueueResult(s, { height: 100, timeSec: 300 });
  saveNick(s, 'Biba');
}

describe('прогрес з нуля в новій версії', () => {
  test('перший запуск з цією логікою (старий прогрес без версії) — стирає рекорд, Кроки й чергу результату', () => {
    const s = memoryStorage();
    played(s);
    const id = playerId(s);
    expect(resetProgressOnNewVersion(s, 1)).toBe(true);
    expect(loadHighScore(s)).toBe(0);
    expect(loadMeta(s).steps).toBe(0);
    expect(loadMeta(s).kills).toEqual({});
    expect(pendingResult(s)).toBeNull();
    // нік і ID лишаються
    expect(loadNick(s)).toBe('Biba');
    expect(playerId(s)).toBe(id);
  });

  test('та сама версія — нічого не чіпає; наступна — знову з нуля', () => {
    const s = memoryStorage();
    resetProgressOnNewVersion(s, 1);
    played(s);
    expect(resetProgressOnNewVersion(s, 1)).toBe(false);
    expect(loadHighScore(s)).toBe(56000);
    expect(loadMeta(s).steps).toBe(895);
    expect(resetProgressOnNewVersion(s, 2)).toBe(true);
    expect(loadHighScore(s)).toBe(0);
    expect(loadMeta(s).steps).toBe(0);
  });

  test('зламане сховище не кидає', () => {
    const bad = { getItem: () => { throw new Error('x'); } };
    expect(resetProgressOnNewVersion(bad, 1)).toBe(false);
    expect(resetProgressOnNewVersion(undefined, 1)).toBe(false);
  });
});
