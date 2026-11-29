// Вулканічний ведмідь (фідбек-13): той самий білий ведмідь, перефарбований у лаву з камінням.
// Кадри — з bear.js; «камені» — плями базальту (s) на хутрі, вибрані детерміновано за координатами (див. stoneFrames).
import base from './bear.js';

/** Частина хутра (fur) у блоках 2×2 стає каменем: ті самі пікселі, лише інша фарба. */
export function stoneFrames(frames, fur = ['w'], every = 7) {
  const out = {};
  for (const [name, rows] of Object.entries(frames)) {
    out[name] = rows.map((row, y) => [...row].map((ch, x) => (fur.includes(ch) && ((x >> 1) * 5 + (y >> 1) * 3) % every === 0 ? 's' : ch)).join(''));
  }
  return out;
}

export const LAVA_BEAR_PALETTE = { w: 0xe8641c, W: 0xffc23a, d: 0x7a2a12, D: 0x4a2418, s: 0x3a3330, n: 0x1a1210, R: 0x5a0f00, r: 0xff3a1a };

export default {
  ...base,
  key: 'lavaBear',
  palette: { ...base.palette, ...LAVA_BEAR_PALETTE, k: base.palette.k },
  frames: stoneFrames(base.frames),
};
