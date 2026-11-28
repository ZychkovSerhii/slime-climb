// HD-фон лави (апскейл ×2, етап 4): той самий малювальник з backgrounds/lavaEmbers.js, клітинка 2 px.
// step ×2 — плями шуму того самого розміру в пікселях; sporeEvery ×4 — стільки ж жевріючих цяток; тепле сяйво кільцями;
// тріщини тієї самої геометрії (4 px), але з темним ореолом і світлим жаром усередині.
import lavaEmbers, { CFG } from '../backgrounds/lavaEmbers.js';

export const HD_CFG = {
  ...CFG,
  cell: 2,
  step: CFG.step * 2,
  sporeEvery: CFG.sporeEvery * 4,
  glow: [
    { r: 3, color: 0x221109 },
    { r: 2, color: 0x3a1a0c },
    { r: 1, color: 0x7a2a10 },
  ],
  spore: 0xf08a3a,
  crackPx: CFG.cell,
  crackHalo: 0x2a140c,
  crackCore: 0xffb43a,
};

export default { ...lavaEmbers, draw: (g, w, h) => lavaEmbers.draw(g, w, h, HD_CFG) };
