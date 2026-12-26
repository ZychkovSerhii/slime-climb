// Де на скіні сидять аксесуари (патч 2026-12-21 — окуляри; 2026-12-25 — ніс, шарф, капелюх). Без Phaser.
// Зсув — у px від центру спрайта 48×48 (HD-кадр) до центру аксесуара, коли слизак дивиться праворуч (flipX = false).
// Підібрано на око по кожному скіну (сцена магазину показує всі); новий скін без запису — як у слизака (тест нагадає).
const at = (dx, dy) => ({ dx, dy });
const same = (dx, dy, jump = at(dx, dy)) => ({ idle1: at(dx, dy), idle2: at(dx, dy), jump });
const body = (a, b, jump) => ({ idle1: at(...a), idle2: at(...b), jump: at(...jump) });

/** Слоти: з кожного можна носити одне, разом — усе. Порядок — знизу вгору (капелюх поверх усього). */
export const ACC_SLOTS = ['ears', 'scarf', 'nose', 'eyes', 'phones', 'hat'];

export const ACCESSORY_EYES = {
  slime: body([5, -2], [5, 0], [3, -4]),
  skinAssassin: same(4, -2, at(0, -2)),
  skinCommander: body([5, 0], [5, 2], [2, 0]),
  skinBee: same(0, -2),
  skinRaccoon: same(0, -2),
  skinKozak: same(0, -6),
  skinDog: same(2, -6, at(2, -10)),
  skinMurzik: same(0, -2, at(2, -6)),
  skinAstronaut: same(0, -2),
  skinButcher: body([5, -2], [5, 0], [3, -4]),
  // Санта, Ельф, Олень перефарбовані з HD-слизака — очі там само
  skinSanta: body([5, -2], [5, 0], [3, -4]),
  skinElf: body([5, -2], [5, 0], [3, -4]),
  skinDeer: body([5, -2], [5, 0], [3, -4]),
  // трансформації (трофеї босів)
  slimeSpider: body([5, -2], [5, 0], [2, -6]),
  slimeShkodko: body([5, -2], [5, 0], [2, -6]),
  slimeKolya: same(2, 2),
  slimeKazan: same(0, -2),
};

export const ACCESSORY_NOSE = {
  slime: body([5, 4], [5, 6], [3, 2]),
  skinBee: same(0, 4),
  skinKozak: same(0, -4),
  skinAstronaut: same(0, 0),
};
export const ACCESSORY_HAT = {
  slime: body([0, -22], [0, -17], [0, -26]),
  slimeKolya: same(0, -33), // очі на стебельцях — капелюх над ними
};
/** Солом'яний капелюх забігу (спрайт hat) має порожній низ полотна — садимо нижче, щоб не висів над головою. */
const NUDGE = { hat: 5 };
export const ACCESSORY_SCARF = {
  slime: { idle1: at(0, 21), idle2: at(0, 21), jump: { ...at(0, 17), sx: 0.84 } }, // у стрибку тіло вужче
};

// патч 2026-12-26: навушники (центр полотна — між дугою й чашками) і вуха ельфа; у стрибку тіло вужче й вище
export const ACCESSORY_PHONES = {
  slime: { idle1: at(0, -6), idle2: at(0, -1), jump: { ...at(0, -9), sx: 0.86 } },
  slimeKolya: { idle1: at(0, 6), idle2: at(0, 6), jump: { ...at(0, 6), sx: 0.86 } }, // дуга під очима на стебельцях
};
export const ACCESSORY_EARS = {
  slime: { idle1: at(0, -3), idle2: at(0, 1), jump: { ...at(0, -6), sx: 0.84 } },
};

/**
 * Капелюх-аксесуар і картка «Солом'яний капелюх» (патч 2026-12-25; 2026-12-26 — баг «два капелюхи один на одному»):
 * з карткою літає й б'є вдягнутий у магазині капелюх, а між ударами сидить на голові рівно там, де й на скіні
 * (Combat.syncHats). Солом'яного тоді немає зовсім. Без аксесуара все як було: літає солом'яний.
 * wornHat — спрайт вдягнутого капелюха або null; picks — скільки разів узято картку. Повертає ключі спрайтів.
 */
export function hatLook(wornHat, picks) {
  if (wornHat && picks > 0) return { head: null, flying: wornHat };
  return { head: wornHat ?? null, flying: 'hat' };
}

const TABLES = { eyes: ACCESSORY_EYES, nose: ACCESSORY_NOSE, hat: ACCESSORY_HAT, scarf: ACCESSORY_SCARF, phones: ACCESSORY_PHONES, ears: ACCESSORY_EARS };

// Кадри в Phaser — числа в порядку запису спрайта; у всіх скінів однаково (tests/meta.test.js, «спрайти скінів»).
const FRAME_NAMES = ['idle1', 'idle2', 'jump'];

/**
 * Де аксесуар: { dx, dy, sx } (sx — стиск по ширині) для слота slot для скіна skinKey на кадрі frame (назва або номер); flipX — слизак дзеркальний (дивиться ліворуч);
 * sprite — ключ спрайта аксесуара (для NUDGE).
 */
export function accessoryOffset(skinKey, frame, flipX, slot = 'eyes', sprite = null) {
  const table = TABLES[slot];
  const spots = table[skinKey] ?? table.slime;
  const o = spots[typeof frame === 'number' ? FRAME_NAMES[frame] : frame] ?? spots.idle1;
  return { dx: flipX ? -o.dx : o.dx, dy: o.dy + (NUDGE[sprite] ?? 0), sx: o.sx ?? 1 };
}
