// Скін «М'ясник» (патч 2026-12-26): рожевий слизак у білому ковпачку, смугастому фартуху, з тесаком і гачком.
// Власний персонаж: без рис чужих героїв, назв і символіки (гра йде в Google Play).
// Запуск з кореня репо: node docs/art-upscale/mobs/butcher.mjs → sprites/skinButcher.js і sprites_hd/skinButcher.js
// (перегенерація затре ручні правки).
import { writeFileSync } from 'node:fs';
import slime from '../../../src/art/sprites_hd/slime.js';

const PALETTE = {
  k: null, w: null, M: 0xf9a3a0, G: 0xea747c, g: 0xb94a58, d: 0x8c3040, L: 0xffd0ca, // слизак
  W: 0xffffff, c: 0xccd4de, R: 0xd8323c, // ковпачок зі смужкою
  N: 0x2c4a86, n: 0x1b3060, // фартух
  S: 0xe8eef4, s: 0x9aa6b4, H: 0xa86c38, h: 0x6e4220, // тесак і гачок
};
// зсув обличчя за кадрами: очі в idle1 — рядок 8, в idle2 — 9, у стрибку — 7
const DY = { idle1: 0, idle2: 1, jump: -1 };
const CLEAVER = ['kkkkkkk.', 'kSSSSSsk', 'kSkSSSsk', 'kSSSSSsk', 'ksssssSk', 'kkkkkHkk', '....kHk.', '....khk.', '....kkk.'];
const HOOK = ['.S.', '..S', 'S.S', '.S.'];

function dress(name, rows) {
  const g = rows.map((r) => [...r]);
  const dy = DY[name];
  const body = (x, y) => g[y]?.[x] !== undefined && 'MGLgd'.includes(g[y][x]);
  const top = g.findIndex((r) => r.includes('k'));
  const band = 6 + dy;
  for (let y = top; y <= band; y++) for (let x = 0; x < 24; x++) if (body(x, y)) g[y][x] = y === band ? 'R' : x > 14 || (x + y) % 6 === 0 ? 'c' : 'W';
  // фартух зі смужками; праворуч — гладка кишеня під гачок
  const bib = 17 + dy;
  for (let y = bib; y < 23; y++) {
    for (let x = 0; x < 24; x++) {
      if (body(x, y) && x >= 5 && x <= 20) g[y][x] = y === bib ? 'n' : x % 3 === 0 && x < 15 ? 'W' : 'N';
    }
  }
  const put = (art, x0, y0) => art.forEach((r, y) => [...r].forEach((ch, x) => { if (ch !== '.' && g[y0 + y]?.[x0 + x] !== undefined) g[y0 + y][x0 + x] = ch; }));
  put(HOOK, 16, bib + 1);
  put(CLEAVER, name === 'jump' ? 2 : 0, 11 + dy);
  return g.map((r) => r.join(''));
}

const hd = Object.fromEntries(Object.entries(slime.frames).map(([n, rows]) => [n, dress(n, rows)]));
// 12×12 для ?hd=0: з кожного блоку 2×2 — найчастіший непорожній колір
const small = Object.fromEntries(Object.entries(hd).map(([n, rows]) => [n, Array.from({ length: 12 }, (_, y) => Array.from({ length: 12 }, (_, x) => {
  const px = [rows[2 * y][2 * x], rows[2 * y][2 * x + 1], rows[2 * y + 1][2 * x], rows[2 * y + 1][2 * x + 1]];
  if (px.filter((c) => c === '.').length > 2) return '.';
  const solid = px.filter((c) => c !== '.');
  return solid.sort((a, b) => solid.filter((c) => c === b).length - solid.filter((c) => c === a).length)[0];
}).join(''))]));

const pal = Object.entries(PALETTE).map(([ch, v]) => `${ch}: ${ch === 'k' ? 'C.outline' : ch === 'w' ? 'C.white' : `0x${v.toString(16).padStart(6, '0')}`}`).join(', ');
const frames = (f) => Object.entries(f).map(([n, rows]) => `    ${n}: [\n${rows.map((r) => `      '${r}',\n`).join('')}    ],\n`).join('');
writeFileSync('src/art/sprites/skinButcher.js', `// Скін «М'ясник» (патч 2026-12-26): рожевий слизак у білому ковпачку й смугастому фартуху, з тесаком і гачком.
// Власний малюнок без чужих персонажів. Генератор — docs/art-upscale/mobs/butcher.mjs; сітка 12×12 — лише для ?hd=0.
import { C } from '../palette.js';

export default {
  key: 'skinButcher',
  w: 48,
  h: 48,
  cell: 4,
  palette: { ${pal} },
  frames: {
${frames(small)}  },
  anims: {
    idle: { frames: ['idle1', 'idle2'], fps: 2.5, repeat: -1 },
    jump: { frames: ['jump'], fps: 1 },
  },
};
`);
writeFileSync('src/art/sprites_hd/skinButcher.js', `// HD-скін «М'ясник» (патч 2026-12-26). Генератор — docs/art-upscale/mobs/butcher.mjs (перегенерація затре ручні правки).
import base from '../sprites/skinButcher.js';

export default {
  ...base,
  cell: 2,
  frames: {
${frames(hd)}  },
};
`);
