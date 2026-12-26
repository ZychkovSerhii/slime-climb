// Довідник: нова атака кожного боса з 2-го кола (фідбек-14 етап 4б). Ключ — id запису довідника.
import { BALANCE } from '../config/balance.js';
import { L, isEn } from '../i18n/index.js';

const sec = (ms) => String(Math.round(ms / 100) / 10).replace('.', isEn() ? '.' : ',');
const BL = BALANCE.bossLoop;
export const BOSS_LOOP_TEXT = {
  'boss:spider': () => L(`Від половини HP, а з 2-го кола — одразу, сітка: біла тінь на твоїй стіні ${sec(BL.web.warnMs)} с, потім летить сітка. Влучила — прилипаєш на ${sec(BL.web.stuckMs)} с і не стрибаєш`, `From half HP, and from loop 2 right away, a net: a white shadow on your wall for ${sec(BL.web.warnMs)} s, then a net flies. If it hits, you stick for ${sec(BL.web.stuckMs)} s and cannot jump`),
  'boss:bear': () => L(`Від половини HP, а з 2-го кола — одразу, лавина: після серії стрибків над твоєю стіною тріскає, і падають ${BL.avalanche.count} бурульки`, `From half HP, and from loop 2 right away, an avalanche: after a series of leaps it cracks above your wall and ${BL.avalanche.count} icicles fall`),
  'boss:lavaBear': () => L(`З 2-го кола — гарячий слід: після серії стрибків його стіна ${sec(BL.hotTrail.warnMs)} с тліє і ${sec(BL.hotTrail.ms)} с пече`, `From loop 2 — a hot trail: after a series of leaps its wall smoulders for ${sec(BL.hotTrail.warnMs)} s and burns for ${sec(BL.hotTrail.ms)} s`),
  'boss:shkodko': () => L(`З 2-го кола — льодяник-матрьошка: великий льодяник за ${sec(BL.nesting.splitMs)} с розривається на ${BL.nesting.count} малих`, `From loop 2 — a nesting lollipop: a big lollipop bursts into ${BL.nesting.count} small ones after ${sec(BL.nesting.splitMs)} s`),
  'boss:kolya': () => L(`З 2-го кола — слиз: ривок лишає на стіні слиз на ${sec(BL.slime.ms)} с; на ньому стрибаєш повільніше`, `From loop 2 — slime: a lunge leaves slime on the wall for ${sec(BL.slime.ms)} s; you jump slower on it`),
  'boss:kazan': () => L(`З 2-го кола — гейзер: внизу твоєї стіни кипить ${sec(BL.geyser.warnMs)} с, потім стовп пари мчить угору`, `From loop 2 — a geyser: the bottom of your wall boils for ${sec(BL.geyser.warnMs)} s, then a column of steam shoots up`),
  'boss:zombie': () => L(`З 2-го кола — мерці з могил: земля тріскає ${sec(BL.raise.warnMs)} с, і знизу біля обох стін вилазить по малому мерцю`, `From loop 2 — dead from the graves: the ground cracks for ${sec(BL.raise.warnMs)} s and a little zombie climbs out at the bottom of each wall`),
  'boss:plaksiy': () => L(`З 2-го кола — повінь сліз: сльози течуть по обох стінах, суха лише одна латка біля тебе`, `From loop 2 — a flood of tears: tears run down both walls, only one patch near you is dry`),
};

/** Додає рядок про нову атаку до фактів боса (записи без тексту — як є). */
export function withLoopAttack(e) {
  const t = BOSS_LOOP_TEXT[e.id];
  return t ? { ...e, facts: [...e.facts, t()] } : e;
}
