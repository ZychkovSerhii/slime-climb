# Бос 6 «Плаксій» і сталактити крику — одразу HD (cell 2). Друкує .js у src/art/sprites/.
# Запуск з кореня репо: python3 docs/art-upscale/mobs/plaksiy.py. Перегенерація затре ручні правки в .js!
# Вигляд свій: білий м'який куб-плакса з 9 щупальцями (3×3, задній ряд темніший), сльози, червоні очі в атаці.
import math
import sys

sys.path.insert(0, 'docs/art-upscale')
from draw import Grid


def emit(key, w, h, palette, frames, comment, anims=None):
    body = ''.join(f"    {n}: [\n" + ''.join(f"      '{r}',\n" for r in rows) + "    ],\n" for n, rows in frames.items())
    pal = '{ ' + ', '.join(f"{k}: 0x{v:06x}" for k, v in palette.items()) + ' }'
    an = ''
    if anims:
        an = '  anims: {\n' + ''.join(f"    {n}: {{ frames: [{', '.join(repr(f) for f in fr)}], fps: {fps}, repeat: -1 }},\n" for n, (fr, fps) in anims.items()) + '  },\n'
    src = (f"{comment}\n// Генератор — docs/art-upscale/mobs/plaksiy.py (перегенерація затре ручні правки).\n\n"
           f"export default {{\n  key: '{key}',\n  w: {w},\n  h: {h},\n  cell: 2,\n  palette: {pal},\n  frames: {{\n{body}  }},\n{an}}};\n")
    open(f'src/art/sprites/{key}.js', 'w').write(src)


W, H = 48, 64
CUBE = (3, 5, 44, 47)  # x0, y0, x1, y1 (включно)


def tentacles(g, phase, raised):
    """9 щупалець 3×3: задній ряд (темніший, коротший), середній, передній. phase хитає кінчики."""
    rows = ((-3, 'T', 9, 0.6), (-1.5, 't', 12, 1.0), (0, 'b', 14, 1.4))  # зсув кореня, колір, довжина, амплітуда
    for r, (dy0, c, ln, amp) in enumerate(rows):
        for i in range(3):
            x0 = 11 + i * 13 + (r - 1) * 2.5
            y0 = CUBE[3] + dy0
            length = ln - (4 if raised else 0)
            for k in range(int(length) + 1):
                t = k / max(length, 1)
                sway = math.sin(phase * math.pi + i * 1.7 + r + t * 2.4) * amp * t * 2.2
                x = x0 + sway
                y = y0 + k
                wdt = 3.2 * (1 - t) + 1.2
                for bx in range(int(-wdt / 2), int(wdt / 2) + 1):
                    g.put(x + bx, y, c)
            g.put(x0 + math.sin(phase * math.pi + i * 1.7 + r + 2.4) * amp * 2.2, y0 + length, 'p' if r == 2 else c)


def cube(g, shake=0):
    x0, y0, x1, y1 = CUBE
    x0 += shake
    x1 += shake
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1):
            # заокруглені кути
            cx = min(x - x0, x1 - x)
            cy = min(y - y0, y1 - y)
            if cx + cy < 3:
                continue
            # об'єм: світло зліва-згори, тінь праворуч і знизу
            v = (x - x0) / (x1 - x0) * 0.55 + (y - y0) / (y1 - y0) * 0.45
            g.g[y][x] = 'W' if v < 0.28 else ('w' if v < 0.62 else ('s' if v < 0.86 else 'S'))
    # відблиск угорі зліва і м'які плями
    for x, y in ((x0 + 4, y0 + 3), (x0 + 5, y0 + 3), (x0 + 4, y0 + 4), (x0 + 7, y0 + 3)):
        g.put(x, y, 'H')
    for x, y in ((x0 + 31, y0 + 9), (x0 + 32, y0 + 9), (x0 + 9, y0 + 33), (x0 + 28, y0 + 37), (x0 + 29, y0 + 37)):
        g.put(x, y, 's')


def face(g, mode, tear, shake=0):
    o = shake
    if mode == 'calm':
        # очі закриті смужками, брови сумно вгору до центру
        for ex in (12, 29):
            g.stamp(ex + o, 21, ['kkkkkkk', ' kkkkk '])
        g.stamp(11 + o, 16, ['kk     ', '  kkk  ', '     kk'][::-1])
        g.stamp(29 + o, 16, ['     kk', '  kkk  ', 'kk     '][::-1])
        # рот — сумна дуга вниз
        g.stamp(19 + o, 35, ['  kkkkk  ', ' k     k ', 'k       k'])
        # сльози: доріжки з-під очей
        for ex in (14, 33):
            for k in range(3 + tear * 2, 9 + tear * 3):
                g.put(ex + o, 23 + k, 'c' if k % 3 else 'C')
            g.stamp(ex - 1 + o, 32 + tear * 3, [' C ', 'CcC', ' C '])
    else:
        # атака / крик: червоні очі, відкритий рот
        big = mode == 'scream'
        for ex in (11, 28):
            g.stamp(ex + o, 18, ['kkkkkkkkk', 'kRRRRRRRk', 'kRrYYrRRk', 'kRrYYrRRk', 'kRRRRRRRk', 'kkkkkkkkk'])
        # злі брови вниз до центру
        g.stamp(10 + o, 14, ['kk        ', ' kkk      ', '    kkk   '])
        g.stamp(28 + o, 14, ['        kk', '      kkk ', '   kkk    '])
        mw, mh = (16, 12) if big else (12, 8)
        mx = 24 - mw // 2 + o
        my = 30
        for y in range(mh):
            for x in range(mw):
                edge = x in (0, mw - 1) or y in (0, mh - 1)
                corner = (x in (0, mw - 1)) and (y in (0, mh - 1))
                if corner:
                    continue
                g.put(mx + x, my + y, 'k' if edge else ('m' if y < mh * 0.55 else 'M'))
        # зуби зверху
        for x in range(2, mw - 2, 3):
            g.put(mx + x, my + 1, 'W')
        if big:  # сльози розлітаються
            for ex, dx in ((8, -1), (39, 1)):
                g.stamp(ex + o + dx, 22, ['C ', 'cC', ' c'])


def horns(g, shake=0):
    # маленькі ріжки пекла на верхніх кутах — щоб не плутати з чужими білими кубами
    for x0, d in ((9, -1), (38, 1)):
        for k in range(6):
            w = 3 - k // 2
            for b in range(w):
                g.put(x0 + shake + d * (k // 2) + b - w // 2, CUBE[1] + 1 - k, 'r' if b == 0 else 'R')


def blush(g, mode, shake=0):
    if mode == 'calm':
        for ex in (8, 34):
            g.stamp(ex + shake, 28, ['ppp', 'ppp'])


def frame(mode, phase=0, tear=0, shake=0):
    g = Grid(W, H)
    tentacles(g, phase, raised=mode != 'calm')
    cube(g, shake)
    horns(g, shake)
    blush(g, mode, shake)
    face(g, mode, tear, shake)
    return g.outline('k').rows()


def plaksiy():
    frames = {
        'calm1': frame('calm', 0, 0),
        'calm2': frame('calm', 1, 1),
        'shoot': frame('shoot', 0.5),
        'scream1': frame('scream', 0, shake=-1),
        'scream2': frame('scream', 1, shake=1),
    }
    pal = {'k': 0x1c1418, 'W': 0xfbf7f2, 'H': 0xffffff, 'w': 0xe6e0dc, 's': 0xc4bcba, 'S': 0x9a9094,
           'b': 0xd8d0cc, 't': 0xb4aaa8, 'T': 0x8a8086, 'p': 0xe0a8b0,
           'c': 0x7cc8f0, 'C': 0xc8ecff, 'R': 0xd0141a, 'r': 0x8a0a10, 'Y': 0xffe07a, 'm': 0x5a0a14, 'M': 0xc0281e}
    emit('plaksiy', 96, 128, pal, frames,
         "// Бос 6 «Плаксій» (пекло): білий куб-плакса з 9 щупальцями (3×3). calm — очі смужками, сльози;\n"
         "// shoot — червоні очі й рот перед вогняною кулею; scream — крик на 55% (кадри трясуться). Свій вигляд, не ґаст Minecraft.",
         {'cry': (['calm1', 'calm2'], 3), 'scream': (['scream1', 'scream2'], 12)})


def stalactite():
    frames = {}
    # spike — кам'яна бурулька вістрям униз; rock — брила з уламками
    g = Grid(12, 32)
    g.poly([(1, 0), (11, 0), (9, 8), (8, 16), (6.6, 31), (5.4, 31), (4, 16), (3, 8)], 'b',
           shade=lambda x, y: 'B' if x < 5 else ('b' if x < 8 else 'd'))
    for x, y in ((5, 4), (6, 10), (5, 15), (7, 6)):
        g.put(x, y, 'h')
    g.put(6, 30, 'h')
    frames['spike'] = g.outline('k').rows()
    g = Grid(12, 32)
    g.ellipse(6, 22, 5.4, 6.4, ['d', 'b', 'B', 'h'])
    g.ellipse(4, 9, 2.4, 2.4, ['d', 'b', 'B'])
    g.ellipse(8, 3, 1.8, 1.8, ['d', 'b'])
    for x, y in ((4, 20), (7, 25), (5, 26)):
        g.put(x, y, 'd')
    frames['rock'] = g.outline('k').rows()
    pal = {'k': 0x120808, 'd': 0x5a4c4a, 'b': 0x9a8c86, 'B': 0xcabcb2, 'h': 0xffb040}  # світлий попіл: бурий губився на фоні пекла
    emit('stalactite', 24, 64, pal, frames,
         "// Сталактит і брила, що падають зі стелі під час крику Плаксія (бос 6). Світлий попелястий камінь з жаром у тріщинах (бурий губився на червоному фоні).")


plaksiy(); stalactite()
print('ok')
