// Клуб газу для трофея «Сморід» (патч 2026-12-26b: замість кола довкола слизака). Сіро-білий — колір дає tint
// у game/loot/StenchGas.js. Форма рахується кодом: чотири кулі різного розміру, світло зліва згори, рідкий низ.
import { EMPTY } from '../grid.js';

const N = 18;
const BLOBS = [[8.5, 9, 6], [4.8, 10.5, 3.6], [12.8, 10, 4], [10, 5, 3.6]];

function puff() {
  const g = Array.from({ length: N }, () => Array(N).fill(EMPTY));
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    let best = null;
    for (const [cx, cy, r] of BLOBS) {
      const [nx, ny] = [(x - cx) / r, (y - cy) / r];
      const d = nx * nx + ny * ny;
      if (d <= 1 && (!best || d < best.d)) best = { d, light: -nx * 0.6 - ny * 0.8 };
    }
    if (!best) continue;
    // край клуба розсипається через клітинку — газ, а не камінь
    if (best.d > 0.72 && (x + y) % 2) continue;
    g[y][x] = best.light > 0.35 ? 'a' : best.light > -0.25 ? 'b' : 'c';
  }
  return g.map((r) => r.join(''));
}

export default {
  key: 'gasPuff',
  w: N * 2,
  h: N * 2,
  cell: 2,
  palette: { a: 0xffffff, b: 0xe2e2e2, c: 0xc0c0c0 },
  frames: { idle: puff() },
};
