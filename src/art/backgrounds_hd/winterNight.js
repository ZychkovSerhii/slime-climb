// HD-фон зими (апскейл ×2, етап 2): той самий малювальник slimeCave, клітинка 2 px, як HD-печера.
// step ×2 — плями шуму того самого розміру в пікселях; sporeEvery ×4 — стільки ж «зірок» на плитку; тьмяне сяйво кільцями.
import winterNight, { CFG } from '../backgrounds/winterNight.js';
import slimeCave from '../backgrounds/slimeCave.js';

export const HD_CFG = {
  ...CFG,
  cell: 2,
  step: CFG.step * 2,
  sporeEvery: CFG.sporeEvery * 4,
  glow: [
    { r: 2, color: 0x141f33 },
    { r: 1, color: 0x2a3d5c },
  ],
  spore: 0x9db8dc,
};

export default { ...winterNight, draw: (g, w, h) => slimeCave.draw(g, w, h, HD_CFG) };
