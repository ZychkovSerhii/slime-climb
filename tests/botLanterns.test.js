import { describe, expect, it } from 'vitest';
import { LANTERN_FLIGHT_S, LANTERN_NEAR_PX, lanternOnJumpPath, lanternThreats } from '../scripts/bot/lanterns.js';

const CFG = { blinkMs: 450, armPx: 60 };

const player = { x: 84, y: 896 };
const lantern = (o = {}) => ({ x: 130, y: 860, displayWidth: 36, displayHeight: 44, radius: 76, armedAt: null, ...o });
const of = (list, type) => list.find((o) => o.type === type);

describe('lanternThreats — тіло ліхтарика', () => {
  it('далекий ліхтарик без швидкості — не загроза', () => {
    expect(lanternThreats(lantern({ x: 600, y: 300 }), player, 0, CFG, 10)).toEqual([]);
  });
  it('поруч — нерухома перешкода (без швидкості: стояти безпечно, на шляху стрибка — ні)', () => {
    const b = of(lanternThreats(lantern(), player, 0, CFG, 10), 'lanternBody');
    expect(b).toBeTruthy();
    expect(b.body).toBeUndefined();
    expect([b.x, b.y, b.scrollsWithWorld, b.hitAs]).toEqual([130, 860, false, 'lantern']);
  });
  it('тіло зменшене на запас прогнозу: ліхтарик за 48 px під гравцем бота «не торкається», як і в грі', () => {
    const b = of(lanternThreats(lantern(), player, 0, CFG, 10), 'lanternBody');
    expect([b.displayWidth, b.displayHeight]).toEqual([16, 24]);
  });
  it('ще не зайнявся — вибуху немає', () => {
    expect(of(lanternThreats(lantern(), player, 0, CFG, 10), 'lanternBlast')).toBeUndefined();
  });
});

describe('lanternThreats — вибух б\'є лише в мить вибуху, а не весь час блимання', () => {
  const armed = lantern({ x: 100, y: 500, armedAt: 1000 });
  it('вікно — навколо armedAt + blinkMs, у секундах від зараз', () => {
    const b = of(lanternThreats(armed, player, 1200, CFG, 10), 'lanternBlast');
    expect(b.from).toBeCloseTo(0.25 - 0.05, 5);
    expect(b.to).toBeCloseTo(0.25 + 0.05, 5);
  });
  it('квадрат зі стороною 2×radius у точці ліхтарика, не їде зі світом', () => {
    const b = of(lanternThreats(armed, player, 1200, CFG, 10), 'lanternBlast');
    expect([b.x, b.y, b.displayWidth, b.displayHeight, b.scrollsWithWorld, b.hitAs]).toEqual([100, 500, 152, 152, false, 'lantern']);
    expect(b.src).toBe(armed);
  });
  it('вибух рахується й тоді, коли ліхтарик далі за near (посилений квадрат ширший)', () => {
    const far = lantern({ x: 600, y: 300, armedAt: 1000, radius: 76 * 1.3 });
    const list = lanternThreats(far, player, 1200, CFG, 10);
    expect(list.map((o) => o.type)).toEqual(['lanternBlast']);
    expect(list[0].displayWidth).toBeCloseTo(197.6, 5);
  });
  it('щойно зайнявся — вибух ще не зараз: стояти перший кадр безпечно', () => {
    expect(of(lanternThreats(armed, player, 1000, CFG, 10), 'lanternBlast').from).toBeGreaterThan(0.3);
  });
});

// A/B з нуля 2026-12-08: 4 удари ignored — бот стрибав через коридор і влітав у ліхтарик, що летів посередині, бо далі near
// ліхтарика «не було». Тепер далекий — рухома перешкода лише на час стрибка, і не ближче armPx до гравця, що стоїть.
describe('lanternThreats — далекий ліхтарик летить (сліпа зона)', () => {
  const v = (x, y) => ({ velocity: { x, y } });
  const flying = (o) => lantern({ x: 500, y: 896, body: v(-390, 0), ...o });
  it('далі за near — рухома перешкода з його швидкістю', () => {
    const f = of(lanternThreats(flying(), player, 0, CFG, 10), 'lanternFlight');
    expect(f).toBeTruthy();
    expect([f.x, f.y, f.body.velocity.x, f.body.velocity.y, f.hitAs, f.scrollsWithWorld]).toEqual([500, 896, -390, 0, 'lantern', false]);
    expect([f.displayWidth, f.displayHeight]).toEqual([16, 24]);
  });
  it('вікно — від зараз до кінця стрибка, далі ліхтарик доверне', () => {
    const f = of(lanternThreats(flying({ x: 800 }), player, 0, CFG, 10), 'lanternFlight');
    expect(f.from).toBe(0);
    expect(f.to).toBeCloseTo(LANTERN_FLIGHT_S, 5);
  });
  it('вікно скорочено: за ним ліхтарик не ближче armPx до гравця, що стоїть (він там зупиниться)', () => {
    const d = LANTERN_NEAR_PX + 10;
    const f = of(lanternThreats(flying({ x: player.x + d }), player, 0, CFG, 10), 'lanternFlight');
    expect(f.to).toBeCloseTo((d - CFG.armPx) / 390, 5);
    expect(f.to).toBeLessThan(LANTERN_FLIGHT_S);
  });
  it('поруч — нерухоме тіло, без польоту', () => {
    const list = lanternThreats(flying({ x: 130, y: 860 }), player, 0, CFG, 10);
    expect(list.map((o) => o.type)).toContain('lanternBody');
    expect(list.map((o) => o.type)).not.toContain('lanternFlight');
  });
  it('зайнявся — не летить (стоїть до вибуху), лише вибух', () => {
    const list = lanternThreats(flying({ armedAt: 0 }), player, 100, CFG, 10);
    expect(list.map((o) => o.type)).toEqual(['lanternBlast']);
  });
});

// A/B 2026-12-08 (picks-ab3, lantern-flight): 8 ударів inJump на відштовхуванні (k 0,04–0,06) — ліхтарик висить над ботом.
// Прогноз стрибка міряє раз на 0,05 с (~70 px шляху) — більше за ширину ліхтарика з слизаком, удар потрапляв між кроками.
describe('lanternOnJumpPath — нерухоме тіло на шляху стрибка, дрібними кроками', () => {
  // точна перевірка, як hitsAt із тілом, зменшеним на MARGIN: |dx| < 8 + 24 + 10, |dy| < 12 + 24 + 10
  const box = (o, x, y) => Math.abs(o.x - x) < 42 && Math.abs(o.y - y) < 46;
  const arc = (f) => [84 + 552 * f, 896 - 80 * Math.sin(Math.PI * f)];
  const body = { type: 'lanternBody', x: 110, y: 846 };
  it('ліхтарик над точкою відштовхування: кроки 0 і 1/8 його минають, дрібні — ловлять', () => {
    expect(box(body, ...arc(0))).toBe(false);
    expect(box(body, ...arc(1 / 8))).toBe(false);
    expect(lanternOnJumpPath([body], arc, 8, box)).toBe(true);
  });
  it('далеко від шляху — ні', () => {
    expect(lanternOnJumpPath([{ ...body, y: 600 }], arc, 8, box)).toBe(false);
  });
  it('лише нерухоме тіло: політ і вибух мають своє вікно часу — їх міряє звичайний прогноз', () => {
    expect(lanternOnJumpPath([{ ...body, type: 'lanternFlight' }, { ...body, type: 'lanternBlast' }], arc, 8, box)).toBe(false);
  });
});

// Бамбук seed 1–3 (lantern-fine): ліхтарик зависав над ботом і займався — стояти вибух, стрибати крізь тіло. Бот чекав,
// бо після вікна польоту ліхтарик зникав із прогнозу. Тепер бот знає, де ліхтарик стане і коли там вибухне, якщо стояти.
describe('lanternThreats — де ліхтарик зупиниться, якщо стояти', () => {
  const v = (x, y) => ({ velocity: { x, y } });
  // підлітає згори прямо над гравцем: d = 400, швидкість 390 вниз
  const above = (o) => lantern({ x: 84, y: 496, body: v(0, 390), ...o });
  const ta = (400 - 60) / 390;
  it('стане на armPx від гравця з боку підльоту, нерухомим тілом від ta і далі', () => {
    const st = of(lanternThreats(above(), player, 0, CFG, 10), 'lanternStop');
    expect([st.x, st.y]).toEqual([84, 896 - 60]);
    expect(st.from).toBeCloseTo(ta, 5);
    expect(st.to).toBe(Infinity);
    expect([st.displayWidth, st.displayHeight, st.hitAs, st.body]).toEqual([16, 24, 'lantern', undefined]);
  });
  it('там вибухне через blinkMs після зупинки — квадрат 2×radius, вікно ширше (час прильоту неточний)', () => {
    const b = of(lanternThreats(above(), player, 0, CFG, 10), 'lanternSoon');
    expect([b.x, b.y, b.displayWidth, b.hitAs]).toEqual([84, 836, 152, 'lantern']);
    expect(b.from).toBeCloseTo(ta + 0.45 - 0.1, 5);
    expect(b.to).toBeCloseTo(ta + 0.45 + 0.1, 5);
  });
  it('уже поруч і ще летить — прогноз теж є (зупинка майже зараз)', () => {
    const list = lanternThreats(above({ y: 896 - 100 }), player, 0, CFG, 10);
    expect(of(list, 'lanternStop').from).toBeCloseTo(40 / 390, 5);
    expect(of(list, 'lanternSoon')).toBeTruthy();
  });
  it('зайнявся — прогнозу немає, є справжній вибух', () => {
    const list = lanternThreats(above({ armedAt: 0 }), player, 100, CFG, 10);
    expect(list.map((o) => o.type)).toEqual(['lanternBlast']);
  });
  it('без швидкості — прогнозу немає', () => {
    expect(of(lanternThreats(lantern(), player, 0, CFG, 10), 'lanternStop')).toBeUndefined();
  });
});
