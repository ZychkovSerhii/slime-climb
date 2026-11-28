import { describe, expect, test } from 'vitest';
import { hitSource } from '../src/game/hitSource.js';

const grp = (...objs) => ({ getChildren: () => objs });
const scene = (over = {}) => ({
  player: { x: 100, y: 500 },
  hazards: grp(), enemies: grp(), enemyProjectiles: grp(), bombs: grp(),
  ...over,
});

describe('hitSource', () => {
  test('найближчий ворог → його type', () => {
    const s = scene({ enemies: grp({ x: 110, y: 500, type: 'bat' }, { x: 400, y: 500, type: 'lion' }), hazards: grp({ x: 300, y: 500 }) });
    expect(hitSource(s)).toBe('bat');
  });
  test('найближчий шип → spike', () => {
    const s = scene({ enemies: grp({ x: 400, y: 500, type: 'bat' }), hazards: grp({ x: 105, y: 505 }) });
    expect(hitSource(s)).toBe('spike');
  });
  test('куля без type → plantBullet, бомба → bomb', () => {
    expect(hitSource(scene({ enemyProjectiles: grp({ x: 100, y: 501 }) }))).toBe('plantBullet');
    expect(hitSource(scene({ enemyProjectiles: grp({ x: 100, y: 501, type: 'arrow' }) }))).toBe('arrow');
    expect(hitSource(scene({ bombs: grp({ x: 100, y: 501 }) }))).toBe('bomb');
  });
  test('усі групи порожні → ?', () => {
    expect(hitSource(scene())).toBe('?');
  });
});
