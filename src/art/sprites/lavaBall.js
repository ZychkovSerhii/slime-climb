// Лавова куля (лава, фідбек-10): та сама форма, що снігова куля, але розпечена — кірка базальту з лавою в тріщинах.
// Обертання й ріст — у коді (entities/Snowball.js).
import { C } from '../palette.js';
import snowball from './snowball.js';

export default {
  ...snowball,
  key: 'lavaBall',
  palette: { ...snowball.palette, s: C.lava, S: C.lavaDark, w: C.lavaHot, i: C.lavaBallCrust },
};
