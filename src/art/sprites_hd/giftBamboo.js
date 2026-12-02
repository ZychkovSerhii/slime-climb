// HD: Бамбуковий вузлик (біом 3): пакунок у бамбуковому листі, перев'язаний шпагатом, з паростком.
// Фідбек-14 етап 3 (Claude, вручну). key, w, h — зі старого файлу.
import base from '../sprites/giftBamboo.js';
import { outline } from '../grid.js';

export default {
  ...base,
  cell: 2,
  frames: {
    giftBamboo: outline([
      '....................',
      '.........LL.........',
      '........LGGL........',
      '.......LGGG.........',
      '........GgG.........',
      '......tTTtTTt.......',
      '....GGGGtTtGGGG.....',
      '...GLLGGGtGGGGgg....',
      '..GLLGGGGtGGGGGgg...',
      '..GLGGGGGtGGGGGgg...',
      '.GLGGGGGGtGGGGGGgg..',
      '.GLGGGGGGtGGGGGGgg..',
      '.GGGGGGGGtGGGGGGgg..',
      '.GGGGGGGGtGGGGGggg..',
      '..GGGGGGGtGGGGGgg...',
      '..gGGGGGGtGGGGggg...',
      '...ggGGGGtGGGggg....',
      '....gggggtggggg.....',
      '......ggggggg.......',
      '....................',
    ]),
  },
};
