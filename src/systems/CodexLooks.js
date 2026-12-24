// Скіни й аксесуари для довідника (винесено з Codex.js у патчі 2026-12-21, етап Г). Лише вигляд — на гру не впливають.
import { BALANCE } from '../config/balance.js';
import { L } from '../i18n/index.js';

function skins() {
  return BALANCE.meta.skins.map((s) => ({
    id: `skin:${s.id}`,
    category: 'skin',
    name: s.name,
    sprite: s.sprite,
    desc: s.price ? L(`Можна купити в магазині за ${s.price} Кроків.`, `Bought in the shop for ${s.price} gold.`) : L('Стартовий скін.', 'The starter skin.'),
    facts: [L('Лише вигляд: на гру не впливає', 'Looks only: does not affect the game')],
  }));
}

/** Патч 2026-12-21, етап Г: окуляри з вкладки «Аксесуари» — у тій самій категорії, що й скіни. */
function accessories() {
  return BALANCE.meta.accessories.map((a) => ({
    id: `acc:${a.id}`,
    category: 'skin',
    name: a.name,
    sprite: a.sprite,
    desc: L(`Аксесуар: можна купити в магазині за ${a.price} Кроків і вдягти на будь-який скін.`, `Accessory: bought in the shop for ${a.price} gold, worn with any skin.`),
    facts: [L('Лише вигляд: на гру не впливає', 'Looks only: does not affect the game'), L('Можна носити лише одні окуляри; тапни в магазині ще раз, щоб зняти', 'One pair at a time; tap again in the shop to take them off')],
  }));
}

/** Записи категорії «Скіни» (Codex.js проганяє їх через entry). */
export const looks = () => [...skins(), ...accessories()];
