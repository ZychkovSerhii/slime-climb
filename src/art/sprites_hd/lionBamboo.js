// HD-туманна левиця (етап 3): HD-левиця (sprites_hd/lion.js) у попелясто-зеленуватих тонах — як старий lionBamboo перефарбовує стару.
// Перемальована форма — та сама, що в печерної; змінюється лише хутро (D, d, b, B) і паща.
import { C } from '../palette.js';
import lion from './lion.js';

export default {
  ...lion,
  key: 'lionBamboo',
  palette: { ...lion.palette, D: 0x4a5848, d: C.lionMistShade, b: C.lionMist, B: C.lionMistLight, q: C.bambooDark },
};
