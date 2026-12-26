// Скіни й аксесуари для довідника (винесено з Codex.js у патчі 2026-12-21, етап Г). Лише вигляд — на гру не впливають.
import { BALANCE } from '../config/balance.js';
import { L, tn } from '../i18n/index.js';

function skins() {
  return BALANCE.meta.skins.map((s) => ({
    id: `skin:${s.id}`,
    category: 'skin',
    name: s.name,
    sprite: s.sprite,
    desc: s.price ? L(`Можна купити в магазині за ${s.price} Шагів.`, `Bought in the shop for ${s.price} gold.`) : L('Стартовий скін.', 'The starter skin.'),
    facts: [L('Лише вигляд: на гру не впливає', 'Looks only: does not affect the game')],
  }));
}

/** Що ще сказати про аксесуар слота: з чим носиться, а для капелюхів — і заміна солом'яного. */
const SLOT_FACTS = () => ({
  eyes: [L('Одні окуляри за раз, з носом, шарфом і капелюхом — разом', 'One pair of glasses at a time; wear them with a nose, a scarf and a hat')],
  nose: [L('Носиться разом з окулярами, шарфом і капелюхом', 'Goes with glasses, a scarf and a hat')],
  scarf: [L('Один шарф за раз, з усім іншим — разом', 'One scarf at a time; goes with everything else')],
  phones: [L('Одні навушники за раз, з усім іншим — разом: дуга ховається під капелюх', 'One pair of headphones at a time; goes with everything else, the band hides under a hat')],
  ears: [L('Носяться з усім іншим, навіть з навушниками', 'Go with everything else, even headphones')],
  hat: [L('Один капелюх за раз, з усім іншим — разом', 'One hat at a time; goes with everything else'), L(`Візьмеш у забігу «${tn("Солом'яний капелюх")}» — замість солом'яного літатиме й битиме цей, а між ударами сидітиме на голові`, `Pick «${tn("Солом'яний капелюх")}» in a run and this one flies and hits instead, sitting on your head between hits`)],
});

/** Аксесуари з магазину — у тій самій категорії, що й скіни. */
function accessories() {
  return BALANCE.meta.accessories.map((a) => ({
    id: `acc:${a.id}`,
    category: 'skin',
    name: a.name,
    sprite: a.sprite,
    desc: L(`Аксесуар: можна купити в магазині за ${a.price} Шагів і вдягти на будь-який скін.`, `Accessory: bought in the shop for ${a.price} gold, worn with any skin.`),
    facts: [L('Лише вигляд: на гру не впливає', 'Looks only: does not affect the game'), ...SLOT_FACTS()[a.slot]],
  }));
}

/** Записи категорії «Скіни» (Codex.js проганяє їх через entry). */
export const looks = () => [...skins(), ...accessories()];
