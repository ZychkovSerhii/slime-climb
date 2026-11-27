# Генератор HD-слизака 24×24 (етап 1 апскейлу). Основа — hires2.py; очі більші (урок 4 з PLAN.md).
# Друкує src/art/sprites_hd/slime.js: python3 docs/art-upscale/gen_slime_hd.py > src/art/sprites_hd/slime.js
# Після генерації сітку можна правити руками прямо в .js — цей скрипт лише стартова точка.
import math, sys

N = 24
SHAPE = {'idle1': (0.5, 0.10, 0.95, 0.45, 0.40), 'idle2': (0.5, 0.21, 0.95, 0.475, 0.48), 'jump': (0.5, 0.03, 0.97, 0.37, None)}
# око 5×6 клітинок (10×12 px; у 12×12-слизака біле око 8×8 px): зіниця дивиться вправо, блік у зіниці
EYE = [
    '.www.',
    'wwwww',
    'wwwkk',
    'wwkwk',
    'wwkkk',
    '.wkk.',
]
MOUTH = ['k..k', '.kk.']


def mask(kind, scale=1.0):
    cx, top, bot, hw, flat = SHAPE[kind]
    hw *= scale

    def inside(u, v):
        if flat is None:
            b = (bot - top) / 2
            cy = (top + bot) / 2
            return ((u - cx) / hw) ** 2 + ((v - cy) / b) ** 2 <= 1
        if v > bot or v < top:
            return False
        t = (bot - v) / (bot - top)
        w = hw
        if t > flat:
            w = hw * math.sqrt(max(0, 1 - ((t - flat) / (1 - flat)) ** 2))
        if t < 0.07:
            w -= (0.07 - t) * 1.2
        return abs(u - cx) <= w

    return [[inside((x + .5) / N, (y + .5) / N) for x in range(N)] for y in range(N)]


def frame(kind, scale=1.0, mouth=True, outline=True):
    m = mask(kind, scale)
    for y in range(N):
        if 0 < sum(m[y]) <= 3:
            m[y] = [False] * N
    g = [['.'] * N for _ in range(N)]
    ys = [y for y in range(N) if any(m[y])]
    y0, y1 = ys[0], ys[-1]
    INF = 99
    dist = [[0 if not m[y][x] else INF for x in range(N)] for y in range(N)]
    ch = True
    while ch:
        ch = False
        for y in range(N):
            for x in range(N):
                if dist[y][x] == 0:
                    continue
                best = min(dist[y + dy][x + dx] if 0 <= y + dy < N and 0 <= x + dx < N else 0 for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))) + 1
                if best < dist[y][x]:
                    dist[y][x] = best
                    ch = True
    for y in range(N):
        for x in range(N):
            if not m[y][x]:
                continue
            ty = (y - y0) / max(1, y1 - y0)
            e = dist[y][x] / N
            u, v = (x + .5) / N, (y + .5) / N
            lit = 1 - math.hypot((u - 0.36) / 0.50, (v - (y0 / N + 0.20)) / 0.62)
            c = 'M' if lit > 0.55 else 'G'
            if (ty > 0.62 and e < 0.10) or ty > 0.86:
                c = 'g'
            if (ty > 0.72 and e < 0.045) or ty > 0.95:
                c = 'd'
            if e < 0.05 and ty > 0.35 and c in 'GM':
                c = 'g'
            g[y][x] = c
    hx, hy = 0.30, y0 / N + 0.12
    for y in range(N):
        for x in range(N):
            if not m[y][x]:
                continue
            u, v = (x + .5) / N, (y + .5) / N
            if ((u - hx) / 0.075) ** 2 + ((v - hy) / 0.045) ** 2 <= 1:
                g[y][x] = 'L'
    ew, eh = len(EYE[0]), len(EYE)
    eyrow = y0 + int(round((0.26 if kind != 'jump' else 0.30) * (y1 - y0)))
    x1 = int(round(0.5 * N - (0.06 if kind != 'jump' else 0.09) * N * scale)) - ew // 2
    for X in (x1, x1 + ew + 1):
        for dy, r in enumerate(EYE):
            for dx, c in enumerate(r):
                if c != '.':
                    g[eyrow + dy][X + dx] = c
    mx = x1 + ew - 1
    my = eyrow + eh + 1
    for dy, r in enumerate(MOUTH if mouth else []):
        for dx, c in enumerate(r):
            if c != '.':
                g[my + dy][mx + dx] = c
    if not outline:
        return [''.join(r) for r in g]
    out = [row[:] for row in g]
    for y in range(N):
        for x in range(N):
            if g[y][x] == '.':
                for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    X, Y = x + dx, y + dy
                    if 0 <= X < N and 0 <= Y < N and g[Y][X] != '.':
                        out[y][x] = 'k'
                        break
    return [''.join(r) for r in out]


def js():
    lines = [
        "// HD-слизак (апскейл ×2, docs/art-upscale/PLAN.md, етап 1): сітка 24×24 по 2 px у тому самому полотні 48×48.",
        "// Стартову сітку дав docs/art-upscale/gen_slime_hd.py; далі можна правити руками тут.",
        "// Очі більші, ніж у прототипу (характер = великі очі), блік у зіниці; маленька усмішка — свідомо.",
        "import { C } from '../palette.js';",
        "",
        "export default {",
        "  key: 'slime',",
        "  w: 48,",
        "  h: 48,",
        "  cell: 2,",
        "  palette: { k: C.outline, d: 0x17703c, g: C.slimeDark, G: C.slime, L: C.slimeLight, M: 0x62e07c, w: C.white },",
        "  frames: {",
    ]
    for k in ('idle1', 'idle2', 'jump'):
        lines.append(f"    {k}: [")
        for r in frame(k):
            lines.append(f"      '{r}',")
        lines.append("    ],")
    lines += [
        "  },",
        "  anims: {",
        "    idle: { frames: ['idle1', 'idle2'], fps: 2.5, repeat: -1 },",
        "    jump: { frames: ['jump'], fps: 1 },",
        "  },",
        "};",
    ]
    return '\n'.join(lines) + '\n'


if __name__ == '__main__':
    sys.stdout.write(js())
