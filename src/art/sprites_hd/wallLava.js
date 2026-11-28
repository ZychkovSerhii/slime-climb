// HD-лавова стіна (етап 4, перемальована): 30×32 по 2 px — базальтові стовпи, шви з лавою, потічок лави на кромці.
// Як wall.js: внутрішній край праворуч, права стіна віддзеркалюється; тайлиться по вертикалі.
// Генератор — docs/art-upscale/mobs/lava.py (перегенерація затре ручні правки). key, w, h, анімації — зі старого файлу.
import base from '../sprites/wallLava.js';

export default {
  ...base,
  cell: 2,
  palette: { d: 0x120c0a, m: 0x241a16, b: 0x3a2a24, B: 0x4e3c34, H: 0x6a5850, R: 0xa8321a, O: 0xf06a1e, Y: 0xffd25a },
  frames: {
    tile: [
      'BBbbbbmmdBBbbmbmdBmbbbmddmmmOY',
      'BBbbbbmmdBBbbbbmdBHbbbmRdmmmRO',
      'BBbbbbmmdBBbbbbmRBBbbbmOdmmmRR',
      'dROOOORddBBbbbbmOBBbbbmOdmbmRR',
      'BBBBBBBbdBBbbbmmRBBbbbmOdmbmRO',
      'BBmbbbmmdBBbbbHmdBBbbbmRdmbmRR',
      'BBmbbbmmRBBbbbbmdddddddddmbmRR',
      'BBbbbbmmOBBbbbbmdBBBBBbddmbmRO',
      'BBbbbbmmOBBbbbbmdBBbbbmddmbmRO',
      'BBbbbbmmYBBbbbbmdBBbbbmddmmmRR',
      'BBbRbbmmOBBbbbmmdBBbbbmddmmmRY',
      'BBbbRbmmOddddddddBBbbbmddmmmRO',
      'BBbbOmmmRBBBBBBbdBBbbbmddmbmRR',
      'BBbbbOmmdBBbbbbmdBBbbbmddmbmOY',
      'BBbbbRmmdBBmbbbmdBBbbbmddmbmRO',
      'BBbbRbmmdBBmRbbmdBBbbbmddmbmRR',
      'BBbbbbmmdBBbObbmdBmbbbmddmbmOY',
      'BBbbbbmmdBBbbRbmdBHbbbmddmbmRO',
      'BBbbbbmmdBBbbRbmdBBmbbmddmmmRR',
      'dddddddddBBbbbbmdBBHbbmddmmmRR',
      'BBBBBBBbdBBbbmbmdBBbbbmddmmmRO',
      'BBbbbbmmdBBbbbbmRBBbbbmddmbmRR',
      'BBbbbbmmdBBbbbbmOdROOORddmbmRR',
      'BBbbbbmmdBBbbbbmOBBBBBbddmbmRO',
      'BBbbbbmmRBBbbbbmYBBbmbmddmbmRO',
      'BBbbbmmmOBBbbbbmOBmbHbmddmbmRR',
      'BBbbbbmmOBBbbbbmYBHbbmmddmbmRY',
      'BBbbbbmmRdROOORdOBBbbHmddmmmRO',
      'BBbbbbmmdBBBBBBbRBBbbbmddmmmRR',
      'BBbbmbmmdBBbbbbmdBBbbbmddmmmOY',
      'BBbbbmmmdBBbbbbmdBmbbbmddmbmRO',
      'BBbbbbmmdBBbbbbmdBHbbbmddmbmRR',
    ],
  },
};
