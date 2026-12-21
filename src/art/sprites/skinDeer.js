// Скін «Олень» (патч 2026-12-21, етап Г): коричневий слизак з рогами, світла мордочка з чорним носом і світле черевце. Власний малюнок кодом, без чужих персонажів і символіки.
// Згенеровано з HD-слизака скриптом (перефарбування + костюм); стара сітка 12×12 — зменшена HD, лише для ?hd=0.
import { C } from '../palette.js';

export default {
  key: 'skinDeer',
  w: 48,
  h: 48,
  cell: 4,
  palette: { k: C.outline, w: C.white, B: 0xd09a62, b: 0xa8703c, n: 0x7a4a22, N: 0x4e2e14, l: 0xf0d2a8, A: 0xf2e2bc, m: 0xf0d8b8, z: 0x1a1210 },
  frames: {
    idle1: [
      '............',
      '...kAkkkk.A.',
      '..kBBBBbbk..',
      '.kBBBBBbbbk.',
      '.BBBBwwbwwb.',
      'knBBwwkwwknk',
      'kbbBBwkmwkbk',
      'kbbbbmzzmmbk',
      'knbbbbmkmbnk',
      'knbbbllllbnk',
      'knnnllllllnk',
      '.kkkkkkkkkk.',
    ],
    idle2: [
      '............',
      '............',
      '...kAkkkk.A.',
      '..kBBBBbbkA.',
      '.BBBBwBbwbb.',
      'kBBBwwwwwwbk',
      'kbBBwwkwwkbk',
      'kbbBBmmmmbbk',
      'knbbbmmkmbnk',
      'knbbbllllbnk',
      'knnnllllllnk',
      '.kkkkkkkkkk.',
    ],
    jump: [
      '...Akkkk.A..',
      '...lBBBbbA..',
      '..kBBBBbbk..',
      '.kBBBwBbwbk.',
      '.kBBwwBwwbk.',
      '.kbBwkkwkkk.',
      '.kbbbkzmkbk.',
      '.knbbmzkmnk.',
      '.knbbbbbbnk.',
      '..knbllllk..',
      '...Nlllll...',
      '....kkkk....',
    ],
  },
  anims: {
    idle: { frames: ['idle1', 'idle2'], fps: 2.5, repeat: -1 },
    jump: { frames: ['jump'], fps: 1 },
  },
};
