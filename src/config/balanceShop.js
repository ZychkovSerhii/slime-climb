// Патч 2026-12-21, етап Г: аксесуари магазину. Лише вигляд: на гру не впливають.
// sprite — ключ спрайта в src/art/sprites (окуляри малюються поверх скіна, див. systems/Accessories.js).
// slot — куди вдягається: з кожного слота носиться одне, різні слоти — разом (патч 2026-12-25).
// Ціни — з фідбеку гравців (Модні 500, Ботан 300, Потужні 500, Вогняні 500); ніс 500 і шарфи 300 — з патча 2026-12-25, капелюхи 500 — [Claude].
export const ACCESSORIES = [
  { id: 'nerd', name: 'Окуляри Ботана', price: 300, slot: 'eyes', sprite: 'accNerd' },
  { id: 'fashion', name: 'Модні окуляри', price: 500, slot: 'eyes', sprite: 'accFashion' },
  { id: 'power', name: 'Потужні окуляри', price: 500, slot: 'eyes', sprite: 'accPower' },
  { id: 'fire', name: 'Вогняні окуляри', price: 500, slot: 'eyes', sprite: 'accFire' },
  { id: 'clown', name: 'Ніс клоуна', price: 500, slot: 'nose', sprite: 'accNose' },
  { id: 'scarfSlime', name: 'Шарф зі слизаком', price: 300, slot: 'scarf', sprite: 'accScarfSlime' },
  { id: 'scarfSnow', name: 'Шарф зі сніжинкою', price: 300, slot: 'scarf', sprite: 'accScarfSnow' },
  { id: 'scarfBolt', name: 'Шарф із блискавкою', price: 300, slot: 'scarf', sprite: 'accScarfBolt' },
  { id: 'fedora', name: 'Чорний капелюх', price: 500, slot: 'hat', sprite: 'accFedora' },
  { id: 'topHat', name: 'Зелений циліндр', price: 500, slot: 'hat', sprite: 'accTopHat' },
  { id: 'cap', name: 'Капелюх-восьмиклинник', price: 500, slot: 'hat', sprite: 'accCap' },
  // патч 2026-12-26: навушники (на чашках блискавка, зірка, серце) і вуха ельфа — окремі слоти, носяться з усім і разом
  { id: 'phonesBlack', name: 'Чорні навушники', price: 300, slot: 'phones', sprite: 'accPhonesBlack' },
  { id: 'phonesWhite', name: 'Білі навушники', price: 300, slot: 'phones', sprite: 'accPhonesWhite' },
  { id: 'phonesPink', name: 'Рожево-білі навушники', price: 300, slot: 'phones', sprite: 'accPhonesPink' },
  { id: 'elfEars', name: 'Вуха ельфа', price: 300, slot: 'ears', sprite: 'accElfEars' },
];

// Нові скіни етапу Г (ціни з фідбеку): Санта 500, Ельф 300, Олень 500. Додаються в кінець BALANCE.meta.skins.
export const SHOP_SKINS = [
  { id: 'santa', name: 'Санта', price: 500, sprite: 'skinSanta', shot: 'shotSanta' },
  { id: 'elf', name: 'Ельф', price: 300, sprite: 'skinElf', shot: 'shotElf' },
  { id: 'deer', name: 'Олень', price: 500, sprite: 'skinDeer', shot: 'shotDeer' },
  // патч 2026-12-26: власний м'ясник (не герой чужої гри — правило «без чужих персонажів»)
  { id: 'butcher', name: "М'ясник", price: 500, sprite: 'skinButcher', shot: 'shotButcher' },
];
