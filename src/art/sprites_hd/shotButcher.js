// HD-постріл скіна «М'ясник» (патч 2026-12-26): маленький тесак.
import base from '../sprites/shotButcher.js';

export default {
  ...base,
  cell: 2,
  palette: { k: 0x0b1610, S: 0xf2f6fa, s: 0x9aa6b4, H: 0xc07c40, h: 0x6e4220 },
  frames: {
    shot: [
      'kkkkkkk.',
      'kSSSSSsk',
      'kSkSSSsk',
      'kSSSSSsk',
      'ksssssHk',
      'kkkkkkHk',
      '.....khk',
      '.....kkk',
    ],
  },
};
