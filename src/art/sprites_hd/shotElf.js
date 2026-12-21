// HD-постріл скіна «Ельф» (патч 2026-12-21, етап Г): зелена зірочка-іскринка.
import base from '../sprites/shotElf.js';

export default {
  ...base,
  cell: 2,
  palette: { k: 0x0b1610, G: 0x62e07c, g: 0x2a9a4a, W: 0xffffff, Y: 0xffe14a },
  frames: {
    shot: [
      '...kk...',
      '...GG...',
      'kkGWWGkk',
      '.kGWYGk.',
      '..gGGg..',
      '.gGkkGg.',
      '.gk..kg.',
      '........',
    ],
  },
};
