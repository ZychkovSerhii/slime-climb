// Патч 2026-12-21, етап Г: аксесуари (окуляри) — купівля, вдягання, збереження і зсув під очі скіна.
import { describe, expect, test } from 'vitest';
import { BALANCE } from '../src/config/balance.js';
import { buyAccessory, emptyMeta, normalizeMeta, toggleAccessory, wornSprites } from '../src/systems/Meta.js';
import { ACC_SLOTS, ACCESSORY_EYES, accessoryOffset, hatLook } from '../src/systems/Accessories.js';
import { SPRITES } from '../src/art/sprites/index.js';

const rich = () => ({ ...emptyMeta(), steps: 2000 });

describe('аксесуари в мета-прогресі', () => {
  test('ціни: окуляри з фідбеку, ніс 500 і шарфи 300 з патча 2026-12-25', () => {
    const price = Object.fromEntries(BALANCE.meta.accessories.map((a) => [a.id, a.price]));
    expect(price).toEqual({ fashion: 500, nerd: 300, power: 500, fire: 500, clown: 500, scarfSlime: 300, scarfSnow: 300, scarfBolt: 300, fedora: 500, topHat: 500, cap: 500,
      phonesBlack: 300, phonesWhite: 300, phonesPink: 300, elfEars: 300 }); // патч 2026-12-26
  });
  test('новий гравець — без аксесуарів', () => {
    expect(emptyMeta().acc).toEqual({});
    expect(wornSprites(emptyMeta())).toEqual({});
  });
  test('купівля знімає Шаги і вдягає; вдруге — owned; бідному — poor', () => {
    const r = buyAccessory(rich(), 'nerd');
    expect(r.ok).toBe(true);
    expect(r.meta.steps).toBe(1700);
    expect(r.meta.acc).toEqual({ eyes: 'nerd' });
    expect(wornSprites(r.meta)).toEqual({ eyes: 'accNerd' });
    expect(buyAccessory(r.meta, 'nerd').reason).toBe('owned');
    expect(buyAccessory({ ...emptyMeta(), steps: 299 }, 'nerd').reason).toBe('poor');
    expect(buyAccessory(rich(), 'monocle').reason).toBe('unknown');
  });
  test('повторний тап знімає окуляри, некуплені не вдягаються', () => {
    const m = buyAccessory(rich(), 'fire').meta;
    expect(toggleAccessory(m, 'fire').acc).toEqual({});
    expect(toggleAccessory(toggleAccessory(m, 'fire'), 'fire').acc).toEqual({ eyes: 'fire' });
    expect(toggleAccessory(m, 'power')).toBe(m);
  });
  test('ніс, шарф, окуляри й капелюх носяться разом; з одного слота — лише одне', () => {
    let m = { ...emptyMeta(), steps: 9000 };
    for (const id of ['nerd', 'clown', 'scarfSnow', 'fedora']) m = buyAccessory(m, id).meta;
    expect(m.acc).toEqual({ eyes: 'nerd', nose: 'clown', scarf: 'scarfSnow', hat: 'fedora' });
    m = buyAccessory(m, 'topHat').meta;
    expect(m.acc.hat).toBe('topHat');
    m = toggleAccessory(m, 'clown');
    expect(m.acc).toEqual({ eyes: 'nerd', scarf: 'scarfSnow', hat: 'topHat' });
    expect(normalizeMeta(JSON.parse(JSON.stringify(m)))).toEqual(m);
  });
  test('патч 2026-12-26: навушники й вуха ельфа носяться разом з усім іншим', () => {
    let m = { ...emptyMeta(), steps: 9000 };
    for (const id of ['nerd', 'fedora', 'elfEars', 'phonesBlack', 'phonesPink']) m = buyAccessory(m, id).meta;
    expect(m.acc).toEqual({ eyes: 'nerd', hat: 'fedora', ears: 'elfEars', phones: 'phonesPink' });
  });
  test('слот кожного аксесуара відомий', () => {
    expect(BALANCE.meta.accessories.filter((a) => !ACC_SLOTS.includes(a.slot))).toEqual([]);
  });
  test('старе збереження: acc був одним id окулярів — лишаються вдягнутими', () => {
    expect(normalizeMeta({ ownedAcc: ['nerd'], acc: 'nerd' }).acc).toEqual({ eyes: 'nerd' });
  });
  test('збереження: чужий слот виправляється, некуплене знімається', () => {
    expect(normalizeMeta({ ownedAcc: ['clown'], acc: { hat: 'clown', eyes: 'nerd' } }).acc).toEqual({ nose: 'clown' });
  });
  test('збереження: сміття й чужі id відкидаються, старий стан без поля — без окулярів', () => {
    expect(normalizeMeta({ ownedAcc: ['nerd', 'x', 'nerd'], acc: 'nerd' })).toMatchObject({ ownedAcc: ['nerd'], acc: { eyes: 'nerd' } });
    expect(normalizeMeta({ ownedAcc: ['nerd'], acc: 'power' }).acc).toEqual({});
    expect(normalizeMeta({ owned: ['slime'] })).toMatchObject({ ownedAcc: [], acc: {} });
  });
  test('спрайт кожного аксесуара є', () => {
    const keys = new Set(SPRITES.map((s) => s.key));
    expect(BALANCE.meta.accessories.filter((a) => !keys.has(a.sprite))).toEqual([]);
  });
});

describe('окуляри сідають на очі', () => {
  test('є зсув для кожного скіна і кожної трансформації', () => {
    const forms = ['slimeSpider', 'slimeShkodko', 'slimeKolya', 'slimeKazan'];
    const keys = [...BALANCE.meta.skins.map((s) => s.sprite), ...forms];
    expect(keys.filter((k) => !ACCESSORY_EYES[k])).toEqual([]);
  });
  test('дзеркало: на правій стіні (flipX) зсув по x міняє знак, по y — ні', () => {
    const a = accessoryOffset('slime', 'idle1', false);
    const b = accessoryOffset('slime', 'idle1', true);
    expect(b.dx).toBe(-a.dx);
    expect(b.dy).toBe(a.dy);
  });
  test('у стрибку свій зсув; невідомий скін — як у слизака', () => {
    expect(accessoryOffset('slime', 'jump', false)).toMatchObject(ACCESSORY_EYES.slime.jump);
    expect(accessoryOffset('nope', 'idle2', false)).toEqual(accessoryOffset('slime', 'idle2', false));
  });
});

test('номер кадру Phaser = назва: 0 idle1, 1 idle2, 2 jump', () => {
  expect(accessoryOffset('slime', 2, false)).toEqual(accessoryOffset('slime', 'jump', false));
  expect(accessoryOffset('slime', 1, true)).toEqual(accessoryOffset('slime', 'idle2', true));
});

describe('капелюх-аксесуар і картка «Солом\'яний капелюх»', () => {
  test('без картки — вдягнутий на голові; з карткою — він літає, солом\'яного немає (патч 2026-12-26)', () => {
    expect(hatLook('accFedora', 0)).toEqual({ head: 'accFedora', flying: 'hat' });
    expect(hatLook('accFedora', 1)).toEqual({ head: null, flying: 'accFedora' });
  });
  test('без аксесуара — як було: солом\'яний літає, на голові нічого', () => {
    expect(hatLook(undefined, 2)).toEqual({ head: null, flying: 'hat' });
  });
});
