// Довідник: спільні помічники текстів (винесено з Codex.js — стеля розміру файлу). Числа — з Cycle.js, тож збігаються з боєм.
import { biomeIndex, enemyHp } from './Cycle.js';
import { L } from '../i18n/index.js';

export { plural } from './Format.js'; // перенесено: форма слова потрібна і поза довідником

/** Факт про HP звичайного ворога на 2-му колі: baseHp — HP на колі 0, biome — його біом (cave…hell), key — ключ таблиці. */
export function enemyLoop2Fact(baseHp, biome, key) {
  return L(`На 2-му колі: ${enemyHp(baseHp, biomeIndex({ loop: 1, biome }), key)} HP`, `On loop 2: ${enemyHp(baseHp, biomeIndex({ loop: 1, biome }), key)} HP`);
}
