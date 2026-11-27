// Фони біомів. Біом 1 — slimeCave, зима — winterNight, бамбук — bgBamboo і туман fog (bambooFog.js), лава — bgLava (lavaEmbers.js), трава — bgGrass (grassHills.js), пекло — bgHell (hellDepths.js, одразу cell 2). Заміна готовим малюнком: src/art/png/<key>.png (будь-якого розміру, тайлиться).
import slimeCave from './slimeCave.js';
import winterNight from './winterNight.js';
import { bgBamboo, fog } from './bambooFog.js';
import bgLava from './lavaEmbers.js';
import bgGrass from './grassHills.js';
import bgHell from './hellDepths.js';

export const BACKGROUNDS = [slimeCave, winterNight, bgBamboo, fog, bgLava, bgGrass, bgHell];
