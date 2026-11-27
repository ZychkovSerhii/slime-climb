// HD-фон печери (апскейл ×2, етап 1): той самий малювальник slimeCave, клітинка 2 px.
// Без дизерингу (урок 5: «замилення» без виграшу) — фон тихий і темний. step ×2, щоб плями лишились
// того самого розміру в пікселях; sporeEvery ×4 — стільки ж спор на плитку; сяйво спор — 3 кільця.
import slimeCave, { CFG } from '../backgrounds/slimeCave.js';

export const HD_CFG = {
  ...CFG,
  cell: 2,
  step: CFG.step * 2,
  sporeEvery: CFG.sporeEvery * 4,
  glow: [
    { r: 3, color: 0x122622 },
    { r: 2, color: 0x1b3330 },
    { r: 1, color: 0x2c5a55 },
  ],
  spore: 0x8fd8cf,
};

export default { ...slimeCave, draw: (g, w, h) => slimeCave.draw(g, w, h, HD_CFG) };
