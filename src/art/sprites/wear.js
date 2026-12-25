// Патч 2026-12-25: аксесуари, що носяться разом з окулярами (glasses.js): ніс клоуна, шарфи, капелюхи.
// Клітинка 2 px, як в окулярів. Де вони сидять на кожному скіні — systems/Accessories.js.
// Власні малюнки без брендів і логотипів. Капелюхи ще й літають замість солом'яного (Combat.syncHats).
import { C } from '../palette.js';

const k = C.outline;
const wear = (key, rows, palette) => ({ key, w: rows[0].length * 2, h: rows.length * 2, cell: 2, palette: { k, ...palette }, frames: { acc: rows } });

const accNose = wear('accNose', [
  '..kkk..',
  '.kRRRk.',
  'kRWWRrk',
  'kRWRRrk',
  'kRRRrrk',
  '.krrrk.',
  '..kkk..',
], { R: 0xff3b3b, r: 0xb81824, W: 0xffc4c4 });

// Шарф: в'язана смуга довкола тіла й кінець з емблемою 7×5
const scarf = (key, emblem, palette) => wear(key, [
  '.kkkkkkkkkkkkkkkkkkkkkk.',
  'kAAaAAaAAaAAaAAaAAaAAaAk',
  'kaAAaAAaAAaAAaAAaAAaAAak',
  'kAaAAaAAaAAaAAaAAaAAaAAk',
  '.kkkkkkkkkkkkAAAAAAAkkk.',
  ...emblem.map((row) => `............k${row.replace(/\./g, 'E')}k...`),
  '............kaaaaaaak...',
  '............kFkFkFkFk...',
], palette);

const scarfSlime = scarf('accScarfSlime', ['..GGG..', '.GGGGG.', '.GkGkG.', '.GGGGG.', '.GgggG.'], { A: 0x9a5cf0, a: 0x6b34bd, E: 0x3a1d70, F: 0xd9c2ff, G: 0x6ee65a, g: 0x2f9a3a });
const scarfSnow = scarf('accScarfSnow', ['W..W..W', '.W.W.W.', 'WWWWWWW', '.W.W.W.', 'W..W..W'], { A: 0x4aa8f0, a: 0x2a72c0, E: 0x17427c, F: 0xffffff, W: 0xf2fbff });
const scarfBolt = scarf('accScarfBolt', ['...YYY.', '..YYY..', '.YYYYY.', '...YY..', '..YY...'], { A: 0xf04848, a: 0xb02434, E: 0x3c1420, F: 0xffd84a, Y: 0xffe14a });

// Чорна шляпа (федора): защипнутий верх, стрічка, широкі криси
const accFedora = wear('accFedora', [
  '......kkkk..kkkkk.....',
  '.....kGGKKkkGKKKKk....',
  '.....kGKKKKKKKKKKk....',
  '....kGGKKKKDKKKKKKk...',
  '....kGKKKKKDKKKKKKk...',
  '....kBBbBBBBBBbBBBk...',
  '.kkkkBBBBBBBBBBBBBkkk.',
  'kGGGGKKKKKKKKKKKKKKKKk',
  '.kkKGGGGGKKKKKKKKKkkk.',
  '....kkkkkkkkkkkkkk....',
], { K: 0x30343d, G: 0x5d6472, D: 0x1d2026, B: 0x7a808c, b: 0xa4aab6 });

// Зелений циліндр: чорна стрічка й золота пряжка
const accTopHat = wear('accTopHat', [
  '....kkkkkkkkkkkkkk....',
  '...kLLGGGGGGGGGGDDk...',
  '...kLGGGGGGGGGGGDDk...',
  '...kLGGGGGGGGGGGDDk...',
  '....kLGGGGGGGGGDDk....',
  '....kLGGGGGGGGGDDk....',
  '....kLGGGGGGGGGDDk....',
  '....kBBBBYYYYBBBBk....',
  '....kBBBBYBBYBBBBk....',
  '.kkkkBBBBYYYYBBBBkkkk.',
  'kLLGGGGGGGGGGGGGGGDDDk',
  '.kkGGGGGGGGGGGGGDDDkk.',
  '...kkkkkkkkkkkkkkkk...',
], { L: 0x6be07a, G: 0x2fa84c, D: 0x1c6e34, B: 0x20262a, Y: 0xffd23a });

// Капелюх-восьмиклинник: м'який верх з клинів, ґудзик, короткий козирок уперед
const accCap = wear('accCap', [
  '.........kkkk.........',
  '.....kkkkBBBBkkkk.....',
  '...kkTTtSTTTTStTTkk...',
  '..kTTtTSTTTtTTSTTtTk..',
  '.kLTTTSTTtTTTTTSTTTTk.',
  '.kLtTTSTTTTTtTTSTtTTk.',
  '.kDTTtSTTtTTTTTSTTTDk.',
  '..kDDDDDDDDDDDDDDDDk..',
  '...kkkkkkkPPPPPPPPPPk.',
  '..........kkppppppppPk',
  '............kkkkkkkkk.',
], { T: 0x8a8378, t: 0xa8a092, L: 0xb8b0a2, S: 0x5f594f, D: 0x4c473f, B: 0x6e675c, P: 0x5a544a, p: 0x3a362f });

export const WEAR = [accNose, scarfSlime, scarfSnow, scarfBolt, accFedora, accTopHat, accCap];
