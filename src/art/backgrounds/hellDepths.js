// Фон пекла (біом 6): одразу HD (cell 2) — брудно-червона темрява з шумом, як у печері (slimeCave.draw),
// рожеві жаринки з сяйвом і темні тріщини з жаром усередині. Тихий і темний: на ньому мають читатися вогняні кулі.
// Заміна готовим малюнком: src/art/png/bgHell.png.
import slimeCave from './slimeCave.js';

export const CFG = {
  cell: 2,
  seed: 66,
  step: 18,
  levels: [0.4, 0.6],
  colors: [0x150608, 0x1e090b, 0x290d0e],
  sporeEvery: 5200,
  spore: 0xff8a9a,
  glow: [
    { r: 3, color: 0x2e0d12 },
    { r: 2, color: 0x461318 },
    { r: 1, color: 0x8a2a34 },
  ],
  // тріщини: x, y (px), довжина в кроках; зигзаг униз по 2 клітинки
  cracks: [[70, 30, 14], [230, 260, 10], [410, 90, 16], [520, 380, 9], [140, 430, 12], [330, 500, 8]],
  crack: 0x0a0304,
  crackHot: 0x7a1a10,
};

export default {
  key: 'bgHell',
  parallax: 0.3,
  tileW: 600,
  tileH: 576,
  draw(g, w, h) {
    slimeCave.draw(g, w, h, CFG);
    const c = CFG.cell;
    for (const [x0, y0, n] of CFG.cracks) {
      let x = x0;
      for (let i = 0; i < n; i++) {
        const y = y0 + i * c * 2;
        if (x < c || x + 2 * c > w || y + 2 * c > h) break;
        g.fillStyle(CFG.crack, 1);
        g.fillRect(x - c, y, 3 * c, 2 * c);
        g.fillStyle(CFG.crackHot, 1);
        g.fillRect(x, y, c, 2 * c);
        x += i % 3 === 0 ? c : i % 3 === 1 ? -c : 0;
      }
    }
  },
};
