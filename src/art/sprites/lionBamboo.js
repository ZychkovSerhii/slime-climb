// Туманна левиця (бамбук, фідбек-10): та сама форма й кадри, що в 'lion', але попеляста з зеленуватим відливом —
// щоб не плутати з печерною. Повертається кодом Lion.js так само.
import { C } from '../palette.js';
import lion from './lion.js';

export default {
  ...lion,
  key: 'lionBamboo',
  palette: { ...lion.palette, b: C.lionMist, d: C.lionMistShade, B: C.lionMistLight, q: C.bambooDark },
};
