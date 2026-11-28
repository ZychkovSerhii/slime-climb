// HD-фон трави (апскейл ×2, етап 5): той самий малювальник з backgrounds/grassHills.js, клітинка 2 px.
// step ×2 — плями шуму того самого розміру; sporeEvery ×4 — стільки ж квіточок, з тьмяним сяйвом; кущики на тих самих місцях
// (tuftCell 4), але з 5 тонких стеблинок і квіткою-хрестиком.
import grassHills, { CFG } from '../backgrounds/grassHills.js';

export const HD_CFG = {
  ...CFG,
  cell: 2,
  step: CFG.step * 2,
  sporeEvery: CFG.sporeEvery * 4,
  glow: [
    { r: 2, color: 0x223018 },
    { r: 1, color: 0x34442a },
  ],
  tuftCell: CFG.cell,
  tuftLight: 0x44622e,
  blades: [[0, 3, -1], [2, 6, -1], [3, 7, 0], [4, 5, 1], [6, 3, 1]], // [x, висота, нахил] у клітинках 2 px
  flowerCore: 0xf0e8c0,
};

export default { ...grassHills, draw: (g, w, h) => grassHills.draw(g, w, h, HD_CFG) };
