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
  const ph = new Map();
  const player = {
    x: 0, y: 0,
    on: (e, f) => ph.set(e, [...(ph.get(e) ?? []), f]),
    off: (e, f) => ph.set(e, (ph.get(e) ?? []).filter((x) => x !== f)),
    emit: (e, ...a) => (ph.get(e) ?? []).forEach((f) => f(...a)),
    count: (e) => (ph.get(e) ?? []).length,
  };
  return {
    events, player, pause: { overlayOpen: false }, elapsedSec: 0, distancePx: 0, runSteps: 3, biome: 'cave', stage: 'before', loop: 0, bossActive: false, seg: {},
    progression: { level: 4, arsenal: { slots: ['start', 'shotgun'] } }, game: { loop: { actualFps: 50 } },
    hazards: grp({ x: 1, y: 0 }), enemies: grp(), enemyProjectiles: grp(), bombs: grp(),
  };
}
const ENV = { enabled: true, search: '', webdriver: false, nowMs: 1234, variant: 'Норма', build: 'dev', dev: { model: 'X1' }, nextRunNo: () => 5 };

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
      cards: { damage: 1 }, bosses: { spider: { reachedT: 60, killedT: 90 } }, maxLevel: 4, slots: ['start', 'shotgun'], fps: 40, steps: 3,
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
  test('стрибки, заряди й паузи (лише оверлей, повтор кадру паузи не рахується); quit', () => {
    const s = fakeScene();
    const rec = new RunRecorder(s, ENV);
    s.player.emit('jumped');
    s.player.emit('jumped');
    s.player.emit('chargeFired');
    s.paused = true; s.pause.overlayOpen = true;
    s.events.emit('postupdate');
    s.events.emit('postupdate');
    s.paused = false; s.pause.overlayOpen = false;
    s.events.emit('postupdate');
    s.paused = true; // вікно рівня — не пауза
    s.events.emit('postupdate');
    expect(rec.finish('quit')).toMatchObject({ outcome: 'quit', killer: null, jumps: 2, charged: 1, pauses: 1, runNo: 5, dev: { model: 'X1' } });
  });
  test('v4: причина паузи й реальна тривалість; вихід «У меню» з паузи закриває відрізок', () => {
    const s = fakeScene();
    let now = 10_000;
    const rec = new RunRecorder(s, { ...ENV, now: () => now });
    s.paused = true; s.pause.overlayOpen = true; s.pause.reason = 'button';
    s.events.emit('postupdate');
    now += 4_000;
    s.paused = false; s.pause.overlayOpen = false;
    s.events.emit('postupdate');
    s.paused = true; s.pause.overlayOpen = true; s.pause.reason = 'app';
    s.events.emit('postupdate');
    now += 90_400; // застосунок у фоні півтори хвилини, потім «У меню»
    expect(rec.finish('quit')).toMatchObject({ pauses: 2, pauseFrom: { button: 1, app: 1 }, pauseSec: 94 });
  });
  test('v4: вікно карток рахується раз до вибору (перебудова при resize — не нове вікно); шкода з подій ворогів', () => {
    const s = fakeScene();
    const rec = new RunRecorder(s, ENV);
    s.events.emit('levelup:offered', ['damage', 'hat']);
    s.events.emit('levelup:offered', ['damage', 'hat']); // resize
    s.events.emit('levelup:picked', 'hat');
    s.events.emit('levelup:offered', ['damage', 'shuriken']);
    s.events.emit('enemy:damaged', 'shuriken', 5, false);
    s.events.emit('enemy:damaged', 'shuriken', 7, true);
    expect(rec.finish()).toMatchObject({ offered: { damage: 2, hat: 1, shuriken: 1 }, cards: { hat: 1 }, dmg: { shuriken: 12 }, dmgBoss: { shuriken: 7 } });
  });
  test('удар павучихи (type boss) без рядка-джерела → spider', () => {
    const s = fakeScene();
    s.hazards = grp(); s.enemies = grp({ x: 0, y: 1, type: 'boss' });
    const rec = new RunRecorder(s, ENV);
    s.events.emit('player:hurt', 1);
    expect(rec.finish()).toMatchObject({ hits: { spider: 1 }, killer: 'spider' });
  });
  test('SHUTDOWN відписує; помилка в обробнику не кидає', () => {
    const s = fakeScene();
    new RunRecorder(s, ENV);
    const player = s.player;
    s.player = null; // hitSource впаде
    expect(() => s.events.emit('player:hurt', 1)).not.toThrow();
    s.events.emit('shutdown');
    expect(s.events.count('player:hurt')).toBe(0);
    expect(s.events.count('postupdate')).toBe(0);
    expect(player.count('jumped')).toBe(0);
  });
  test('v3: справжнє джерело удару, біом і коло, Кроки/досвід, форми, 1 життя', () => {
    const s = fakeScene();
    s.health = { lives: 3 };
    const rec = new RunRecorder(s, ENV);
    s.elapsedSec = 10; s.events.emit('postupdate'); // 10 с у печері 1-го кола
    s.events.emit('player:hurt', 1, 'arrow'); // джерело з hurtPlayer, а не найближчий шип
    s.loop = 1; s.biome = 'grass';
    s.elapsedSec = 14; s.events.emit('postupdate');
    s.health = { lives: 1 }; s.events.emit('postupdate');
    s.events.emit('skill:used', 'swarm');
    s.events.emit('skill:used', 'invis');
    s.events.emit('run:steps', 5, 'kill');
    s.events.emit('run:xp', 40, 'boss');
    s.paused = true; s.elapsedSec = 100; s.events.emit('postupdate'); // вікно рівня: час не йде в біом
    s.paused = false; s.elapsedSec = 101; s.events.emit('postupdate');
    s.bossActive = true; s.seg = { boss: 'zombie' }; s.events.emit('postupdate');
    s.events.emit('enemy:killed', { type: 'zombie' });
    s.health = { lives: 0 }; s.dead = true; s.events.emit('postupdate');
    const row = rec.finish();
    expect(row).toMatchObject({
      killer: 'arrow', hits: { arrow: 1 }, biomes: { cave: { t: 10, hits: { arrow: 1 } }, 'grass@2': { t: 5 } },
      stepsFrom: { kill: 5 }, xpFrom: { boss: 40 }, forms: { swarm: 1 }, invis: 1,
      oneHp: { n: 1, healed: 0, died: 1, form: 1, invis: 1 }, bosses: { 'zombie@2': { reachedT: 101, killedT: 101 } },
    });
  });
});
