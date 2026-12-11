// HD-norytsia (контент-18): сітка зі старого спрайта ×2 (cell 2). key, w, h, анімації — зі старого файлу.
import base from '../sprites/norytsia.js';
import { upscale2 } from '../grid.js';

export default {
  ...base,
  cell: 2,
  frames: Object.fromEntries(Object.entries(base.frames).map(([name, rows]) => [name, upscale2(rows)])),
};
