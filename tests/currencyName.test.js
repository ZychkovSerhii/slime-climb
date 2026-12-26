import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { stepsWord } from '../src/systems/Meta.js';

// Рішення Сергія 2026-12-26: валюта — «Шаги», на «Кроки» не перейменовувати ніколи (CLAUDE.md, «Правила гри»).
const files = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(join(dir, e.name)) : e.name.endsWith('.js') ? [join(dir, e.name)] : []));

test('слово валюти: Шаг / Шаги / Шагів', () => {
  expect([1, 2, 5, 11, 21].map(stepsWord)).toEqual(['Шаг', 'Шаги', 'Шагів', 'Шагів', 'Шаг']);
});

test('у текстах гри валюта ніде не зветься «Кроки»', () => {
  const bad = files('src').flatMap((f) => readFileSync(f, 'utf8').split(/\r?\n/)
    .map((line, i) => ({ line: line.replace(/\/\/.*$|^\s*\/?\*.*$/, ''), at: `${f}:${i + 1}` }))
    .filter(({ line }) => /Крок(и|ів|ах|ами)?(?![а-яіїє])/.test(line)).map(({ at }) => at));
  expect(bad).toEqual([]);
});
