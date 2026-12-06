// Туман бамбука запечено у фон (perf, 2026-12-06): два окремі прозорі шари на весь екран коштували ~25% кадру
// (бот: бамбук 45–47 fps, без туману 60). Сторож: туман малюється в текстуру bgBamboo, окремої плитки 'fog' немає.
import { describe, expect, test } from 'vitest';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { BACKGROUNDS } from '../src/art/backgrounds/index.js';
import { HD_BACKGROUNDS } from '../src/art/backgrounds_hd/index.js';
import { FOG } from '../src/art/backgrounds/bambooFog.js';
import { BALANCE } from '../src/config/balance.js';

function alphaGraphics() {
  const rects = [];
  let color = null;
  let alpha = 1;
  return {
    rects,
    fillStyle(c, a = 1) {
      color = c;
      alpha = a;
      return this;
    },
    fillRect(x, y, w, h) {
      rects.push({ x, y, w, h, color, alpha });
      return this;
    },
  };
}

describe.each([
  ['SD', BACKGROUNDS],
  ['HD', HD_BACKGROUNDS],
])('туман бамбука (%s)', (_name, list) => {
  const bg = list.find((b) => b.key === 'bgBamboo');

  test('запечений у фон: клапті туману кольором FOG.color з прозорістю шарів', () => {
    const g = alphaGraphics();
    bg.draw(g, bg.tileW, bg.tileH);
    const fog = g.rects.filter((r) => r.color === FOG.color);
    expect(fog.length).toBeGreaterThan(50);
    const maxLayer = Math.max(...FOG.layers.map((l) => l.alpha));
    for (const r of fog) {
      expect(r.alpha).toBeGreaterThan(0);
      expect(r.alpha).toBeLessThanOrEqual(maxLayer);
    }
    // обидва шари: прозорості з різних шарів
    const alphas = new Set(fog.map((r) => r.alpha.toFixed(4)));
    expect(alphas.size).toBeGreaterThanOrEqual(FOG.layers.length);
  });

  test('без окремої плитки туману (вона малювалась на весь екран двічі за кадр)', () => {
    expect(list.find((b) => b.key === 'fog')).toBeUndefined();
  });
});

test('шарів туману в сцені немає: ні сутності Fog, ні налаштувань шарів у балансі', () => {
  expect(existsSync(join(import.meta.dirname, '..', 'src', 'entities', 'Fog.js'))).toBe(false);
  expect(BALANCE.bamboo.fog).toBeUndefined();
});
