// HD-стіна печери (апскейл ×2, docs/art-upscale/PLAN.md, етап 1): 30×32 клітинок по 2 px у тому самому полотні 60×64.
// Стартову сітку дав docs/art-upscale/gen_wall_hd.py; правити можна прямо тут. Внутрішній край праворуч
// (мох + смуга слизу), права стіна віддзеркалюється. Плитка тайлиться по вертикалі (4 ряди цегли по 8).
import { C } from '../palette.js';

const tile = [
  'sHHHHHHHHHHHhsmNmMHHHHHHHhMMoo',
  'shhhhhhhhhhhhshmmhhhhhhhhhMMoo',
  'shSSSSSSSSSSTshSSSSSSSSSSTMMoL',
  'shSSScSSSSSSTshSSSSSSSSSSTMMoL',
  'shSTTScSSSSSTshSSSSSSSSSSTMMoL',
  'shSSSScSSSSSTshSSSSSSTTSOoMMoo',
  'sTTTTTTTTTTTTsTTTTTTTTTTOoMMoo',
  'sssssssssssssssssssssssssoMMoo',
  'HHmNmMsHHHHHHHHHHHhsHHHHHOmMoo',
  'hhhmmhshhhhhhhhhhhhshhhhhhmMoo',
  'hSSSSTshSSSSSSSSSSTshSSSSTmMoo',
  'hSSSSTshSSSSSSSSSSTshSSSSTmMoo',
  'hSSSSTshSSSSSSSSSScshSSSSTmMoo',
  'hSSSSTshSSSSSSSSSSTchSSSSTMMoo',
  'TTTTTTsTTTTTTTTTTTTccTTTTTMMoo',
  'ssssssssssssssssssssssssssMMoo',
  'sHHHHHHHHmNmMmHHHHHHHHHHHhMMoo',
  'shhhhhhhhhmhmshhhhhhhhhhhhMMoo',
  'shSSSSSSSSSSTshSSSSSSSSSSTMMoL',
  'shSSSSSSSSSSTshTTSSSSSSSOoMMoL',
  'shSSSSSSSSSSTshSSSSSSSSSOoMMoL',
  'shSSSSSSScSSTshSSSSSSSSSSoMMoo',
  'sTTTTTTTTTcTTsTTTTTTTTTTTOMMoo',
  'ssssssssssssssssssssssssssMMoo',
  'HmNmHhsHHHHHHHHHHHhsmNmMHhmMoo',
  'hhmhhhshhhhhhhhhhhhshmmhhhmMoo',
  'hSSSSTshSSSSSSSSSSTshSSSSTmMoo',
  'hSSSSTshSSSTTSSSSSTshSSSSTmMoo',
  'hSSSSTshSSSSSSSSSSTshScSSTmMoo',
  'hSSSSTshSSSSSSSSSSTshSScSTMMoo',
  'TTTTTTsTTTTTTTTTTTTsTTTTTTMMoo',
  'ssssssssssssssssssssssssssMMoo',
];

export default {
  key: 'wall',
  w: 60,
  h: 64,
  cell: 2,
  palette: {
    s: C.stoneDark, S: C.stone, h: C.stoneLight, H: 0x617d6b, T: 0x2a3a31, c: 0x16201b,
    m: C.moss, M: C.mossLight, N: 0x7fc95a, o: C.ooze, O: 0x5cc24a, L: C.slimeLight,
  },
  frames: { tile },
};
