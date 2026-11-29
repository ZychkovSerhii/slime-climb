// Вулканічний ведмідь — міні-бос лави (фідбек-13, рішення користувача): копія білого ведмедя (атаки й поведінка з bearBoss),
// інші лише ім'я, колір спрайта, HP, аура й час. Решту чисел бере з BALANCE.bearBoss (див. entities/BearBoss.js, bearCfg).
export const LAVA_BEAR = {
  name: 'Вулканічний ведмідь',
  afterSec: 75, // після початку надр (смерті Колі)
  kazanGapSec: 80, // Пан Казан — через стільки після смерті Вулканічного ведмедя
  hp: 500, // × scaling.bossHpMul^коло
  xp: 60, // [Claude]: білий — 40
  points: 2500, // [Claude]: білий — 1500
  aura: { hp: 90, ms: 8000, color: 0xff8a3a }, // білий — 48 HP і 6 с
  debugAtSec: 6, // ?lavabear=1
};
