// Фідбек-14 етап 1: кожен ворожий снаряд з голого Projectile мусить мати власний type,
// інакше в статистиці удар запишеться ключем текстури (два різні вороги з 'hellBall' злипнуться).
import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';

const dir = new URL('../src/entities/', import.meta.url);
const files = readdirSync(dir).filter((f) => f.endsWith('.js'));

describe('ворожі снаряди з власним type', () => {
  for (const f of files) {
    const src = readFileSync(new URL(f, dir), 'utf8');
    for (const [, v] of src.matchAll(/enemyProjectiles\.add\((\w+)\)/g)) {
      if (!src.includes(`const ${v} = new Projectile(`)) continue;
      test(`${f}: ${v}.type`, () => expect(src).toContain(`${v}.type = '`));
    }
  }
  test('сторож бачить хоча б один такий снаряд', () => {
    const n = files.filter((f) => readFileSync(new URL(f, dir), 'utf8').includes('= new Projectile(')).length;
    expect(n).toBeGreaterThan(0);
  });
});
