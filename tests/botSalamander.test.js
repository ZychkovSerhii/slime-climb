import { describe, expect, it } from 'vitest';
import { salamanderThreat } from '../scripts/bot/salamander.js';

const TL = { emergeMs: 600, warnMs: 700, breathMs: 300, breaths: 1, gapMs: 0 };
const CFG = { landGraceMs: 300 };
const wallX = (side) => (side === 'left' ? 84 : 636);
const player = { baseY: 896, wallX };
const sal = (o = {}) => ({ salamander: true, active: true, side: 'right', state: 'warn', nextAt: 1500, tl: TL, breathsLeft: 1, ...o });

describe('salamanderThreat — струмінь вертикальний, уздовж стіни саламандри (фідбек-9)', () => {
  it('стовп на стіні саламандри, не смуга через коридор: друга стіна безпечна', () => {
    const t = salamanderThreat(sal(), player, 1000, CFG);
    expect(t.x).toBe(636);
    expect(t.displayWidth).toBeLessThan(100);
    expect(t.displayHeight).toBeGreaterThanOrEqual(2000);
    expect([t.y, t.scrollsWithWorld, t.hitAs, t.type]).toEqual([896, false, 'salamander', 'beam']);
  });
  it('ліва саламандра — стовп на лівій стіні', () => {
    expect(salamanderThreat(sal({ side: 'left' }), player, 1000, CFG).x).toBe(84);
  });
  it('попередження: вікно від кінця лінії до кінця видиху + пільга приземлення', () => {
    const t = salamanderThreat(sal(), player, 1000, CFG);
    expect(t.from).toBeCloseTo(0.5, 5);
    expect(t.to).toBeCloseTo(0.5 + 0.3 + 0.3 + 0.1, 5);
  });
  it('поява: людина бачить саламандру ще до лінії — вікно починається після warnMs', () => {
    const t = salamanderThreat(sal({ state: 'emerge', nextAt: 1200 }), player, 1000, CFG);
    expect(t.from).toBeCloseTo(0.2 + 0.7, 5);
  });
  it('видих — б\'є вже зараз', () => {
    expect(salamanderThreat(sal({ state: 'breath', nextAt: 1100 }), player, 1000, CFG).from).toBe(0);
  });
  it('сховалась — не загроза', () => {
    expect(salamanderThreat(sal({ state: 'hide' }), player, 1000, CFG)).toBeNull();
    expect(salamanderThreat(sal({ state: 'gone' }), player, 1000, CFG)).toBeNull();
  });
});
