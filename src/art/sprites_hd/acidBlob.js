// HD-acidBlob (контент-18): cell 2, те саме полотно, домальовано вручну. key, w, h — зі старого файлу.
import base from '../sprites/acidBlob.js';

export default {
  ...base,
  cell: 2,
  palette: { g: 0x3f8a12, G: 0x8ee020, y: 0xd8ff5a, w: 0xffffff },
  frames: {
    shot: [
      '...GG...',
      '..GyyG..',
      '.GywyGg.',
      'GyyyGGgg',
      'GGyGGGgg',
      '.GGGGggg',
      '..gGGgg.',
      '...gg...',
    ],
  },
};
