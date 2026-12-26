// Скін «М'ясник» (патч 2026-12-26): рожевий слизак у білому ковпачку й смугастому фартуху, з тесаком і гачком.
// Власний малюнок без чужих персонажів. Генератор — docs/art-upscale/mobs/butcher.mjs; сітка 12×12 — лише для ?hd=0.
import { C } from '../palette.js';

export default {
  key: 'skinButcher',
  w: 48,
  h: 48,
  cell: 4,
  palette: { k: C.outline, w: C.white, M: 0xf9a3a0, G: 0xea747c, g: 0xb94a58, d: 0x8c3040, L: 0xffd0ca, W: 0xffffff, c: 0xccd4de, R: 0xd8323c, N: 0x2c4a86, n: 0x1b3060, S: 0xe8eef4, s: 0x9aa6b4, H: 0xa86c38, h: 0x6e4220 },
  frames: {
    idle1: [
      '............',
      '...kkkkkk...',
      '..kWWWWcck..',
      '.kRRRRRRRRk.',
      '.MMMMwwGwwG.',
      'kkMMMwkGwkGk',
      'kSSsMwkGwkGg',
      'kSSkGGGGGGGg',
      'kkkkGGGkGGgk',
      'kgkkNNWNNNNd',
      'kggWNNWNSNNd',
      '.kkkkNkNNNk.',
    ],
    idle2: [
      '............',
      '............',
      '...kkkkkk...',
      '..kRWWRRck..',
      '.MMLMMMGGGG.',
      'kGMMMwwGwwGk',
      'kkkkMwkGwkGg',
      'kSSsMwGGGGGg',
      'ksskGGGGGGGg',
      'kgkknnnnnngd',
      'kgkNNNWNNSNd',
      '.dkkkNkNkNk.',
    ],
    jump: [
      '....kkkk....',
      '...WWWWWc...',
      '..kWRWWcck..',
      '.kMMMMMGGGk.',
      '.kMMwwwwwGk.',
      '.kkkkkkwkkg.',
      '.kSSskGGkGg.',
      '.ksskGkGGGk.',
      '.kgkknnnnnk.',
      '..kkWNWNNS..',
      '...NNNWNN...',
      '....kNkk....',
    ],
  },
  anims: {
    idle: { frames: ['idle1', 'idle2'], fps: 2.5, repeat: -1 },
    jump: { frames: ['jump'], fps: 1 },
  },
};
