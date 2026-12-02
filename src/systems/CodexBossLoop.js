// Довідник: нова атака кожного боса з 2-го кола (фідбек-14 етап 4б). Ключ — id запису довідника.
import { BALANCE } from '../config/balance.js';

const sec = (ms) => String(Math.round(ms / 100) / 10).replace('.', ',');
const L = BALANCE.bossLoop;
export const BOSS_LOOP_TEXT = {
  'boss:spider': () => `З 2-го кола — сітка: біла тінь на твоїй стіні ${sec(L.web.warnMs)} с, потім летить сітка. Влучила — прилипаєш на ${sec(L.web.stuckMs)} с і не стрибаєш`,
  'boss:bear': () => `З 2-го кола — лавина: після серії стрибків над твоєю стіною тріскає, і падають ${L.avalanche.count} бурульки`,
  'boss:lavaBear': () => `З 2-го кола — гарячий слід: після серії стрибків його стіна ${sec(L.hotTrail.warnMs)} с тліє і ${sec(L.hotTrail.ms)} с пече`,
  'boss:shkodko': () => `З 2-го кола — льодяник-матрьошка: великий льодяник за ${sec(L.nesting.splitMs)} с розривається на ${L.nesting.count} малих`,
  'boss:kolya': () => `З 2-го кола — слиз: ривок лишає на стіні слиз на ${sec(L.slime.ms)} с; на ньому стрибаєш повільніше`,
  'boss:kazan': () => `З 2-го кола — гейзер: внизу твоєї стіни кипить ${sec(L.geyser.warnMs)} с, потім стовп пари мчить угору`,
  'boss:zombie': () => `З 2-го кола — мерці з могил: земля тріскає ${sec(L.raise.warnMs)} с, і знизу біля обох стін вилазить по малому мерцю`,
  'boss:plaksiy': () => `З 2-го кола — повінь сліз: сльози течуть по обох стінах, суха лише одна латка біля тебе`,
};

/** Додає рядок про нову атаку до фактів боса (записи без тексту — як є). */
export function withLoopAttack(e) {
  const t = BOSS_LOOP_TEXT[e.id];
  return t ? { ...e, facts: [...e.facts, t()] } : e;
}
