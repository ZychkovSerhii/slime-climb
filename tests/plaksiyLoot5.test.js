import { describe, expect, test } from 'vitest';
import { BALANCE } from '../src/config/balance.js';
import { crownAngles, hankyActive, hankyMul, mercyFinishes, mercyMul, tearTargets, PLAKSIY_LOOT_IDS } from '../src/systems/PlaksiyLoot.js';
import { cardText } from '../src/systems/CardText.js';

const K = BALANCE.plaksiyLoot;
const foe = (x, hp = 10, extra = {}) => ({ x, y: 100, hp, maxHp: 10, active: true, ...extra });

describe('трофеї-5: Плаксій', () => {
  test('п\'ять карток, числа в BALANCE', () => {
    expect(PLAKSIY_LOOT_IDS).toEqual(['tearfall', 'crown', 'mercy', 'pity', 'hanky']);
    expect(K.tearfall.count).toBe(5);
    expect(K.crown.count).toBe(8);
  });

  test('сльозопад: бос першою ціллю, решта за rand, без мертвих; цілей менше за count — по колу', () => {
    const boss = foe(50, 10, { isBoss: true });
    const a = foe(10);
    const b = foe(20);
    const dead = foe(30, 0);
    const t = tearTargets([a, dead, b, boss], 4, () => 0);
    expect(t).toHaveLength(4);
    expect(t[0]).toBe(boss);
    expect(t).not.toContain(dead);
    expect(new Set(t.slice(0, 3)).size).toBe(3); // спершу кожен різний
    expect(t[3]).toBe(boss); // далі по колу
  });

  test('сльозопад: без цілей — порожньо; rand вибирає різне', () => {
    expect(tearTargets([], 5, () => 0)).toEqual([]);
    const xs = [foe(1), foe(2), foe(3)];
    expect(tearTargets(xs, 1, () => 0)[0]).toBe(xs[0]);
    expect(tearTargets(xs, 1, () => 0.99)[0]).toBe(xs[2]);
  });

  test('корона: кути рівномірно по колу', () => {
    const a = crownAngles(8);
    expect(a).toHaveLength(8);
    expect(a[1] - a[0]).toBeCloseTo(Math.PI / 4);
    expect(a[0]).toBe(0);
    expect(crownAngles(4, 0.5)[0]).toBe(0.5);
  });

  test('милосердя: звичайний < 15%, бос < 4%; мертві й без maxHp — ні', () => {
    expect(mercyFinishes(foe(0, 1), K.mercy)).toBe(true); // 10%
    expect(mercyFinishes(foe(0, 1.5), K.mercy)).toBe(false); // рівно 15%
    expect(mercyFinishes(foe(0, 5), K.mercy)).toBe(false);
    expect(mercyFinishes(foe(0, 0.3, { isBoss: true }), K.mercy)).toBe(true); // 3%
    expect(mercyFinishes(foe(0, 1, { isBoss: true }), K.mercy)).toBe(false); // 10% для боса — рано
    expect(mercyFinishes(foe(0, 0), K.mercy)).toBe(false);
    expect(mercyFinishes({ hp: 1, active: true }, K.mercy)).toBe(false);
    expect(mercyFinishes(foe(0, 1, { active: false }), K.mercy)).toBe(false);
    expect(mercyFinishes(foe(0, 1, { invulnerable: true }), K.mercy)).toBe(false);
  });

  test('милосердя: множник гарантовано вбиває, коли лишилось би менше порога; інакше baseMul', () => {
    const kills = (e, dmg, m) => e.hp - dmg * m <= 0;
    const e = foe(0, 10); // maxHp 10, поріг 1,5 HP
    expect(mercyMul(e, 9, 1, K.mercy)).toBeGreaterThan(1); // лишилось би 1 (10%)
    expect(kills(e, 9, mercyMul(e, 9, 1, K.mercy))).toBe(true);
    expect(mercyMul(e, 5, 1, K.mercy)).toBe(1); // лишилось би 5
    expect(mercyMul(e, 8.5, 1, K.mercy)).toBe(1); // рівно 15% — ще не добиваємо
    expect(kills(e, 8, mercyMul(e, 8, 1.25, K.mercy))).toBe(true); // хусточка вже знімає 10 — baseMul лишається
    expect(mercyMul(e, 8, 1.25, K.mercy)).toBe(1.25);
    expect(mercyMul(e, 0, 1, K.mercy)).toBe(1);
    const boss = foe(0, 10, { isBoss: true }); // поріг бою 0,4 HP
    expect(mercyMul(boss, 9.7, 1, K.mercy)).toBeGreaterThan(1);
    expect(mercyMul(boss, 9, 1, K.mercy)).toBe(1); // лишилось 10% — для боса рано
    // бос на «підлозі» фази: damage вже обрізано до hp - підлога, тож лишок ≥ 30% — поріг 4% фазу не проскакує
    const phased = { x: 0, y: 0, hp: 10, maxHp: 10, active: true, isBoss: true };
    const allowed = phased.hp - 0.3 * phased.maxHp;
    expect(mercyMul(phased, allowed, 1, K.mercy)).toBe(1);
    expect(mercyMul(foe(0, 1, { invulnerable: true }), 0.5, 1, K.mercy)).toBe(1);
  });

  test('патч 2026-12-21: хусточка на останніх двох життях; кожух — ще одне життя', () => {
    expect(K.hanky.lastLives).toBe(2);
    expect(hankyActive(1, false)).toBe(true);
    expect(hankyActive(2, false)).toBe(true);
    expect(hankyActive(1, true)).toBe(true);
    expect(hankyActive(2, true)).toBe(false);
    expect(hankyActive(3, false)).toBe(false);
    expect(hankyActive(0, false)).toBe(false);
    // патч 2026-12-26: 2 життя ×1,25, останнє ×1,5; кожух — ще одне життя
    expect([1, 2, 3].map((n) => hankyMul(n, false))).toEqual([1.5, 1.25, 1]);
    expect([1, 2].map((n) => hankyMul(n, true))).toEqual([1.25, 1]);
  });

  test('вдячність: xpMul з балансу', () => {
    expect(K.pity.xpMul).toBe(1.15);
    expect(K.hanky.damageMul).toBe(1.25);
  });

  test('тексти карток є й вкладаються в рядки', () => {
    for (const id of PLAKSIY_LOOT_IDS) {
      const t = cardText(`loot:${id}`);
      expect(t?.title).toBeTruthy();
      for (const line of t.desc.split('\n')) expect(line.length).toBeLessThanOrEqual(42);
    }
  });
});
