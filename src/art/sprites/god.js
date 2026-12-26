// Катсцена після пекла (патч 2026-12-26): Бог — старий світлий слизак на хмарі: німб, кущисті брови, довга біла борода.
// Власний малюнок, без релігійних символів і чужих персонажів. Сітка збирається кодом: форма → риси → контур.
// Кадри: calm (говорить), laugh (сміється: очі-дужки, рот відкритий).
import { C } from '../palette.js';
import { EMPTY, outline } from '../grid.js';

const N = 48;

function draw(laugh) {
  const g = Array.from({ length: N }, () => Array(N).fill(EMPTY));
  const fill = (test, color) => {
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (test(x + 0.5, y + 0.5)) g[y][x] = typeof color === 'function' ? color(x, y) : color;
  };
  const oval = (cx, cy, rx, ry) => (x, y) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1;
  const put = (rows, x0, y0) => rows.forEach((r, y) => [...r].forEach((ch, x) => ch !== EMPTY && (g[y0 + y][x0 + x] = ch)));

  // тіло — купол зі світлом зліва й тінню справа
  const body = (x, y) => (y < 24 ? oval(24, 24, 15, 15)(x, y) : y < 39 && Math.abs(x - 24) <= 15);
  fill(body, (x, y) => (x + (y - 24) * 0.25 > 33 ? 'g' : oval(17, 17, 5, 4)(x, y) ? 'L' : 'G'));
  // борода: клин із пасмами
  fill((x, y) => body(x, y) && y > 25 && Math.abs(x - 24) < 12.5 - Math.max(0, y - 31) * 1.1, (x, y) => ((x + (y >> 2)) % 5 === 0 && y % 4 < 3 && y > 28 ? 'c' : 'W'));
  // хмара: пухкі купки спереду, знизу тінь
  for (const [cx, cy, r] of [[8, 41, 5], [40, 41, 5], [15, 39, 5.5], [33, 39, 5.5], [24, 41, 6]]) fill(oval(cx, cy, r + 1, r), (x, y) => (y > 43 ? 'c' : 'W'));
  // очі й брови
  if (laugh) {
    put(['.kkk.', 'k...k'], 15, 20);
    put(['.kkk.', 'k...k'], 28, 20);
  } else {
    put(['.WWW.', 'WWWkk', 'WWWkk', 'WWWkk', '.WWW.'], 15, 18);
    put(['.WWW.', 'WWWkk', 'WWWkk', 'WWWkk', '.WWW.'], 28, 18);
  }
  put(['..WWWW', 'WWWWWc', 'Wc....'], 14, laugh ? 14 : 15);
  put(['WWWW..', 'cWWWWW', '....cW'], 28, laugh ? 14 : 15);
  // вуса й рот
  put(['..WWW..WWW..', 'WWWWWccWWWWW', 'cc...kk...cc'], 18, 24);
  if (laugh) put(['kkkkkk', 'krrrrk', 'krrrrk', '.kkkk.'], 21, 27);
  else put(['kkkk'], 22, 28);

  const out = outline(g.map((r) => r.join(''))).map((r) => [...r]);
  // німб — поверх контуру, сам без контуру: він світиться
  const ring = (x, y) => oval(24, 5, 12, 3.6)(x + 0.5, y + 0.5) && !oval(24, 5, 9, 1.8)(x + 0.5, y + 0.5);
  for (let y = 0; y < 10; y++) for (let x = 0; x < N; x++) if (ring(x, y)) out[y][x] = y < 5 ? 'Y' : 'y';
  return out.map((r) => r.join(''));
}

export default {
  key: 'god', w: 96, h: 96, cell: 2,
  palette: { k: C.outline, L: 0xfff8d8, G: 0xffe9a0, g: 0xe0b860, W: 0xffffff, c: 0xcfdcec, Y: 0xfff27a, y: 0xffc93c, r: 0xc8485a },
  frames: { calm: draw(false), laugh: draw(true) },
};
