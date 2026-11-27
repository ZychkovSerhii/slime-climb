// HD-подарунок (етап 2): червона коробка із золотим бантом (добрий — дає бонус). Не плутати з фіолетовою giftBomb.
// Генератор — docs/art-upscale/mobs/winter.py (перегенерація затре ручні правки). key, w, h, анімації — зі старого файлу.
import base from '../sprites/gift.js';

export default {
  ...base,
  cell: 2,
  palette: { k: 0x0b1610, r: 0xd2333a, R: 0x8e1b24, P: 0xf06a6a, y: 0xf2c440, Y: 0xfff1a8, o: 0xb07a14 },
  frames: {
    gift: [
      '....................',
      '....kkkkk.kkkkk.....',
      '...kYYYyykYYYyyk....',
      '...kYYYyooYYYyook...',
      '...kyyyoYYyyyook....',
      '.kkkkoooYyyooookkkk.',
      'kPPPPPPPPYyPPPPPPPPk',
      'krrrrrrrrYyrrrrrrrrk',
      'kyyyyyyyyyyyyyyyyyyy',
      '.kPPrrrrrYyrrrrrRRkk',
      '.kPPrrrrrYyrrrrrRRk.',
      '.kPPPrrrrYyrrrrrRRk.',
      '.kPPrrrrrYyrrrrrRRk.',
      '.kPPrrrrrYyrrrrrRRk.',
      '.kPPrrrrrYyrrrrRRRk.',
      '.kPPrrrrrYyrrrrrRRk.',
      '.kPPrrrrrYyrrrrrRRk.',
      '.kPPrrrrrYorrrrrRRk.',
      '.kPPRRRRRYoRRRRRRRk.',
      '..kkkkkkkYykkkkkkk..',
    ],
  },
};
