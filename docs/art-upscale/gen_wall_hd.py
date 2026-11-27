# Генератор HD-стіни печери 30×32 клітинок по 2 px (етап 1). Основа — wall_new з env.py,
# край слизу спрощено (урок 6: строкатий край рябить на русі) — довгі однотонні смуги.
# python3 docs/art-upscale/gen_wall_hd.py > src/art/sprites_hd/wall.js ; далі можна правити сітку руками.
import sys
W, H, BW, RH = 30, 32, 26, 8
g = [['S'] * W for _ in range(H)]
for by in range(0, H, RH):
    off = 0 if (by // RH) % 2 == 0 else 6
    cuts = sorted({(off + i * 13) % BW for i in range(3)})
    for y in range(by, by + RH):
        yy = y - by
        for x in range(BW):
            if yy == RH - 1 or x in cuts: g[y][x] = 's'; continue
            left = x - 1 in cuts or x == 0
            right = x + 1 in cuts or x == BW - 1
            if yy == 0: g[y][x] = 'h' if right else 'H'
            elif yy == 1: g[y][x] = 'h'
            elif yy == RH - 2: g[y][x] = 'T'
            elif left: g[y][x] = 'h'
            elif right: g[y][x] = 'T'
for x, y in [(5, 3), (6, 4), (6, 5), (18, 12), (19, 13), (19, 14), (20, 14), (9, 21), (10, 22), (22, 28), (23, 29)]:
    g[y][x] = 'c'
for x, y in [(3, 4), (15, 19), (11, 27), (21, 5)]:
    g[y][x] = 'T'; g[y][x + 1] = 'T'
for x0, y0, n in [(2, 8, 4), (9, 16, 5), (1, 24, 3), (14, 0, 4), (20, 24, 4)]:
    for i in range(n):
        g[y0][x0 + i] = 'M' if i % 2 else 'm'
        if i in (1, n - 2): g[y0 + 1][x0 + i] = 'm'
    g[y0][x0 + 1] = 'N'
# край: мох (26–27) і слиз (28–29) — спокійні смуги, кілька плям
for y in range(H):
    g[y][26] = 'm' if 8 <= y % 16 < 13 else 'M'
    g[y][27] = 'M'
    g[y][28] = 'o'
    g[y][29] = 'L' if y % 16 in (2, 3, 4) else 'o'
for y0 in (5, 19):  # патьоки слизу на камінь
    for i in range(3): g[y0 + i][25] = 'o'
    g[y0 + 3][25] = 'O'
    for i in range(2): g[y0 + i][24] = 'O'
rows = [''.join(r) for r in g]
out = """// HD-стіна печери (апскейл ×2, docs/art-upscale/PLAN.md, етап 1): 30×32 клітинок по 2 px у тому самому полотні 60×64.
// Стартову сітку дав docs/art-upscale/gen_wall_hd.py; правити можна прямо тут. Внутрішній край праворуч
// (мох + смуга слизу), права стіна віддзеркалюється. Плитка тайлиться по вертикалі (4 ряди цегли по 8).
import { C } from '../palette.js';

const tile = [
""" + ''.join(f"  '{r}',\n" for r in rows) + """];

export default {
  key: 'wall',
  w: 60,
  h: 64,
  cell: 2,
  palette: {
    s: C.stoneDark, S: C.stone, h: C.stoneLight, H: 0x617d6b, T: 0x2a3a31, c: 0x16201b,
    m: C.moss, M: C.mossLight, N: 0x7fc95a, o: C.ooze, O: 0x5cc24a, L: C.slimeLight,
  },
  frames: { tile },
};
"""
sys.stdout.write(out)
