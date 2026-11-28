import { describe, expect, test, vi } from 'vitest';

vi.mock('phaser', () => ({ Scenes: { Events: { SHUTDOWN: 'shutdown' } } }));
const { default: RunRecorder } = await import('../src/game/RunRecorder.js');

const grp = (...o) => ({ getChildren: () => o });
function fakeScene() {
  const h = new Map();
  const events = {
    on: (e, f) => h.set(e, [...(h.get(e) ?? []), f]),
    once: (e, f) => h.set(e, [...(h.get(e) ?? []), f]),
    off: (e, f) => h.set(e, (h.get(e) ?? []).filter((x) => x !== f)),
    emit: (e, ...a) => (h.get(e) ?? []).forEach((f) => f(...a)),
    count: (e) => (h.get(e) ?? []).length,
  };
  return {
    events, elapsedSec: 0, distancePx: 0, runSteps: 3, biome: 'cave', stage: 'before', loop: 0, bossActive: false, seg: {},
    progression: { level: 4, arsenal: { slots: ['start', 'shotgun'] } }, game: { loop: { actualFps: 50 } },
    player: { x: 0, y: 0 }, hazards: grp({ x: 1, y: 0 }), enemies: grp(), enemyProjectiles: grp(), bombs: grp(),
  };
}
const ENV = { enabled: true, search: '', webdriver: false, nowMs: 1234, variant: 'Норма', build: 'dev' };

describe('RunRecorder', () => {
  test('пише удари, картки, боса й fps; finish → рядок бота', () => {
    const s = fakeScene();
    const rec = new RunRecorder(s, ENV);
    expect(rec.active).toBe(true);
    s.elapsedSec = 5;
    s.events.emit('player:hurt', 1);
    s.events.emit('levelup:picked', 'damage');
    s.elapsedSec = 60; s.bossActive = true; s.seg = { boss: 'spider' };
    s.events.emit('postupdate');
    s.elapsedSec = 61; s.game.loop.actualFps = 30;
    s.events.emit('postupdate');
    s.elapsedSec = 90;
    s.events.emit('enemy:killed', { type: 'boss' });
    s.elapsedSec = 100; s.distancePx = 5000;
    const row = rec.finish();
    expect(row).toMatchObject({
      rid: '1234', variant: 'Норма', skill: 'human', t: 100, distancePx: 5000, killer: 'spike', hits: { spike: 1 },
      cards: ['damage'], bosses: { spider: { reachedT: 60, killedT: 90 } }, maxLevel: 4, slots: ['start', 'shotgun'], fps: 40, steps: 3,
    });
  });
  test.each([
    ['вимкнено', { enabled: false }], ['параметри URL', { search: '?hell=1' }], ['webdriver', { webdriver: true }],
  ])('%s → неактивний, finish null, не підписується', (_n, over) => {
    const s = fakeScene();
    const rec = new RunRecorder(s, { ...ENV, ...over });
    expect(rec.active).toBe(false);
    expect(s.events.count('player:hurt')).toBe(0);
    expect(rec.finish()).toBeNull();
  });
  test('SHUTDOWN відписує; помилка в обробнику не кидає', () => {
    const s = fakeScene();
    new RunRecorder(s, ENV);
    s.player = null; // hitSource впаде
    expect(() => s.events.emit('player:hurt', 1)).not.toThrow();
    s.events.emit('shutdown');
    expect(s.events.count('player:hurt')).toBe(0);
    expect(s.events.count('postupdate')).toBe(0);
  });
});
