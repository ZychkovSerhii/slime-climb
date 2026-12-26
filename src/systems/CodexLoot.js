// Довідник: точні числа унікальних карток, яким замало двох рядків на картці (патч 2026-12-26). Числа — з BALANCE.
import { BALANCE } from '../config/balance.js';
import { L } from '../i18n/index.js';
import { num, pct } from './loot/format.js';

const K = BALANCE.shkodkoLoot;

/** Своя бомба-подарунок: шкода, радіус, запал. Одне джерело для всіх карток, де вона є. */
function bombFact(damage) {
  const ms = K.bomb.flightMs + K.bomb.fuseMs;
  return L(
    `Бомба: ${num(damage)} шкоди всім ворогам у радіусі ${K.bomb.radiusPx} px, вибухає через ${num(ms / 1000)} с після кидка; картка «Шкода» додає їй стільки ж, скільки пострілу. Тебе не зачіпає`,
    `Bomb: ${num(damage)} damage to all enemies within ${K.bomb.radiusPx} px, explodes ${num(ms / 1000)} s after the throw; «Damage» adds to it as much as to a shot. It never hurts you`,
  );
}

function sackFacts() {
  const S = K.sack;
  const total = Object.values(S.weights).reduce((a, b) => a + b, 0);
  const share = (id) => pct(S.weights[id] / total);
  const skillEverySec = Math.round((S.everyMs / 1000) * (total / S.weights.skill));
  return [
    L(`Раз на ${num(S.everyMs / 1000)} с випадає щось одне:`, `Every ${num(S.everyMs / 1000)} s one of these drops:`),
    L(`${share('bombs')}% — ${S.bombs} бомби в найближчих ворогів`, `${share('bombs')}% — ${S.bombs} bombs at the nearest enemies`),
    L(`${share('xp')}% — +${S.xp} досвіду`, `${share('xp')}% — +${S.xp} XP`),
    L(`${share('steps')}% — +${S.steps} Шаг`, `${share('steps')}% — +${S.steps} gold`),
    L(`${share('skill')}% — +1 рівень випадкової вже взятої навички (не зброї), у середньому раз на ${skillEverySec} с`, `${share('skill')}% — +1 level of a random skill you already have (not a weapon), about once per ${skillEverySec} s`),
    L(`Немає ворогів для бомб чи навички для прокачки — замість них +${S.xp} досвіду`, `No enemies for bombs or no skill to upgrade — +${S.xp} XP instead`),
    bombFact(K.bomb.damage),
  ];
}

const FACTS = {
  sack: sackFacts,
  iam: () => [
    bombFact(K.iam.bombDamage),
    L(`«Потяг»: ${BALANCE.forms.train.ms / 1000} с їде сам і збиває дрібних ворогів, босу — ${BALANCE.forms.train.bossDamage} шкоди за дотик; ти в цей час невразливий і стрибаєш, як завжди`, `«Train»: drives itself for ${BALANCE.forms.train.ms / 1000} s and knocks out small enemies, ${BALANCE.forms.train.bossDamage} damage per touch to a boss; meanwhile you are invulnerable and jump as usual`),
  ],
  ribbon: () => [
    L(`Досвід — за кожне втрачене життя (чорний кожух теж рахується), бомби — не частіше ніж раз на ${num(K.ribbon.cdMs / 1000)} с`, `XP — for every lost life (the black armor counts too), bombs — at most once per ${num(K.ribbon.cdMs / 1000)} s`),
    bombFact(K.bomb.damage),
  ],
};

/** Додаткові рядки довідника для трофея id (порожньо — вистачає тексту картки). */
export function lootFacts(id) {
  return FACTS[id]?.() ?? [];
}
