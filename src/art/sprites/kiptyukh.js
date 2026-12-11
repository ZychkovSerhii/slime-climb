// Кіптюх (біом 6, контент-18): чорно-сірий клубок диму з жаринками-очима. Кадри fly1/fly2 — хвостик диму хитається.
// HD-версія — sprites_hd/kiptyukh.js (намальована вручну окремо, не апскейл цієї сітки).
import { outline } from '../grid.js';

export default {
  key: 'kiptyukh',
  w: 40,
  h: 40,
  cell: 4,
  palette: { k: 0x120a0a, d: 0x2e2628, g: 0x5a4a44, G: 0x8a7e78, e: 0xff7a1a, y: 0xffd06a },
  frames: {
    fly1: outline([
      '..........',
      '...dddd...',
      '..dggggd..',
      '.dgGggGgd.',
      '.dgeggegd.',
      '.dgyggygd.',
      '..dgGggd..',
      '..dgddgd..',
      '...d..dd..',
      '..........',
    ]),
    fly2: outline([
      '..........',
      '...dddd...',
      '..dgGggd..',
      '.dggggGgd.',
      '.dgeggegd.',
      '.dgyggygd.',
      '..dggGgd..',
      '..dd.dgd..',
      '...dd..d..',
      '..........',
    ]),
  },
  anims: {
    fly: { frames: ['fly1', 'fly2'], fps: 7, repeat: -1 },
  },
};
