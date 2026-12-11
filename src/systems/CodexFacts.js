// Довідник: спільні помічники текстів (винесено з Codex.js — стеля розміру файлу). Числа — з Cycle.js, тож збігаються з боєм.
import { enemyHp } from './Cycle.js';

// фідбек-17: скільки біомів пройдено на 2-му колі до біому ворога — 6 (біомів у колі) + номер біому, як Cycle.biomeIndex
const LOOP2_BIOME = { cave: 6, winter: 7, bamboo: 8, lava: 9, grass: 10, hell: 11 };

/** Українська форма слова за числом: 1 (не 11) — one, 2–4 (не 12–14) — few, решта — many. */
export function plural(n, one, few, many) {
  const t = n % 100;
  const d = n % 10;
  if (t >= 11 && t <= 14) return many;
  return d === 1 ? one : d >= 2 && d <= 4 ? few : many;
}

/** Факт про HP звичайного ворога на 2-му колі: baseHp — HP на колі 0, biome — його біом (cave…hell), key — ключ таблиці. */
export function enemyLoop2Fact(baseHp, biome, key) {
  return `На 2-му колі: ${enemyHp(baseHp, LOOP2_BIOME[biome], key)} HP`;
}
