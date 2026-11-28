// HD-колючий кущ (етап 5): шип трав'яних стін (розмір і хітбокс як spike). Листяна куля біля стіни, колючі гілки праворуч, ягоди.
// Генератор — docs/art-upscale/mobs/grass.py (перегенерація затре ручні правки). key, w, h, анімації — зі старого файлу.
import base from '../sprites/thornBush.js';

export default {
  ...base,
  cell: 2,
  palette: { k: 0x0b1610, m: 0x223a14, g: 0x3e5e1e, G: 0x5a7e26, L: 0x8cae3e, t: 0x5a3218, T: 0x8a4e2a, w: 0xe8dcb0, b: 0xc8324a, B: 0x7a1a2a, h: 0xffb0b8 },
  frames: {
    thornBush: [
      '...kkk..............',
      'kkkLLGkkk...........',
      'LLLLLLGGGk....kkkk..',
      'LLLLLLGGGGkkkkttTtk.',
      'LLLmLLGGGGmttTttwwk.',
      'LLLbhLGGLGggtwwkkk..',
      'LLLBbGGmGGggmtttk...',
      'LLLLGGGGbhggmtttk...',
      'LLLLGGGGBbgmmkkk.k..',
      'LGmGGGGGggLmmkTkkTkk',
      'GGGGGGGGgmmmmtwwttww',
      'GGGGGGGggmmbhtTttTtt',
      'GGGGGggLmmmBbkkkkkkk',
      'GGGGggmmmmmmmtttk...',
      'Ggggggmmmmmmttttk...',
      'ggggmmbhmmmttwwkkk..',
      'mmmmmmBbmmtttTttttk.',
      'mmmmmmmmmkkkkkttwwk.',
      'kkkmmmkkk.....kkTk..',
      '...kkk..........k...',
    ],
  },
};
