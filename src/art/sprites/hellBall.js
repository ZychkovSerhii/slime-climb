// Вогняна куля вогняного духа (біом 6): підпалює (лише вигляд) і знімає 1 життя.
// Генератор — docs/art-upscale/mobs/hell.py (перегенерація затре ручні правки).

export default {
  key: 'hellBall',
  w: 20,
  h: 20,
  cell: 2,
  palette: { r: 0xa8280e, O: 0xe8601a, y: 0xffa82e, Y: 0xffe07a, w: 0xfffbe8 },
  frames: {
    a: [
      '....Yy....',
      '..YYYYyO..',
      '.YYYwYyOr.',
      '.YYwwYyOr.',
      'yYwwwYOOrr',
      'yyyYYYOrrr',
      '.yyyOOrrr.',
      '.OOOOrrrr.',
      '.Orrrrrr..',
      '....rr....',
    ],
    b: [
      '....Yy....',
      '..YYYYyO..',
      '.YYYwYyOO.',
      '.YYwwwYOr.',
      'yYYwwYYOrr',
      'yyyYYYOrrr',
      '.yyyOOrrr.',
      '.OOOOrrrr.',
      '..rrrrrr..',
      '....rr....',
    ],
  },
  anims: {
    spin: { frames: ['a', 'b'], fps: 10, repeat: -1 },
  },
};
