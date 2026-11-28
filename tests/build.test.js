import { expect, test } from 'vitest';
import { BUILD } from '../src/config/build.js';

// у CI vitest теж бачить GITHUB_SHA (define з vite.config.js), локально — 'dev'
test('BUILD — короткий коміт або dev, і проходить перевірку сервера', () => {
  expect(BUILD).toBe((process.env.GITHUB_SHA ?? 'dev').slice(0, 7));
  expect(BUILD).toMatch(/^[0-9a-z]{1,12}$/);
});
