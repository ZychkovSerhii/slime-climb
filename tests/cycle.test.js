import { describe, expect, test } from 'vitest';
import { BALANCE } from '../src/config/balance.js';
import { biomeIndex, bossHp, enemyHp, enhanced, firstSegment, hellSegment, loopMul, nextSegment, runStage } from '../src/systems/Cycle.js';

const B = BALANCE.boss;

describe('коло біомів', () => {
  test('печера з павучихою → зима зі Шкодьком → бамбук з Колею → лава з Казаном → трава з Мерцем → портал → пекло → печера наступного кола', () => {
    const s0 = firstSegment();
    expect(s0).toMatchObject({ biome: 'cave', boss: 'spider', atSec: B.atSec, loop: 0 });
    const s1 = nextSegment(nextSegment(s0, 130), 230); // етап 10: між ними ведмідь
    expect(s1).toMatchObject({ biome: 'winter', boss: 'shkodko', atSec: 130 + BALANCE.shkodko.afterSec, loop: 0, startSec: 130 });
    const s2 = nextSegment(s1, 400);
    expect(s2).toMatchObject({ biome: 'bamboo', boss: 'kolya', atSec: 400 + BALANCE.kolya.afterSec, loop: 0, startSec: 400 });
    const sB = nextSegment(s2, 700); // фідбек-13: у надрах спершу Вулканічний ведмідь, через 80 с після нього — Казан
    expect(sB).toMatchObject({ biome: 'lava', boss: 'lavaBear', atSec: 775, loop: 0, startSec: 700 });
    const sL = nextSegment(sB, 790);
    expect(sL).toMatchObject({ biome: 'lava', boss: 'kazan', atSec: 870, loop: 0, startSec: 700 });
    expect(runStage(790 + 1.9, sL, 790)).toBe('calm'); // шипи — через 2 с після ведмедя
    expect(runStage(792, sL, 790)).toBe('after');
    const sG = nextSegment(sL, 900);
    expect(sG).toMatchObject({ biome: 'grass', boss: 'zombie', atSec: 900 + BALANCE.zombie.afterSec, loop: 0, startSec: 900 });
    const sP = nextSegment(sG, 1000); // Мрець загинув: трава далі без боса, портал за portal.afterSec
    expect(sP).toMatchObject({ biome: 'grass', boss: null, atSec: Infinity, loop: 0, portalAtSec: 1000 + BALANCE.portal.afterSec });
    expect(runStage(1e6, sP, 1000)).toBe('after'); // без боса бою немає
    const sH = hellSegment(sP, 1010);
    expect(sH).toMatchObject({ biome: 'hell', boss: 'plaksiy', atSec: 1010 + BALANCE.plaksiy.afterSec, loop: 0, startSec: 1010 });
    expect(runStage(1010 + BALANCE.plaksiy.afterSec, sH, 1010)).toBe('fight');
    const s3 = nextSegment(sH, 1190); // Плаксій загинув — печера наступного кола
    expect(s3).toMatchObject({ biome: 'cave', boss: 'spider', atSec: 1190 + B.atSec, loop: 1, startSec: 1190 });
    expect(nextSegment(s3, 1100)).toMatchObject({ boss: 'bear', loop: 1 });
  });

  test('режими перевірки', () => {
    expect(firstSegment('winter')).toMatchObject({ biome: 'winter', boss: null });
    expect(firstSegment('shkodko')).toMatchObject({ biome: 'winter', boss: 'shkodko', atSec: BALANCE.shkodko.debugAtSec });
    expect(firstSegment('spider').atSec).toBe(B.debugAtSec);
    expect(firstSegment('bamboo')).toMatchObject({ biome: 'bamboo', boss: null });
    expect(firstSegment('kolya')).toMatchObject({ biome: 'bamboo', boss: 'kolya', atSec: BALANCE.kolya.debugAtSec });
    expect(firstSegment('lava')).toMatchObject({ biome: 'lava', boss: null });
    expect(firstSegment('kazan')).toMatchObject({ biome: 'lava', boss: 'kazan', atSec: BALANCE.kazan.debugAtSec });
    expect(firstSegment('grass')).toMatchObject({ biome: 'grass', boss: null });
    expect(firstSegment('zombie')).toMatchObject({ biome: 'grass', boss: 'zombie', atSec: BALANCE.zombie.debugAtSec });
    expect(firstSegment('hell')).toMatchObject({ biome: 'hell', boss: null, atSec: Infinity });
    expect(firstSegment('plaksiy')).toMatchObject({ biome: 'hell', boss: 'plaksiy', atSec: BALANCE.plaksiy.debugAtSec });
    expect(firstSegment('portal')).toMatchObject({ biome: 'grass', boss: null, portalAtSec: BALANCE.portal.afterSec });
  });

  test('етап 11: ?loop=N — будь-який старт з кола N (перевірка контуру й посилень)', () => {
    expect(firstSegment('cave', 1)).toMatchObject({ biome: 'cave', loop: 1 });
    expect(firstSegment('kazan', 2)).toMatchObject({ boss: 'kazan', loop: 2 });
  });

  test('етапи: before → prep → fight, після смерті calm → after', () => {
    const s0 = firstSegment();
    expect(runStage(10, s0)).toBe('before');
    expect(runStage(B.atSec - B.prepSec - 0.1, s0)).toBe('before');
    expect(runStage(B.atSec - 0.1, s0)).toBe('prep');
    expect(runStage(B.atSec + 400, s0)).toBe('fight');
    expect(runStage(130 + B.calmSec - 0.1, nextSegment(s0, 130), 130)).toBe('calm');
    expect(runStage(B.atSec - B.prepSec, s0)).toBe('prep');
    expect(runStage(B.atSec, s0)).toBe('fight');
    const s1 = nextSegment(s0, 130);
    expect(runStage(130, s1, 130)).toBe('calm');
    expect(runStage(130 + B.calmSec, s1, 130)).toBe('after');
    expect(runStage(s1.atSec, s1, 130)).toBe('fight');
  });

  test('зима без боса ніколи не доходить до бою', () => {
    expect(runStage(1e6, firstSegment('winter'))).toBe('before');
  });

  test('етап 10: лічильник біомів', () => {
    expect(biomeIndex({ loop: 0, biome: 'cave' })).toBe(0);
    expect(biomeIndex({ loop: 0, biome: 'winter' })).toBe(1);
    expect(biomeIndex({ loop: 0, biome: 'bamboo' })).toBe(2);
    expect(biomeIndex({ loop: 0, biome: 'lava' })).toBe(3);
    expect(biomeIndex({ loop: 0, biome: 'grass' })).toBe(4);
    expect(biomeIndex({ loop: 0, biome: 'hell' })).toBe(5);
    expect(biomeIndex({ loop: 1, biome: 'cave' })).toBe(6); // біом 6: 6 біомів у колі
    expect(biomeIndex({ loop: 1, biome: 'winter' })).toBe(7);
  });

  test('етап 10: HP звичайних ворогів ×1,15 за біом, босів ×2 за коло (фідбек-8)', () => {
    expect(BALANCE.scaling.biomeHpMul).toBe(1.15);
    expect(BALANCE.scaling.bossHpMul).toBe(2);
    expect(enemyHp(4, 0)).toBe(4);
    expect(enemyHp(4, 2)).toBe(5);
    expect(enemyHp(1, 0)).toBe(1);
    expect(bossHp(55, 0)).toBe(55);
    expect(bossHp(55, 1)).toBe(110);
    expect(loopMul(1).speed).toBeCloseTo(1.08);
  });

  test('етап 10: властивості — з другого кола', () => {
    expect(enhanced(0)).toBe(false);
    expect(enhanced(1)).toBe(true);
  });
});
