// Патч 2026-12-21, етап Д: подарунки в довіднику — про кожен біом, і кожен подарунок, що падає в грі, має свій запис.
import { expect, test } from 'vitest';
import { buildCodex, BIOMES } from '../src/systems/Codex.js';
import { giftConfig } from '../src/systems/Biome.js';

test('картка кожного біому каже про подарунок', () => {
  const codex = buildCodex();
  for (const biome of Object.keys(BIOMES)) {
    const card = codex.find((e) => e.id === `biome:${biome}`);
    expect(card, biome).toBeTruthy();
    expect(card.facts.some((f) => /подарун/i.test(f) || f.includes(giftConfig(biome)?.name ?? '—')), biome).toBe(true);
  }
});

test('кожен біом з подарунком у грі має запис gift:<біом> з тим самим спрайтом', () => {
  const codex = buildCodex();
  for (const biome of Object.keys(BIOMES)) {
    const cfg = giftConfig(biome);
    if (!cfg) continue;
    const e = codex.find((x) => x.id === `gift:${biome}`);
    expect(e, biome).toBeTruthy();
    expect(e.sprite).toBe(cfg.sprite);
  }
});
