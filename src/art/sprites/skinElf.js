// Скін «Ельф» (патч 2026-12-21, етап Г): зелений слизак у червоному ковпаку з дзвіночком, гострі вушка, комірець зубчиками. Власний малюнок кодом, без чужих персонажів і символіки.
// Згенеровано з HD-слизака скриптом (перефарбування + костюм); стара сітка 12×12 — зменшена HD, лише для ?hd=0.
import { C } from '../palette.js';

export default {
  key: 'skinElf',
  w: 48,
  h: 48,
  cell: 4,
  palette: { k: C.outline, w: C.white, M: 0x62e07c, G: C.slime, g: C.slimeDark, d: 0x17703c, L: C.slimeLight, H: 0xe0302a, h: 0xa8141c, W: 0xffffff, Y: 0xffd23a, y: 0xc89a10, p: 0xf5c8a0 },
  frames: {
    idle1: [
      '............',
      '...kkkkkkkk.',
      '..kHhHhHhk..',
      '.kMMMMMGGGk.',
      'kMMMMwwGwwGk',
      'kGMMwwkwwkGk',
      'kGGMMwkGwkGk',
      'kGGGGGGGGGGk',
      'kgGGGGGkGGgk',
      'khGGGGGGGGhk',
      'kggggggggggk',
      '.kkkkkkkkkk.',
    ],
    idle2: [
      '............',
      '............',
      '...kkkkkkkk.',
      '..kWWWWWWkk.',
      '.MMMMwMGwGG.',
      'kMMMwwwwwwGk',
      'kGMMwwkwwkGk',
      'kGGMMkGGGGGk',
      'kgGGGGGkGGgk',
      'khGGGGGGGGhk',
      'kggggggggggk',
      '.kkkkkkkkkk.',
    ],
    jump: [
      '....kkkk.kk.',
      '...HHhHhHk..',
      '..kWWWWWWk..',
      '.kMMMwMGwGk.',
      'kkMMwwkwwGkk',
      '.kGMwkkwkkk.',
      '.kGGGkGGkGk.',
      '.kgGGGkkGgk.',
      '.kgGGGGGGgk.',
      '..khGGGGhk..',
      '...kddddd...',
      '....kkkk....',
    ],
  },
  anims: {
    idle: { frames: ['idle1', 'idle2'], fps: 2.5, repeat: -1 },
    jump: { frames: ['jump'], fps: 1 },
  },
};
