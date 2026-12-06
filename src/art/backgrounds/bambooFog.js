// Фон бамбука (етап 9): темно-зелений шум, як у печері (slimeCave.draw), далекі стебла і подекуди теплі паперові ліхтарі.
// Туман запечено у фон (perf, 2026-12-06): два шари клаптів малюються в ту саму плитку один раз при старті.
// Раніше це були дві окремі прозорі плитки на весь екран — кожен кадр, і бамбук падав до 45–47 fps (без туману 60).
// Заміна готовим малюнком: src/art/png/bgBamboo.png (туман уже має бути в ньому).
import slimeCave from './slimeCave.js';

export const CFG = {
  cell: 4,
  seed: 23,
  step: 9,
  levels: [0.42, 0.62],
  colors: [0x0b1710, 0x0f1f15, 0x13271b],
  sporeEvery: 2600, // ліхтарі — рідко
  spore: 0xc98a3a,
  halo: 0x2a2614,
  stalks: [70, 190, 330, 470], // x далеких стебел
  stalk: 0x16301c,
  node: 0x0e2012,
  nodeEvery: 96,
};

export const FOG = {
  cell: 8,
  seed: 5,
  step: 6,
  color: 0xc6dccf,
  // шари, запечені у фон: прозорість шару × прозорість клаптя; offsetX — щоб шари не збігалися (колишні alpha 0.12 / 0.08)
  layers: [
    { alpha: 0.12, offsetX: 0 },
    { alpha: 0.08, offsetX: 170 },
  ],
  // частка непрозорості за рівнем шуму: м'які клапті, між ними — прозоро
  levels: [
    [0.5, 0.35],
    [0.62, 0.7],
  ],
};

function rng(seed) {
  let st = seed;
  return () => (st = (st * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
}

const bgBamboo = {
  key: 'bgBamboo',
  parallax: 0.3,
  tileW: 600,
  tileH: 576,
  // cfg — для HD-версії (backgrounds_hd/bambooFog.js): та сама геометрія в пікселях (стебло 16 px, колінце 4 px),
  // а клітинка менша — відблиск, тінь і світлий валик колінця (stalkLight/stalkShade/nodeLight, необов'язкові).
  draw(g, w, h, cfg = CFG, fogCfg = FOG) {
    slimeCave.draw(g, w, h, cfg);
    const px = cfg.stalkPx ?? cfg.cell; // одиниця геометрії стебел у пікселях (старий фон: 4)
    const c = cfg.cell;
    // стебла лише всередині плитки (краї мусять стикуватися)
    const clip = (x, width) => [Math.max(x, 0), Math.min(x + width, w) - Math.max(x, 0)];
    for (const x of cfg.stalks) {
      if (x + px * 5 > w) continue;
      g.fillStyle(cfg.stalk, 1);
      g.fillRect(x, 0, px * 4, h);
      if (cfg.stalkLight) {
        g.fillStyle(cfg.stalkLight, 1);
        g.fillRect(x + c, 0, c, h);
      }
      if (cfg.stalkShade) {
        g.fillStyle(cfg.stalkShade, 1);
        g.fillRect(x + px * 4 - c, 0, c, h);
      }
      const [nx, nw] = clip(x - px, px * 6);
      for (let y = x % cfg.nodeEvery; y < h; y += cfg.nodeEvery) {
        g.fillStyle(cfg.node, 1);
        g.fillRect(nx, y, nw, px);
        if (cfg.nodeLight && y + px + c <= h) {
          g.fillStyle(cfg.nodeLight, 1);
          g.fillRect(x, y + px, px * 4, c);
        }
      }
    }
    for (const layer of fogCfg.layers) drawFog(g, w, h, fogCfg, layer);
  },
};

/**
 * Клапті туману поверх уже намальованого фону: шум на ґратці, що замикається по w і h (плитка стикується).
 * layer — { alpha, offsetX }: прозорість шару і зсув шуму вбік у пікселях.
 */
function drawFog(g, w, h, cfg, { alpha, offsetX }) {
  const cell = cfg.cell;
  const cw = Math.ceil(w / cell);
  const ch = Math.ceil(h / cell);
  const rnd = rng(cfg.seed);
  const gw = Math.max(1, Math.round(cw / cfg.step));
  const gh = Math.max(1, Math.round(ch / cfg.step));
  const lat = Array.from({ length: gh }, () => Array.from({ length: gw }, rnd));
  const L = (x, y) => lat[((y % gh) + gh) % gh][((x % gw) + gw) % gw];
  for (let y = 0; y < ch; y++) {
    for (let x = 0; x < cw; x++) {
      const fx = ((x * cell + offsetX) * gw) / (cw * cell);
      const fy = (y * gh) / ch;
      const x0 = Math.floor(fx);
      const y0 = Math.floor(fy);
      const tx = fx - x0;
      const ty = fy - y0;
      const v = L(x0, y0) * (1 - tx) * (1 - ty) + L(x0 + 1, y0) * tx * (1 - ty) + L(x0, y0 + 1) * (1 - tx) * ty + L(x0 + 1, y0 + 1) * tx * ty;
      let a = 0;
      for (const [lvl, lvlAlpha] of cfg.levels) if (v >= lvl) a = lvlAlpha;
      if (!a) continue;
      g.fillStyle(cfg.color, a * alpha);
      g.fillRect(x * cell, y * cell, cell, cell);
    }
  }
}

export { bgBamboo };
