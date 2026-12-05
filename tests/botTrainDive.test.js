import { expect, test } from 'vitest';
import { trainDiveWindows } from '../scripts/bot/trainDive.js';

// пірнання: униз до bottomD (висота гравця), вбік horiz px, угору паралельною смугою; потяг length px, швидкість v
const dive = { side: 'right', startD: 1000, bottomD: 1600, endD: 2300 };
const base = { dives: [dive], horiz: 100, length: 1500, speed: 300, near: 80, warnPx: 975 };

test('стрілки ще немає (паровоз далі за warnPx до пірнання) — вікна немає', () => {
  expect(trainDiveWindows({ ...base, headD: 1000 - 975 - 1 })).toEqual([]);
});

test('стрілка є — стіна небезпечна від приходу паровоза на висоту гравця до проходу хвоста', () => {
  const [w] = trainDiveWindows({ ...base, headD: 400 });
  expect(w.side).toBe('right');
  expect(w.from).toBeCloseTo((1600 - 80 - 400) / 300); // голова за near до низу
  expect(w.to).toBeCloseTo((1600 + 100 + 80 - (400 - 1500)) / 300); // хвіст піднявся на near над гравцем
});

test('паровоз уже внизу — вікно триває (from < 0), поки хвіст не пройде', () => {
  const [w] = trainDiveWindows({ ...base, headD: 1700 });
  expect(w.from).toBeLessThan(0);
  expect(w.to).toBeCloseTo((1600 + 100 + 80 - (1700 - 1500)) / 300);
});

test('хвіст пройшов — вікна немає', () => {
  expect(trainDiveWindows({ ...base, headD: 1600 + 100 + 80 + 1500 + 1 })).toEqual([]);
});
