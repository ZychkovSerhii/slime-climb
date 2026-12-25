// Спалах критичного удару (патч 2026-12-25): зірка-вибух; вона ж — картинка скіла в довіднику.
export default {
  key: 'critStar',
  w: 24,
  h: 24,
  cell: 2,
  palette: { r: 0xe0341e, o: 0xffa02a, y: 0xffe25a, w: 0xffffff },
  frames: {
    critStar: [
      '.....rr.....',
      '.r...rr...r.',
      '.rr.rooor.r.',
      '..rrooyorr..',
      '...oyyyyor..',
      'rrroywwyoorr',
      'rrooywwyorrr',
      '..royyyyo...',
      '..rroyoorr..',
      '.r.rooor.rr.',
      '.r...rr...r.',
      '.....rr.....',
    ],
  },
};
