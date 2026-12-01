import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { expect, test } from 'vitest';

// Запобіжник модульності (docs/architecture-2026-11-13.md): файли не розростаються мовчки.
// Стеля — сигнал, а не закон (користувач 2026-12-01): мета — модульний код. Не підганяй код під число;
// цілісний файл можна підняти, пояснивши чому. GameScene — диригент, нова логіка йде в src/game/.
const LIMIT = 650;
const EXCEPTIONS = { 'scenes/GameScene.js': 600 }; // етап 14: 598 (кнопки скілів — у game/SkillButtons.js)

const root = join(import.meta.dirname, '..', 'src');
function walk(dir) {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? walk(p) : p.endsWith('.js') ? [p] : [];
  });
}

test('жоден файл src не довший за стелю', () => {
  const tooLong = walk(root)
    .map((p) => ({ file: relative(root, p).replaceAll('\\', '/'), lines: readFileSync(p, 'utf8').split('\n').length }))
    .filter(({ file, lines }) => lines > (EXCEPTIONS[file] ?? LIMIT));
  expect(tooLong).toEqual([]);
});
