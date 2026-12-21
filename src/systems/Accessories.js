// Патч 2026-12-21, етап Г: де на скіні очі — туди сідають окуляри. Без Phaser.
// Зсув — у px від центру спрайта 48×48 (HD-кадр), коли слизак дивиться праворуч (на лівій стіні, flipX = false).
// Підібрано на око по кожному скіну (сцена магазину показує всі); новий скін без запису — як у слизака (тест нагадає).
const at = (dx, dy) => ({ dx, dy });
const same = (dx, dy, jump = at(dx, dy)) => ({ idle1: at(dx, dy), idle2: at(dx, dy), jump });

export const ACCESSORY_EYES = {
  slime: { idle1: at(5, -2), idle2: at(5, 0), jump: at(3, -4) },
  skinAssassin: same(4, -2, at(0, -2)),
  skinCommander: { idle1: at(5, 0), idle2: at(5, 2), jump: at(2, 0) },
  skinBee: same(0, -2),
  skinRaccoon: same(0, -2),
  skinKozak: same(0, -6),
  skinDog: same(2, -6, at(2, -10)),
  skinMurzik: same(0, -2, at(2, -6)),
  skinAstronaut: same(0, -2),
  // Санта, Ельф, Олень перефарбовані з HD-слизака — очі там само
  skinSanta: { idle1: at(5, -2), idle2: at(5, 0), jump: at(3, -4) },
  skinElf: { idle1: at(5, -2), idle2: at(5, 0), jump: at(3, -4) },
  skinDeer: { idle1: at(5, -2), idle2: at(5, 0), jump: at(3, -4) },
  // трансформації (трофеї босів)
  slimeSpider: { idle1: at(5, -2), idle2: at(5, 0), jump: at(2, -6) },
  slimeShkodko: { idle1: at(5, -2), idle2: at(5, 0), jump: at(2, -6) },
  slimeKolya: same(2, 2),
  slimeKazan: same(0, -2),
};

// Кадри в Phaser — числа в порядку запису спрайта; у всіх скінів однаково (tests/meta.test.js, «спрайти скінів»).
const FRAME_NAMES = ['idle1', 'idle2', 'jump'];

/** Зсув окулярів для скіна skinKey на кадрі frame (назва або номер); flipX — слизак дзеркальний (дивиться ліворуч). */
export function accessoryOffset(skinKey, frame, flipX) {
  const eyes = ACCESSORY_EYES[skinKey] ?? ACCESSORY_EYES.slime;
  const o = eyes[typeof frame === 'number' ? FRAME_NAMES[frame] : frame] ?? eyes.idle1;
  return { dx: flipX ? -o.dx : o.dx, dy: o.dy };
}
