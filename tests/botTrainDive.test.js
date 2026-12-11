import { expect, test } from 'vitest';
import { BALANCE } from '../src/config/balance.js';
import { trainDiveWindows } from '../scripts/bot/trainDive.js';

// пірнання: униз до bottomD (висота гравця), вбік horiz px, угору паралельною смугою; потяг length px, швидкість v.
// Фідбек-17: поки паровоз на ділянці [startD, endD), увесь потяг їде v × diveSpeedMul.
const WARN = BALANCE.shkodko.train.snake.warnPx;
const dive = { side: 'right', startD: 1000, bottomD: 1600, endD: 2300 };
const base = { dives: [dive], horiz: 100, length: 1500, speed: 300, near: 80, warnPx: WARN };
const V = 300;
const VD = V * BALANCE.shkodko.train.diveSpeedMul;

test('стрілки ще немає (паровоз далі за warnPx до пірнання) — вікна немає', () => {
  expect(trainDiveWindows({ ...base, headD: 1000 - WARN - 1 })).toEqual([]);
});

test('стрілка є — стіна небезпечна від приходу паровоза на висоту гравця до проходу хвоста', () => {
  const [w] = trainDiveWindows({ ...base, headD: 400 });
  expect(w.side).toBe('right');
  // голова за near до низу: до startD — V, далі — VD
  expect(w.from).toBeCloseTo((1000 - 400) / V + (1600 - 80 - 1000) / VD);
  // хвіст піднявся на near над гравцем ⇔ голова на leave + length = 3280: на пірнанні VD, після endD — V
  expect(w.to).toBeCloseTo((1000 - 400) / V + (2300 - 1000) / VD + (1600 + 100 + 80 + 1500 - 2300) / V);
});

test('паровоз уже внизу — вікно триває (from < 0), поки хвіст не пройде', () => {
  const [w] = trainDiveWindows({ ...base, headD: 1700 });
  expect(w.from).toBeLessThan(0);
  expect(w.to).toBeCloseTo((2300 - 1700) / VD + (1600 + 100 + 80 + 1500 - 2300) / V);
});

test('хвіст пройшов — вікна немає', () => {
  expect(trainDiveWindows({ ...base, headD: 1600 + 100 + 80 + 1500 + 1 })).toEqual([]);
});
