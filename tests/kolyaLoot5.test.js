// Трофеї-5: чиста логіка нових карток Колі (shell, spear, hatch).
import { describe, expect, test } from 'vitest';
import { BALANCE } from '../src/config/balance.js';
import { isEnemyShot, shellAbsorb, shellReady, spearVictims } from '../src/systems/KolyaLoot.js';

const K = BALANCE.kolyaLoot;
const en = (x, y, extra = {}) => ({ x, y, active: true, hp: 5, ...extra });

describe('Мушля Колі', () => {
  test('снаряд — лише об\'єкт з позначкою ворожого снаряда', () => {
    expect(isEnemyShot({ isEnemyShot: true })).toBe(true);
    expect(isEnemyShot({ type: 'slug' })).toBe(false); // дотик ворога
    expect(isEnemyShot({ burns: true })).toBe(false); // шип/лава
    expect(isEnemyShot('lavaBearTrail')).toBe(false); // рядкове джерело (смуги, бомби)
    expect(isEnemyShot(null)).toBe(false);
  });
  test('заряджена на старті, після поглинання — на rechargeMs', () => {
    const s0 = null;
    expect(shellReady(s0, 0)).toBe(true);
    const s1 = shellAbsorb(s0, 1000, K.shell.rechargeMs);
    expect(shellReady(s1, 1000)).toBe(false);
    expect(shellReady(s1, 1000 + K.shell.rechargeMs - 1)).toBe(false);
    expect(shellReady(s1, 1000 + K.shell.rechargeMs)).toBe(true);
  });
});

describe('Бамбуковий спис', () => {
  const p = { x: 200, y: 600 };
  test('б\'є лише вище за гравця й у смузі widthPx', () => {
    const half = K.spear.widthPx / 2;
    const inLane = en(200 + half, 300);
    const outLane = en(200 + half + 1, 300);
    const below = en(200, 700);
    const v = spearVictims(p, [inLane, outLane, below, en(180, 100)], K.spear.widthPx);
    expect(v).toHaveLength(2);
    expect(v).toContain(inLane);
    expect(v).not.toContain(outLane);
    expect(v).not.toContain(below);
  });
  test('мертвих і неактивних пропускає, кожного ворога один раз', () => {
    const a = en(200, 300);
    const v = spearVictims(p, [a, a, en(200, 200, { hp: 0 }), en(200, 100, { active: false })], K.spear.widthPx);
    expect(v).toEqual([a]);
  });
});
