// Скін «Санта» (патч 2026-12-21, етап Г): червоний слизак у ковпаку з помпоном, біла борода й вуса, чорний пояс із золотою пряжкою. Власний малюнок кодом, без чужих персонажів і символіки.
// Згенеровано з HD-слизака скриптом (перефарбування + костюм); стара сітка 12×12 — зменшена HD, лише для ?hd=0.
import { C } from '../palette.js';

export default {
  key: 'skinSanta',
  w: 48,
  h: 48,
  cell: 4,
  palette: { k: C.outline, w: C.white, Q: 0xff6a5a, R: 0xe0302a, r: 0xb01c1c, D: 0x7a1010, l: 0xffb0a0, H: 0xd01e26, h: 0xa8141c, W: 0xffffff, n: 0x1a1a1a, Y: 0xffd23a },
  frames: {
    idle1: [
      '.........kk.',
      '...kkkkkkkk.',
      '..kHHHHHHk..',
      '.kWWwWWwWWk.',
      '.QQQQwwRwwR.',
      'krQQwwkwwkrk',
      'kRRQQwkRwkRk',
      'kRRRWWWWWWRk',
      'krRRWwWkWwWk',
      'krRRRWwWwWrk',
      'krrrrrrrrrrk',
      '.kkkkkkkkkk.',
    ],
    idle2: [
      '............',
      '.........kk.',
      '...kkkkkkkk.',
      '..kWHHWHHk..',
      '.kQQQwwWwwR.',
      'kQQQwwwwwwRk',
      'kRQQwwkwwkRk',
      'kRRQQWWWWWRk',
      'krRRWWWkWWWk',
      'krRRWWWWWWrk',
      'krrrrnnYnrrk',
      '.kkkkkkkkkk.',
    ],
    jump: [
      '....kkkkkk..',
      '...HHHHHH...',
      '..kHWHHWhk..',
      '.kQQwwQwwRk.',
      '.kQQwwkwwRk.',
      '.kRQwkkwkkk.',
      '.kRRWkWWkRk.',
      '.krWWWkkWWk.',
      '.krRWWWWWWk.',
      '..krRWRWrk..',
      '...krrrrk...',
      '....kkkk....',
    ],
  },
  anims: {
    idle: { frames: ['idle1', 'idle2'], fps: 2.5, repeat: -1 },
    jump: { frames: ['jump'], fps: 1 },
  },
};
