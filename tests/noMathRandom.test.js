import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { expect, test } from 'vitest';

// Геймплейний рандом — тільки rand()/fxRand() з systems/Rng.js, інакше забіг з тим самим seed не повториться.
const root = join(import.meta.dirname, '..');
const ALLOWED = new Set(['src/systems/Audio.js', 'src/systems/Leaderboard.js']); // білий шум; playerId

function walk(dir) {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? walk(p) : p.endsWith('.js') ? [p] : [];
  });
}

test('у src/ немає Math.random поза дозволеними файлами', () => {
  const bad = walk(join(root, 'src'))
    .map((p) => relative(root, p).replaceAll('\\', '/'))
    .filter((p) => !ALLOWED.has(p) && readFileSync(join(root, p), 'utf8').includes('Math.random'));
  expect(bad).toEqual([]);
});
