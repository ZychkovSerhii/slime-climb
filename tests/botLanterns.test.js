import { describe, expect, it } from 'vitest';
import { LANTERN_NEAR_PX, lanternThreats } from '../scripts/bot/lanterns.js';

const player = { x: 84, y: 896 };
const lantern = (o = {}) => ({ x: 130, y: 860, displayWidth: 36, displayHeight: 44, radius: 76, armedAt: null, ...o });
const of = (list, type) => list.find((o) => o.type === type);

describe('lanternThreats — тіло ліхтарика', () => {
  it('далекий ліхтарик (летить за гравцем, повернеться за стрибком) — не загроза', () => {
    expect(lanternThreats(lantern({ x: 600, y: 300 }), player, 0, 450, 10)).toEqual([]);
    expect(lanternThreats(lantern({ x: player.x + LANTERN_NEAR_PX + 1, y: player.y }), player, 0, 450, 10)).toEqual([]);
  });
  it('поруч — нерухома перешкода (без швидкості: стояти безпечно, на шляху стрибка — ні)', () => {
    const b = of(lanternThreats(lantern(), player, 0, 450, 10), 'lanternBody');
    expect(b).toBeTruthy();
    expect(b.body).toBeUndefined();
    expect([b.x, b.y, b.scrollsWithWorld, b.hitAs]).toEqual([130, 860, false, 'lantern']);
  });
  it('тіло зменшене на запас прогнозу: ліхтарик за 48 px під гравцем бота «не торкається», як і в грі', () => {
    const b = of(lanternThreats(lantern(), player, 0, 450, 10), 'lanternBody');
    expect([b.displayWidth, b.displayHeight]).toEqual([16, 24]);
  });
  it('ще не зайнявся — вибуху немає', () => {
    expect(of(lanternThreats(lantern(), player, 0, 450, 10), 'lanternBlast')).toBeUndefined();
  });
});

describe('lanternThreats — вибух б\'є лише в мить вибуху, а не весь час блимання', () => {
  const armed = lantern({ x: 100, y: 500, armedAt: 1000 });
  it('вікно — навколо armedAt + blinkMs, у секундах від зараз', () => {
    const b = of(lanternThreats(armed, player, 1200, 450, 10), 'lanternBlast');
    expect(b.from).toBeCloseTo(0.25 - 0.05, 5);
    expect(b.to).toBeCloseTo(0.25 + 0.05, 5);
  });
  it('квадрат зі стороною 2×radius у точці ліхтарика, не їде зі світом', () => {
    const b = of(lanternThreats(armed, player, 1200, 450, 10), 'lanternBlast');
    expect([b.x, b.y, b.displayWidth, b.displayHeight, b.scrollsWithWorld, b.hitAs]).toEqual([100, 500, 152, 152, false, 'lantern']);
    expect(b.src).toBe(armed);
  });
  it('вибух рахується й тоді, коли ліхтарик далі за near (посилений квадрат ширший)', () => {
    const far = lantern({ x: 600, y: 300, armedAt: 1000, radius: 76 * 1.3 });
    const list = lanternThreats(far, player, 1200, 450, 10);
    expect(list.map((o) => o.type)).toEqual(['lanternBlast']);
    expect(list[0].displayWidth).toBeCloseTo(197.6, 5);
  });
  it('щойно зайнявся — вибух ще не зараз: стояти перший кадр безпечно', () => {
    expect(of(lanternThreats(armed, player, 1000, 450, 10), 'lanternBlast').from).toBeGreaterThan(0.3);
  });
});
