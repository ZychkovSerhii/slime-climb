// HD-фони (апскейл ×2): той самий key, tileW, tileH і parallax, що в backgrounds/, інша клітинка (cell 2).
// Фон печери вже має параметр cfg: { ...slimeCave, draw: (g, w, h) => slimeCave.draw(g, w, h, HD_CFG) }.
import slimeCave from './slimeCave.js';
import winterNight from './winterNight.js';
import { bgBambooHd, fogHd } from './bambooFog.js';
import lavaEmbers from './lavaEmbers.js';
import grassHills from './grassHills.js';

export const HD_BACKGROUNDS = [slimeCave, winterNight, bgBambooHd, fogHd, lavaEmbers, grassHills];
