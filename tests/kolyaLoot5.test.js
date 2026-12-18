// Трофеї-5: чиста логіка нових карток Колі (shell, spear, hatch).
import { describe, expect, test } from 'vitest';
import { BALANCE } from '../src/config/balance.js';
import { isEnemyShot, shellAbsorb, shellReady } from '../src/systems/KolyaLoot.js';

const K = BALANCE.kolyaLoot;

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
