import { expect, test } from 'vitest';
import { cardText } from '../src/systems/CardText.js';
import { LOOT_SKIP, cardLoot } from '../src/systems/Skills.js';

test('«Не брати» (фідбек-6 п.5): має текст картки і не є трофеєм', () => {
  const t = cardText(LOOT_SKIP, {}, null);
  expect(t.title).toBe('Не брати');
  expect(t.desc).toMatch(/наступному колі/);
  expect(cardLoot(LOOT_SKIP)).toBe(null);
});
