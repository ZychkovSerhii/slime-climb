// Патч 2026-12-21, етап Г: аксесуари магазину. Лише вигляд: на гру не впливають.
// sprite — ключ спрайта в src/art/sprites (окуляри малюються поверх скіна, див. systems/Accessories.js).
// Ціни — з фідбеку гравців (Модні 500, Ботан 300, Потужні 500, Вогняні 500).
export const ACCESSORIES = [
  { id: 'nerd', name: 'Окуляри Ботана', price: 300, sprite: 'accNerd' },
  { id: 'fashion', name: 'Модні окуляри', price: 500, sprite: 'accFashion' },
  { id: 'power', name: 'Потужні окуляри', price: 500, sprite: 'accPower' },
  { id: 'fire', name: 'Вогняні окуляри', price: 500, sprite: 'accFire' },
];

// Нові скіни етапу Г (ціни з фідбеку): Санта 500, Ельф 300, Олень 500. Додаються в кінець BALANCE.meta.skins.
export const SHOP_SKINS = [
  { id: 'santa', name: 'Санта', price: 500, sprite: 'skinSanta', shot: 'shotSanta' },
  { id: 'elf', name: 'Ельф', price: 300, sprite: 'skinElf', shot: 'shotElf' },
  { id: 'deer', name: 'Олень', price: 500, sprite: 'skinDeer', shot: 'shotDeer' },
];
