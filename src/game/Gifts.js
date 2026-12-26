// Дотик слизака до підбирачки (група pickups): зимовий подарунок, сердечко, подарунковий дощ Шкодька,
// а також Гаряче джерело й м'ясо біому 5 (їх веде SpawnDirector). Винесено з GameScene (фідбек-14 етап 1).
// Від сцени бере: paused, dead, health, maxLives, nowMs, progression, spawner, gainXp, gainSteps, floatText, showShield.
import { BALANCE } from '../config/balance.js';
import { giftSteps, giftXp, rollGift } from '../systems/Biome.js';
import { heal } from '../systems/Health.js';
import { xpToNext } from '../systems/Progression.js';
import { rand } from '../systems/Rng.js';
import { sfx } from '../systems/Audio.js';
import { stepsWord } from '../systems/Meta.js';
import { bellExtraSteps, bellXp } from '../systems/ShkodkoLoot.js';
import { L } from '../i18n/index.js';

export function pickUpGift(scene, gift) {
  if (scene.paused || scene.dead || !gift.active) return;
  if (gift.kind === 'spring') return scene.spawner.useSpring(gift); // фідбек-9: не зникає від дотику
  if (gift.kind === 'flesh') return scene.spawner.useFlesh(gift); // біом 5: з повними життями лежить
  gift.destroy();
  if (gift.kind === 'heart') {
    sfx('levelUp');
    scene.health = heal(scene.health, 1, scene.maxLives);
    scene.floatText(L('+1 життя', '+1 life'), '#ff7a8a');
    return;
  }
  sfx('gift');
  gift.onCollect?.(); // подарунковий дощ Шкодька рахує зібрані
  // трофеї-5, «Дзвіночок»: кожен звичайний подарунок (не дощ Шкодька) дає ще кілька Шагів
  const bell = gift.xp === undefined ? bellExtraSteps(scene.progression.relics) : 0;
  if (bell) scene.gainSteps(bell, 'gift');
  // подарунковий дощ Шкодька дає фіксований досвід; звичайний зимовий подарунок — випадковий бонус (фідбек-3)
  if (gift.xp !== undefined) {
    scene.gainXp(gift.xp, true, 'rain'); // фідбек-13: рівні з дощу Шкодька лікують завжди, як рівні за боса
    return;
  }
  const weights = gift.weights ?? undefined; // фідбек-14 етап 3: ваги біому (без Шагів поза зимою)
  // патч 2026-12-21, «Дзвіночок»: ще xpShare рівня досвіду за кожен подарунок — одним gainXp з бонусом подарунка
  const extraXp = bellXp(scene.progression.relics, xpToNext(scene.progression.level));
  if (gift.santa) {
    giveBonus(scene, gift.santa.kind, gift.santa.amount, extraXp); // патч 2026-12-25: подарунок Санти — вміст відомий наперед
    return;
  }
  giftBonus(scene, rollGift(rand, { livesFull: scene.health.lives >= scene.maxLives, weights }), extraXp, gift.xpRange);
}

/** Бонус зимового подарунка з написом над слизаком; extraXp — досвід «Дзвіночка» (0 — немає), xpRange — межі частки рівня (зима). */
function giftBonus(scene, kind, extraXp = 0, xpRange = undefined) {
  const amount = kind === 'steps' ? giftSteps(rand) : kind === 'xp' ? giftXp(xpToNext(scene.progression.level), xpRange, rand) : 0;
  giveBonus(scene, kind, amount, extraXp);
}

/** Видати бонус kind (steps | shield | life | xp) розміром amount з написом над слизаком. */
function giveBonus(scene, kind, amount, extraXp) {
  if (kind === 'steps') {
    const steps = amount;
    scene.gainSteps(steps, 'gift');
    scene.floatText(`+${steps} ${stepsWord(steps)}`, '#f2c440');
  } else if (kind === 'shield') {
    const G = BALANCE.winter.gift;
    scene.health = { ...scene.health, invulnerableUntil: Math.max(scene.health.invulnerableUntil, scene.nowMs + G.shieldMs) };
    scene.showShield(G.shieldMs);
    scene.floatText(L('Щит!', 'Shield!'), '#9fe0ff');
  } else if (kind === 'life') {
    scene.health = heal(scene.health, 1, scene.maxLives);
    scene.floatText(L('+1 життя', '+1 life'), '#ff7a8a');
  } else {
    const xp = amount + extraXp;
    scene.floatText(L(`+${xp} досвіду`, `+${xp} XP`), '#b4e06a');
    scene.gainXp(xp, false, 'gift'); // після напису: новий рівень ставить гру на паузу
    return;
  }
  if (extraXp) scene.gainXp(extraXp, false, 'gift'); // після напису бонусу: новий рівень ставить гру на паузу
}
