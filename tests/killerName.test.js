import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import { BALANCE } from '../src/config/balance.js';
import { resetLangCache, setLang } from '../src/i18n/index.js';
import { hitName } from '../src/game/hitSource.js';
import { deathLines, killerName } from '../src/systems/KillerName.js';

const mem = () => {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)) };
};
const src = join(import.meta.dirname, '..', 'src');
const walk = (dir) => readdirSync(dir).flatMap((f) => {
  const p = join(dir, f);
  return statSync(p).isDirectory() ? walk(p) : p.endsWith('.js') ? [readFileSync(p, 'utf8')] : [];
});
const grab = (dirs, re) => dirs.flatMap((d) => walk(join(src, d))).flatMap((code) => [...code.matchAll(re)].map((m) => m[1]));

beforeEach(() => {
  globalThis.localStorage = mem();
  resetLangCache();
});
afterEach(() => {
  delete globalThis.localStorage;
  resetLangCache();
});

describe('«Тебе вбив: …»', () => {
  // усе, що може бути ключем удару: вороги з балансу, рядки в hurtPlayer, власні type снарядів і пасток, снаряди без type
  const ids = [...new Set([
    ...Object.keys(BALANCE.enemies),
    ...['boss', 'bear', 'lavaBear', 'shkodko', 'kolya', 'kolyaPart', 'kazan', 'zombie', 'plaksiy'].map((type) => hitName({ type })),
    ...grab(['entities', 'game'], /hurtPlayer\([^,()]+, '(\w+)'\)/g),
    ...grab(['entities'], /this\.type = '(\w+)'/g),
    'arrow', 'candy', 'plantBullet', 'webBall', 'hellBall', 'stalactite', 'bomb',
  ])];

  test('сканер справді знаходить джерела', () => {
    for (const id of ['kazanPour', 'zombieStrike', 'lavaBearTrail', 'shuriken', 'hellLava', 'spike']) expect(ids).toContain(id);
  });

  test.each(ids)('%s має назву українською й англійською', (id) => {
    expect(killerName(id)).toBeTruthy();
    setLang('en');
    expect(killerName(id)).toBeTruthy();
    expect(killerName(id)).not.toMatch(/[а-яіїєґ]/i);
  });

  test('біомні варіанти й шипи — своїм іменем', () => {
    const look = (id, key, variant) => killerName(id, { texture: { key }, variant });
    expect(look('bat', 'bat', 'bat')).toBe('Кажан');
    expect(look('bat', 'bat', 'winterBat')).toBe('Зимова летюча миша');
    expect(look('bat', 'batLava', 'lavaBat')).toBe('Надрова летюча миша');
    expect(look('lion', 'lionBamboo')).toBe('Туманна левиця');
    expect(look('spike', 'spike')).toBe('Шип');
    expect(look('spike', 'icicle')).toBe('Бурулька');
    expect(look('spike', 'thornBush')).toBe('Колючий кущ');
  });

  test('павучиха міняє ім\'я з 2-го кола, як у представленні', () => {
    expect(killerName('spider', null, 0)).toBe('Велетенський павучара');
    expect(killerName('spider', null, 1)).toBe('Твоя мамаша');
  });

  test('дієслово — за родом назви', () => {
    for (const n of ['Левиця', 'Зимова летюча миша', 'Снігова куля', 'Личинка-стрілець', 'Лава, що пульсує', 'Кришка Казана', 'Твоя мамаша']) {
      expect(deathLines(n).label, n).toBe('Тебе вбила:');
    }
    for (const n of ['Кажан', 'Ніндзя', 'Санта', 'Слимак Коля', 'Велетенський павучара', 'Лучник верхи на Волохані', 'Вагон потяга', 'Шип']) {
      expect(deathLines(n).label, n).toBe('Тебе вбив:');
    }
  });

  test('невідоме джерело — напис без імені', () => {
    expect(killerName('?')).toBeNull();
    expect(deathLines(null)).toEqual({ label: 'Слизак загинув', name: '' });
    expect(deathLines('Кажан')).toEqual({ label: 'Тебе вбив:', name: 'Кажан' });
    setLang('en');
    expect(deathLines('Bat').label).toBe('Killed by:');
  });
});
