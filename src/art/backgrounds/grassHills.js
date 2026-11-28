// Фон трави (біом 5): темний луг — шум у 3 приглушених оливкових відтінках (як slimeCave.draw), рідкі квіточки й кущики трави.
// Приглушений навмисно: яскраво-зелене на екрані — це слизак. Сонце й місяць — окремі спрайти (entities/DayNight.js).
// Заміна готовим малюнком: src/art/png/bgGrass.png.
import slimeCave from './slimeCave.js';

export const CFG = {
  cell: 4,
  seed: 53,
  step: 9,
  levels: [0.42, 0.62],
  colors: [0x141f12, 0x1a2816, 0x20301a],
  sporeEvery: 1700, // квіточки
  spore: 0xd8d0a8,
  halo: 0x2a3a1e,
  tuftEvery: 900, // кущики трави (3 стеблинки)
  tuft: 0x34502a,
  flowers: [0xd8c040, 0xa878c8],
};

function rng(seed) {
  let st = seed;
  return () => (st = (st * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
}

export default {
  key: 'bgGrass',
  parallax: 0.3,
  tileW: 600,
  tileH: 576,
  // cfg — для HD-версії (backgrounds_hd/grassHills.js): ті самі місця кущиків (сітка tuftCell), але тонші стеблинки й квітки-хрестики.
  draw(g, w, h, cfg = CFG) {
    slimeCave.draw(g, w, h, cfg);
    const c = cfg.tuftCell ?? cfg.cell;
    const cw = Math.floor(w / c);
    const ch = Math.floor(h / c);
    const rnd = rng(cfg.seed + 1);
    const n = Math.round((cw * ch) / cfg.tuftEvery);
    for (let i = 0; i < n; i++) {
      const x = 1 + Math.floor(rnd() * (cw - 3));
      const y = 2 + Math.floor(rnd() * (ch - 3));
      if (cfg.blades) {
        drawTuftHd(g, x * c, y * c, i, cfg);
        continue;
      }
      g.fillStyle(cfg.tuft, 1);
      g.fillRect(x * c, (y - 1) * c, c, 2 * c);
      g.fillRect((x + 1) * c, (y - 2) * c, c, 3 * c);
      g.fillRect((x + 2) * c, (y - 1) * c, c, 2 * c);
      if (i % 5 === 0) {
        g.fillStyle(cfg.flowers[i % 2], 1);
        g.fillRect((x + 1) * c, (y - 2) * c, c, c);
      }
    }
  },
};

// HD-кущик: стеблинки по 2 px (висоти й нахил з cfg.blades), темніші з краю; кожен 5-й — з квіткою-хрестиком.
function drawTuftHd(g, px, py, i, cfg) {
  const p = cfg.cell;
  const bottom = py + p * 2;
  cfg.blades.forEach(([dx, hgt, lean], k) => {
    g.fillStyle(k === 0 || k === cfg.blades.length - 1 ? cfg.tuft : cfg.tuftLight, 1);
    for (let j = 0; j < hgt; j++) {
      const x = px + (dx + Math.round((lean * j) / hgt)) * p;
      g.fillRect(x, bottom - (j + 1) * p, p, p);
    }
  });
  if (i % 5 === 0) {
    const fx = px + 3 * p;
    const fy = bottom - 8 * p;
    g.fillStyle(cfg.flowers[i % 2], 1);
    g.fillRect(fx - p, fy, p * 3, p);
    g.fillRect(fx, fy - p, p, p * 3);
    g.fillStyle(cfg.flowerCore, 1);
    g.fillRect(fx, fy, p, p);
  }
}
