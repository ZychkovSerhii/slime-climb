import { expect, test } from 'vitest';
import { plural } from '../src/systems/CodexFacts.js';

test('plural: українська відміна за числом', () => {
  const f = (n) => plural(n, 'картку', 'картки', 'карток');
  expect([0, 1, 2, 5, 11, 14, 21, 22, 25].map(f)).toEqual(['карток', 'картку', 'картки', 'карток', 'карток', 'карток', 'картку', 'картки', 'карток']);
});
