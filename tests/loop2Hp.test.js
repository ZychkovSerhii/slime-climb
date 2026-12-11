// Фідбек-17, етап 3: HP 2-го кола за таблицею користувача (config/balanceLoop2.js), не менше формули.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, test } from 'vitest';
import { BALANCE } from '../src/config/balance.js';
import { auraHp, bossHp, bossPartHp, enemyHp } from '../src/systems/Cycle.js';
import { defaultTuning, setTuning } from '../src/systems/Tuning.js';

const T = BALANCE.loop2Hp;
const E = BALANCE.enemies;
const BOSSES = ['boss', 'bear', 'shkodko', 'kolya', 'lavaBear', 'kazan', 'zombie', 'plaksiy'];
const VARIANT_BIOMES = ['winter', 'bamboo', 'lava', 'grass', 'hell'];
const VARIANT_TYPES = ['bat', 'lion', 'ball'];
const cap = (s) => s[0].toUpperCase() + s.slice(1);
// біомні варіанти: BALANCE.<біом>.<тип> з власним hp → ключ <біом><Тип> (SpawnDirector.biomeSkin, Bat)
const VARIANTS = VARIANT_BIOMES.flatMap((b) => VARIANT_TYPES.filter((t) => BALANCE[b]?.[t]?.hp !== undefined).map((t) => `${b}${cap(t)}`));
// ключі таблиці, що не є окремим ворогом: частка HP павука вершника (Grass.riderSpiderDead)
const NOT_ENEMY = ['riderSpider'];
// вороги, яких немає в таблиці (свідомо лишаються на формулі ×1,15^біом / ×2^коло):
const NO_TABLE = {
  santa: 'Санта — бонусна ціль з подарунками, не бій',
  bearAura: 'аура ведмедя (білого й вулканічного) — ×aura.loopMul за коло: Cycle.auraHp (не за таблицею боса)',
  bomb: 'бомба Шкодька (GiftBomb) — не ціль',
  kolyaPart: 'уламок Колі — HP задає сам бос при поділі',
  zombieHen: 'курка Мерця — росте разом з Мерцем: Cycle.bossPartHp, частка 1-го кола',
};

describe('таблиця HP 2-го кола', () => {
  afterEach(() => setTuning(defaultTuning()));

  test('числа з плану', () => {
    expect(enemyHp(4, 6, 'lion')).toBe(75);
    expect(enemyHp(30, 10, 'hairySpider')).toBe(121); // формула 121 > таблиця 100: слабшим не робимо
    expect(bossHp(60, 1, 'boss')).toBe(2100);
    expect(enemyHp(1, 6, 'smallSpider')).toBe(15);
  });

  test('3-тє коло: боси ×2, решта ×1,15^6 від таблиці', () => {
    expect(bossHp(60, 2, 'boss')).toBe(4200);
    expect(enemyHp(4, 12, 'lion')).toBe(Math.round(75 * 1.15 ** 6));
    expect(bossHp(BALANCE.plaksiy.hp, 3, 'plaksiy')).toBe(Math.max(4000 * 4, BALANCE.plaksiy.hp * 8));
  });

  test('1-ше коло — як раніше (знімок)', () => {
    expect(enemyHp(4, 0, 'lion')).toBe(4);
    expect(enemyHp(1, 0, 'bat')).toBe(1);
    expect(enemyHp(5, 1, 'winterBat')).toBe(6);
    expect(enemyHp(18, 2, 'bambooLion')).toBe(24);
    expect(enemyHp(45, 3, 'lavaBall')).toBe(68);
    expect(enemyHp(60, 4, 'puffball')).toBe(105);
    expect(enemyHp(45, 5, 'pigZombie')).toBe(91);
    expect(bossHp(60, 0, 'boss')).toBe(60);
    expect(bossHp(BALANCE.plaksiy.hp, 0, 'plaksiy')).toBe(1800);
  });

  test('без ключа або ключ поза таблицею — формула', () => {
    expect(enemyHp(4, 6)).toBe(Math.round(4 * 1.15 ** 6));
    expect(enemyHp(4, 6, 'constructor')).toBe(Math.round(4 * 1.15 ** 6)); // не ключ прототипу
  });

  test('курка Мерця тримає частку 1-го кола; коло 0 без змін', () => {
    const Z = BALANCE.zombie;
    expect(bossPartHp(Z.hen.hp, 0, Z.hp, 'zombie', 'zombie')).toBe(bossHp(Z.hen.hp, 0, 'zombie'));
    for (const L of [1, 2]) {
      // та сама частка від боса, що й на колі 0 (±1 HP округлення)
      const part = bossPartHp(Z.hen.hp, L, Z.hp, 'zombie', 'zombie');
      expect(Math.abs(part - (Z.hen.hp / Z.hp) * bossHp(Z.hp, L, 'zombie')), `коло ${L}`).toBeLessThanOrEqual(1);
    }
    expect(bossPartHp(Z.hen.hp, 1, Z.hp, 'zombie', 'zombie')).toBe(Math.round((Z.hen.hp * 3800) / Z.hp));
  });

  test('аура ведмедів: коло 0 без змін, з кола 1 — ×loopMul за коло (не за таблицею боса)', () => {
    const BB = BALANCE.bearBoss.aura;
    const LB = BALANCE.lavaBear.aura;
    expect(BB.loopMul).toBe(3);
    expect(LB.loopMul).toBe(1.25);
    // коло 0 — як було: enemyHp(aura.hp, біом), білий — зима (1), Вулканічний — лава (3)
    expect(auraHp(BB, 1, 0)).toBe(enemyHp(BB.hp, 1));
    expect(auraHp(BB, 1, 0)).toBe(55);
    expect(auraHp(LB, 3, 0)).toBe(enemyHp(LB.hp, 3));
    expect(auraHp(LB, 3, 0)).toBe(137);
    // коло 1: round(55,2 × 3), не 828 за таблицею
    expect(auraHp(BB, 1, 1)).toBe(Math.round(BB.hp * 1.15 * 3));
    expect(auraHp(BB, 1, 1)).toBe(166);
    expect(auraHp(LB, 3, 1)).toBe(Math.round(LB.hp * 1.15 ** 3 * 1.25));
    expect(auraHp(LB, 3, 1)).toBe(171);
    expect(auraHp(BB, 1, 2)).toBe(Math.round(BB.hp * 1.15 * 9));
  });

  test('«Складність» множить і таблицю', () => {
    setTuning({ ...defaultTuning(), enemyHp: 2, spider: 1.5 });
    expect(enemyHp(4, 6, 'lion')).toBe(150);
    expect(bossHp(60, 1, 'boss')).toBe(3150);
  });

  test('частка павука вершника в таблиці — та сама, що в бою (riderSpiderDead рахує частку)', () => {
    expect(T.riderSpider / T.rider).toBeCloseTo(E.rider.spiderHp / E.rider.hp, 9);
  });

  test('кожен ключ таблиці — справжній ворог, бос чи біомний варіант', () => {
    const known = new Set([...Object.keys(E), ...BOSSES, ...VARIANTS, ...NOT_ENEMY]);
    expect(Object.keys(T).filter((k) => !known.has(k))).toEqual([]);
  });

  test('кожен ворог гри має ключ у таблиці (або явний виняток)', () => {
    const all = [...Object.keys(E), ...BOSSES, ...VARIANTS];
    expect(all.filter((k) => !(k in T) && !(k in NO_TABLE))).toEqual([]);
  });

  test('сутності: кожен тип ворога з super(..., \'тип\') — у таблиці або у винятках', () => {
    // страховка на нового ворога, якого не додали в BALANCE.enemies: тип — останній рядок-літерал виклику super у
    // класах-нащадках Enemy (типи, які не літерал, — боси й варіанти — перевірено вище)
    const dir = join(import.meta.dirname, '..', 'src', 'entities');
    const src = Object.fromEntries(readdirSync(dir).filter((f) => f.endsWith('.js')).map((f) => [f.slice(0, -3), readFileSync(join(dir, f), 'utf8')]));
    const parent = Object.fromEntries(Object.entries(src).map(([n, s]) => [n, s.match(/class \w+ extends (\w+)/)?.[1]]));
    const isEnemy = (n) => n === 'Enemy' || (parent[n] && parent[n] !== n && isEnemy(parent[n]));
    const types = Object.keys(src).filter((n) => n !== 'Enemy' && isEnemy(n)).flatMap((n) => {
      const call = src[n].match(/super\(scene,([^;]*)\);/)?.[1] ?? '';
      const lits = [...call.matchAll(/'(\w+)'/g)].map((m) => m[1]);
      return /'\w+'\s*\)?\s*$/.test(call) ? [lits.at(-1)] : [];
    });
    expect(types.length).toBeGreaterThan(20);
    const bossTypes = new Set([...BOSSES, 'kolyaPart']);
    expect(types.filter((t) => !(t in T) && !(t in NO_TABLE) && !bossTypes.has(t))).toEqual([]);
  });

  test('біомні варіанти (кажан, левиця, куля) передають свій ключ у setBaseHp', () => {
    const read = (p) => readFileSync(join(import.meta.dirname, '..', 'src', p), 'utf8');
    for (const f of ['Bat', 'Lion', 'Snowball']) {
      expect(read(`entities/${f}.js`), f).toMatch(/setBaseHp\([^,()]+,\s*[\w.]+\)/);
    }
    expect(read('game/SpawnDirector.js')).toMatch(/baseHp: b\.hp, hpKey:/);
    // курка Мерця — не Мрець: без свого ключа взяла б 3800 з таблиці
    // курка Мерця — частка від Мерця (Cycle.bossPartHp); аура ведмедя — Cycle.auraHp
    expect(read('entities/ZombieBoss.js')).toMatch(/bossPartHp\(Z\.hen\.hp, [^;]*'zombie'/);
    expect(read('entities/BearAura.js')).toMatch(/auraHp\(/);
  });

  test('рій: SpiderBoss і Swarm передають номер кола (інакше на 2-му колі рій мовчки 12/18)', () => {
    const read = (p) => readFileSync(join(import.meta.dirname, '..', 'src', p), 'utf8');
    expect(read('entities/SpiderBoss.js')).toMatch(/swarmStart\(this\.scene\.loop/);
    expect(read('entities/Swarm.js')).toMatch(/nextSwarmSize\(this\.survivors, scene\.loop/);
  });

  test('кожен виклик enemyHp/bossHp у сутностях передає ключ або тип', () => {
    const dir = join(import.meta.dirname, '..', 'src', 'entities');
    const calls = readdirSync(dir).filter((f) => f.endsWith('.js'))
      .flatMap((f) => [...readFileSync(join(dir, f), 'utf8').matchAll(/\b(enemyHp|bossHp)\(([^()]*(?:\([^()]*\)[^()]*)*)\)/g)].map((m) => `${f}: ${m[0]}`));
    expect(calls.length).toBeGreaterThan(0);
    // enemyHp(база, біом, ключ) і bossHp(база, коло, тип[, ключ]) — щонайменше 3 аргументи
    const bad = calls.filter((c) => c.slice(c.indexOf('(') + 1, -1).split(',').length < 3);
    expect(bad).toEqual([]);
  });
});
