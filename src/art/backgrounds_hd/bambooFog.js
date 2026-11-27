// HD-фон бамбука й туман (апскейл ×2, етап 3): ті самі малювальники з backgrounds/bambooFog.js, клітинка вдвічі менша.
// Фон: cell 2, step ×2 (плями того самого розміру в пікселях), sporeEvery ×4 (стільки ж ліхтарів), тепле сяйво ліхтарів кільцями;
// далекі стебла тієї самої ширини (16 px), але з відблиском, тінню й світлим валиком під колінцем — по 2 px.
// Туман: cell 4 замість 8, step ×2 і проміжні рівні — м'якші краї клаптів. Плитка та сама, тож на швидкість кадру не впливає
// (текстура малюється раз при старті).
import { bgBamboo, fog, CFG, FOG } from '../backgrounds/bambooFog.js';

export const HD_CFG = {
  ...CFG,
  cell: 2,
  step: CFG.step * 2,
  sporeEvery: CFG.sporeEvery * 4,
  glow: [
    { r: 3, color: 0x1d2414 },
    { r: 2, color: 0x2e2a16 },
    { r: 1, color: 0x6a4a22 },
  ],
  spore: 0xe0a04a,
  stalkPx: CFG.cell,
  stalkLight: 0x1d3c22,
  stalkShade: 0x112616,
  nodeLight: 0x22442a,
};

export const HD_FOG = {
  ...FOG,
  cell: 4,
  step: FOG.step * 2,
  levels: [
    [0.46, 0.18],
    [0.5, 0.35],
    [0.56, 0.52],
    [0.62, 0.7],
  ],
};

export const bgBambooHd = { ...bgBamboo, draw: (g, w, h) => bgBamboo.draw(g, w, h, HD_CFG) };
export const fogHd = { ...fog, draw: (g, w, h) => fog.draw(g, w, h, HD_FOG) };
