import { describe, expect, test } from 'vitest';
import { BALANCE } from '../src/config/balance.js';
import { HD_BACKGROUNDS } from '../src/art/backgrounds_hd/index.js';
import { BACKGROUNDS } from '../src/art/backgrounds/index.js';
import { HD_SPRITES } from '../src/art/sprites_hd/index.js';
import { validateSprite } from '../src/art/grid.js';
import { RIM, RIM_PX, RIM_SPRITES, dilate, rimFor, rimKey, rimSprite } from '../src/art/rim.js';

const MIN = 3; // WCAG 1.4.11: графіка, без якої не зрозуміти сцену

const rgb = (c) => [(c >> 16) & 255, (c >> 8) & 255, c & 255];
const lum = (c) => {
  const [r, g, b] = c.map((v) => v / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a, b) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
const mix = (top, under, a) => top.map((v, i) => v * a + under[i] * (1 - a));

/** Фон, намальований у масив пікселів (крок 4 px) тим самим кодом, що й у грі. */
function raster(bg) {
  const step = 4;
  const w = Math.ceil(bg.tileW / step);
  const px = Array.from({ length: w * Math.ceil(bg.tileH / step) }, () => [0, 0, 0]);
  let fill = [[0, 0, 0], 1];
  bg.draw({
    fillStyle: (c, a = 1) => { fill = [rgb(c), a]; },
    fillRect: (x, y, rw, rh) => {
      for (let j = Math.ceil(y / step); j * step < Math.min(y + rh, bg.tileH); j++) {
        for (let i = Math.ceil(x / step); i * step < Math.min(x + rw, bg.tileW); i++) {
          if (i >= 0 && j >= 0) px[j * w + i] = mix(fill[0], px[j * w + i], fill[1]);
        }
      }
    },
  }, bg.tileW, bg.tileH);
  return px;
}

describe('Світлий контур темних ворогів (огляд 2026-12-22)', () => {
  const byKey = new Map([...BACKGROUNDS, ...HD_BACKGROUNDS].map((b) => [b.key, b])); // HD замінює тезку, як у грі
  test.each([...byKey.values()].map((b) => [b.key, b]))('контраст контуру з фоном %s — від 3:1 на 99%% пікселів', (_, bg) => {
    const px = raster(bg);
    for (const [type, { color, alpha }] of Object.entries(RIM)) {
      const ratios = px.map((p) => contrast(lum(mix(rgb(color), p, alpha)), lum(p))).sort((a, b) => a - b);
      expect(ratios[Math.floor(ratios.length * 0.01)], type).toBeGreaterThanOrEqual(MIN);
    }
  });

  test('контур — для кажана, ліхтарика й ніндзя; у решти ворогів немає', () => {
    expect(Object.keys(RIM).sort()).toEqual(['bat', 'lantern', 'ninja']);
    for (const type of Object.keys(RIM)) expect(BALANCE.enemies[type], type).toBeDefined();
    expect(rimFor('lion')).toBeNull();
  });

  test('кожен варіант кажана має текстуру контуру', () => {
    const bats = ['cave', 'winter', 'bamboo', 'lava', 'grass', 'hell'].map((b) => BALANCE[b]?.bat?.sprite ?? 'bat');
    for (const key of [...bats, 'lantern', 'ninja']) expect(RIM_SPRITES).toContain(key);
  });

  test('спрайт контуру: ті самі кадри по порядку, полотно ширше на контур і порожню клітинку', () => {
    for (const key of RIM_SPRITES) {
      const s = HD_SPRITES.find((x) => x.key === key);
      const r = rimSprite(s);
      expect(validateSprite(r)).toEqual([]);
      expect(r.key).toBe(rimKey(key));
      expect(Object.keys(r.frames)).toEqual(Object.keys(s.frames));
      expect([r.w, r.h]).toEqual([s.w + 2 * (RIM_PX + s.cell), s.h + 2 * (RIM_PX + s.cell)]);
    }
  });

  test('dilate: рівне кільце навколо клітинки', () => {
    expect(dilate(['k'], 1)).toEqual(['rrr', 'rrr', 'rrr']);
    expect(dilate(['..', '..'], 1)).toEqual(['....', '....', '....', '....']);
  });
});
