// Трофеї-5: нові картки Казана (до ladle й iam у balanceLava.js). Частина BALANCE.kazanLoot — читай через BALANCE.
// Усі числа — [Claude].
export const KAZAN_LOOT_NEW = {
  // «Пара з казана»: раз на everyMs хмара пари довкола тебе, radiusPx, damage кожному (і босу)
  steam: { everyMs: 5000, radiusPx: 110, damage: 9 },
  // «Жаринки»: звичайний ворог гине — бризки магми radiusPx на damage сусідам. Смерть від самих жаринок бризок не дає
  ember: { radiusPx: 70, damage: 6 /* патч 2026-12-21: було 4 */ },
  // «Борщ з казана»: +heal життя одразу; після кожного вбитого боса (і міні-боса) — усі втрачені життя (патч 2026-12-26b; було +heal)
  borscht: { heal: 1 },
};
