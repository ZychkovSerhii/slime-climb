// Рука Мерця-Велетня для удару по стіні (патч 2026-12-26b: замість смугастого прямокутника, «бамбукової дошки»).
// Передпліччя в рваному рукаві згори, тил долоні з кісточками, чотири розчепірені пальці й великий палець ліворуч.
// Сітка рахується кодом: кожна частина — «ковбаска» (відрізок із радіусом), її опуклість дає світло зліва згори.
// Кадри: air (пальці разом, летить униз), slam (розчепірені, притиснуті до стіни). Малює entities/ZombieHand.js.
import { EMPTY, outline } from '../grid.js';

const W = 48;
const H = 80;

/** Частини: [x1, y1, r1, x2, y2, r2]. Пізніші лежать поверх. */
const ARM = [[25, 4, 9.5, 24, 22, 8.5], [24, 22, 8.5, 24, 34, 6.5]];
const PALM = [[17, 44, 6.5, 19, 55, 5.5], [31, 44, 6.5, 30, 55, 5.5], [24, 37, 7.5, 24, 53, 8]];
const FINGERS = {
  air: { thumb: [[14, 44, 4.4, 9, 53, 3.8], [9, 53, 3.8, 10, 61, 3]], tips: [[15, 57, 16, 74], [21, 58, 21.5, 77], [27, 58, 27, 76], [33, 56, 32, 72]] },
  slam: { thumb: [[14, 44, 4.6, 6.5, 50, 3.9], [6.5, 50, 3.9, 3.5, 57, 3.1]], tips: [[15, 56, 9, 73], [21, 58, 19, 77], [27, 58, 29.5, 77], [33, 55, 40, 71]] },
};

/** Опуклість частини в точці: { z — висота, nx, ny — нахил } або null, якщо точка поза нею. */
function bulge([x1, y1, r1, x2, y2, r2], x, y) {
  const [dx, dy] = [x2 - x1, y2 - y1];
  const t = Math.min(Math.max(((x - x1) * dx + (y - y1) * dy) / (dx * dx + dy * dy), 0), 1);
  const r = r1 + (r2 - r1) * t;
  const [ox, oy] = [x - x1 - dx * t, y - y1 - dy * t];
  const d = Math.hypot(ox, oy);
  return d > r ? null : { z: Math.sqrt(r * r - d * d), nx: ox / r, ny: oy / r };
}

function hand(pose) {
  const F = FINGERS[pose];
  // палець — дві фаланги з трохи товстішим суглобом посередині
  const finger = ([x1, y1, x2, y2]) => {
    const [mx, my] = [(x1 + x2) / 2, (y1 + y2) / 2 - 1];
    return [[x1, y1, 3.5, mx, my, 3.4], [mx, my, 3.4, x2, y2 - 2, 2.7]];
  };
  const parts = [ARM, ...F.tips.map(finger), F.thumb, PALM];
  const g = Array.from({ length: H }, () => Array(W).fill(EMPTY));
  const owner = g.map((row) => row.map(() => -1));
  const put = (x, y, ch) => { if (g[Math.round(y)]?.[Math.round(x)] !== undefined && g[Math.round(y)][Math.round(x)] !== EMPTY) g[Math.round(y)][Math.round(x)] = ch; };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    parts.forEach((part, i) => {
      const b = part.map((p) => bulge(p, x + 0.5, y + 0.5)).filter(Boolean).sort((p, q) => q.z - p.z)[0];
      if (!b) return;
      const light = -0.62 * b.nx - 0.5 * b.ny + 0.35 * Math.sqrt(Math.max(1 - b.nx ** 2 - b.ny ** 2, 0));
      g[y][x] = light > 0.62 ? 'b' : light > 0.12 ? 'c' : light > -0.3 ? 'C' : 'D';
      owner[y][x] = i;
    });
  }
  // темний шов там, де одна частина заходить за іншу: пальці читаються окремо
  for (let y = 0; y < H; y++) for (let x = 0; x < W - 1; x++) {
    const [a, b] = [owner[y][x], owner[y][x + 1]];
    if (a !== b && a > 0 && b > 0 && y > 56) g[y][x] = 'k';
  }
  F.tips.forEach(([x1, y1, x2, y2], i) => {
    // кісточка: світлий горбик і тінь під ним; далі зморшка на суглобі й ніготь
    for (let d = -1; d <= 1; d++) put(x1 + d - 0.5, y1 - 4, 'b');
    for (let d = -2; d <= 2; d++) put(x1 + d - 0.5, y1 - 1.5 + Math.abs(d) * 0.4, 'D');
    const [mx, my] = [(x1 + x2) / 2 - 0.5, (y1 + y2) / 2];
    for (let d = -2; d <= 1; d++) put(mx + d, my, 'D');
    for (let dy = 0; dy < 3; dy++) for (let d = -1; d <= 1; d++) put(x2 + d - 0.5, y2 - 3 + dy, dy === 2 ? 'N' : 'n');
    // сухожилля від кісточки до зап'ястка
    for (let k = 2; k < 8; k++) put(x1 + (24 - x1) * (k / 16) - 0.5, y1 - 4 - k, i % 2 ? 'C' : 'D');
  });
  const [, , , tx, ty] = F.thumb[1];
  for (let dy = 0; dy < 2; dy++) for (let d = -1; d <= 0; d++) put(tx + d - 0.5, ty + dy, 'n');
  // шов через тил долоні й синець
  for (let k = 0; k < 9; k++) {
    put(27 + k * 0.8, 38 + k, 'k');
    if (k % 3 === 1) for (const d of [-1, 1]) put(27 + k * 0.8 + d, 38 + k - d, 'k');
  }
  for (const [x, y] of [[17, 46], [18, 46], [17, 47], [18, 47], [19, 47], [18, 48], [28, 27], [29, 27], [29, 28]]) put(x, y, 'm');
  // рваний рукав: клапті різної довжини, латка, світло зліва
  for (let x = 0; x < W; x++) {
    const hem = 13 + ((x * 7) % 5) + (x % 4 === 0 ? 3 : 0);
    for (let y = 0; y < hem; y++) {
      if (Math.abs(x + 0.5 - 25) > 12.5 - y * 0.06) continue;
      g[y][x] = y >= hem - 1 ? 'R' : x < 18 ? 'o' : x < 30 ? 'r' : 'R';
      if ((x === 21 && y > 3) || (x === 27 && y > 7)) g[y][x] = 'R'; // складки
    }
  }
  return outline(g.map((r) => r.join('')));
}

export default {
  key: 'zombieHand',
  w: W * 2,
  h: H * 2,
  cell: 2,
  // шкіра й лахміття — кольори HD-Мерця (sprites_hd/zombie.js)
  palette: { k: 0x0b1610, D: 0x35493a, C: 0x4e6a50, c: 0x7a9a78, b: 0xa8c0a0, m: 0x5a4a5c, n: 0xc9bf8e, N: 0x6b5f3c, R: 0x4a3424, r: 0x6e5238, o: 0x8a6a44 },
  frames: { air: hand('air'), slam: hand('slam') },
};
