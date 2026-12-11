// Нориця (біом 5, контент-18): кріт. Кадр dig — купка землі (тремтіння перед виринанням), up1/up2 — кріт виліз і риє лапами.
// HD-версія — sprites_hd/norytsia.js (намальована вручну окремо, не апскейл цієї сітки).
import { outline } from '../grid.js';

export default {
  key: 'norytsia',
  w: 40,
  h: 40,
  cell: 4,
  palette: { k: 0x120d08, b: 0x5a4030, B: 0x8a6644, n: 0xe89aa0, e: 0x0a0a0a, c: 0xe8dcc0, d: 0x5c3d22, D: 0x3a2616 },
  frames: {
    dig: outline([
      '..........',
      '..........',
      '..........',
      '..........',
      '....dd....',
      '...dDdd...',
      '..dddDdd..',
      '.dDddddDd.',
      '.dddDddddd',
      '..........',
    ]),
    up1: outline([
      '..........',
      '...bbbb...',
      '..bBBBBb..',
      '.bBeBBeBb.',
      '.bBBnnBBb.',
      '..bBBBBb..',
      '.cbbbbbbc.',
      '.ccddddcc.',
      '.dddDdddd.',
      '..........',
    ]),
    up2: outline([
      '..........',
      '...bbbb...',
      '..bBBBBb..',
      '.bBeBBeBb.',
      '.bBBnnBBb.',
      '.cbBBBBbc.',
      '.cbbbbbbc.',
      '..dddddd..',
      '.dddDdddd.',
      '..........',
    ]),
  },
  anims: {
    up: { frames: ['up1', 'up2'], fps: 6, repeat: -1 },
  },
};
