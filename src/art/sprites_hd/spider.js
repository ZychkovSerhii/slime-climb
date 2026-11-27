// HD-павучиха «Твоя мамаша» (апскейл ×2, етап 1): сітка 60×50 по 2 px, будується кодом з фігур, як стара.
// Основа — docs/art-upscale/spider.py; лапи ТОВЩІ (урок 3: тонкі лапи робили боса слабшим): пензель
// 2×2 клітинки + тінь знизу = 6 px. Форму міняють числа в SHAPE і LEG.
import base from '../sprites/spider.js';
import { outline } from '../grid.js';

const S = 2; // у скільки разів сітка детальніша за стару (30×25)
const W = 30 * S;
const H = 25 * S;
const F = (v) => v * S;
const SHAPE = {
  abdomen: { cx: F(15), cy: F(8), rx: F(7), ry: F(7) },
  head: { cx: F(15), cy: F(16.5) + 1, rx: F(4.5), ry: F(3.5) },
  hourglass: ['yYYYYy', '.yyyy.', '..yy..', '..yy..', '.yyyy.', 'yyyyyy'],
};
const LEG = { brush: 2, shadow: 'a', color: 'c' };

function legsFrame(swing) {
  const g = Array.from({ length: H }, () => Array(W).fill('.'));
  const put = (x, y, ch) => {
    x = Math.round(x);
    y = Math.round(y);
    if (x >= 0 && y >= 0 && x < W && y < H) g[y][x] = ch;
  };
  const line = (x0, y0, x1, y1) => {
    const n = Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))) || 1;
    for (let i = 0; i <= n; i++) {
      const x = x0 + ((x1 - x0) * i) / n;
      const y = y0 + ((y1 - y0) * i) / n;
      for (let b = 0; b < LEG.brush; b++) put(x + b - 0.5, y + LEG.brush - 0.5, LEG.shadow);
      for (let by = 0; by < LEG.brush; by++) for (let bx = 0; bx < LEG.brush; bx++) put(x + bx - 0.5, y + by - 0.5, LEG.color);
    }
  };
  const ellipse = ({ cx, cy, rx, ry }, shade) => {
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        const dx = (x + 0.5 - cx) / rx;
        const dy = (y + 0.5 - cy) / ry;
        if (dx * dx + dy * dy <= 1) g[y][x] = shade(dx, dy);
      }
  };
  const joints = [];
  for (let i = 0; i < 4; i++) {
    const s = (i % 2 ? swing : -swing) * S;
    const sy = F(13 + i * 1.5) + 1;
    const ky = F(6 + i * 3) + s;
    const ty = Math.min(F(12 + i * 3.5) - s, H - 4);
    for (const d of [-1, 1]) {
      const kx = F(15) + d * F(9 + i);
      const tx = F(15) + d * F(13 + (i === 3 ? 0 : 1));
      line(F(15) + d * F(4), sy, kx, ky);
      line(kx, ky, tx, ty);
      joints.push([kx, ky, d]);
      put(tx, ty + 2, 'a'); // кіготь
    }
  }
  for (const [kx, ky, d] of joints) {
    put(kx, ky, 'y'); // червоні суглоби
    put(kx + d, ky, 'y');
    put(kx, ky + 1, 'R');
  }
  ellipse(SHAPE.abdomen, (dx, dy) => {
    if (((dx + 0.4) / 0.17) ** 2 + ((dy + 0.55) / 0.1) ** 2 <= 1) return 'l';
    const t = Math.hypot(dx + 0.42, dy + 0.5);
    return t < 0.45 ? 'c' : t < 0.95 ? 'A' : 'a';
  });
  SHAPE.hourglass.forEach((r, j) => [...r].forEach((ch, i) => ch !== '.' && put(F(15) - 3 + i, F(6) + 1 + j, ch)));
  ellipse(SHAPE.head, (dx, dy) => (Math.hypot(dx + 0.35, dy + 0.6) < 0.45 ? 'c' : Math.hypot(dx + 0.3, dy + 0.5) < 0.95 ? 'A' : 'a'));
  const eye = (x, y, n) => {
    for (let dx = 0; dx < n; dx++) for (let dy = 0; dy < n; dy++) put(x + dx, y + dy, 'r');
    for (let dx = 0; dx < n; dx++) put(x + dx, y + n - 1, 'R');
    put(x, y, 'w');
  };
  eye(F(12) - 1, F(16), 3);
  eye(F(17) - 1, F(16), 3);
  eye(F(13), F(15) - 2, 2);
  eye(F(16) + 1, F(15) - 2, 2);
  for (const x of [F(14), F(16) - 1]) {
    const inward = x < F(15) ? 1 : -1;
    put(x, F(20) + 1, 'w');
    put(x, F(20) + 2, 'w');
    put(x + inward, F(20) + 2, 'w');
    put(x + inward, F(20) + 3, 'w');
  }
  return outline(g.map((r) => r.join('')));
}

export default {
  ...base,
  cell: 2,
  palette: { ...base.palette, l: 0x9a9ab4, Y: 0xff6a5a, R: 0x8a1a1a },
  frames: { legs1: legsFrame(-1), legs2: legsFrame(1) },
};
