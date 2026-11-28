// HD-струмінь вогню саламандри (етап 4): код розтягує по ширині коридору; попередження — той самий спрайт, напівпрозорий.
// Генератор — docs/art-upscale/mobs/lava.py (перегенерація затре ручні правки). key, w, h, анімації — зі старого файлу.
import base from '../sprites/beam.js';

export default {
  ...base,
  cell: 2,
  palette: { o: 0xc8381a, O: 0xf06a1e, y: 0xffa82e, Y: 0xffd25a, w: 0xfffbe8 },
  frames: {
    beam: [
      'oooOoooooOoooooO',
      'OyOOOyOOyOOOyOOy',
      'YwYYwYYYYwYYwYYY',
      'yYyyYyyyYyyyYyyY',
      'OOyOOOyOOOOyOOyO',
      'ooooOoooooOooooo',
    ],
  },
};
