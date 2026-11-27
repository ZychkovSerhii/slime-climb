# HD-спрайти бамбука (апскейл ×2, етап 3): усе перемальовано з нуля фігурами (draw.py), cell 2, w/h/кадри/анімації старі.
# Запуск з кореня репо: python3 docs/art-upscale/mobs/bamboo.py [key ...] → src/art/sprites_hd/<key>.js.
# Перегенерація затре ручні правки в .js! shuriken і slimeSpit уже cell 2 — не чіпаємо (як candy).
# lionBamboo — не тут: src/art/sprites_hd/lionBamboo.js перефарбовує HD-левицю (як старий lionBamboo — стару).
import math
import sys

sys.path.insert(0, 'docs/art-upscale')
from draw import Grid
from gen_slime_hd import frame as slime_frame

ONLY = set(sys.argv[1:])
OUT = 0x0b1610  # C.outline


def pal_js(p):
    return '{ ' + ', '.join(f"{k}: 0x{v:06x}" for k, v in p.items()) + ' }'


def body_js(frames):
    return ''.join(f"    {n}: [\n" + ''.join(f"      '{r}',\n" for r in rows) + "    ],\n" for n, rows in frames.items())


def emit(key, palette, frames, comment):
    if ONLY and key not in ONLY:
        return
    src = (f"{comment}\n// Генератор — docs/art-upscale/mobs/bamboo.py (перегенерація затре ручні правки). key, w, h, анімації — зі старого файлу.\n"
           f"import base from '../sprites/{key}.js';\n\n"
           f"export default {{\n  ...base,\n  cell: 2,\n  palette: {pal_js(palette)},\n  frames: {{\n{body_js(frames)}  }},\n}};\n")
    open(f'src/art/sprites_hd/{key}.js', 'w').write(src)


# ---------------- бамбукова стіна 30×32: три стебла з колінцями, щілина, листя на внутрішньому краї ----------------
def wall_bamboo():
    W, H = 30, 32
    g = Grid(W, H)
    STALK = 'sLHbbbdd'  # щілина, відблиск, яскравий відблиск, стебло, тінь
    nodes = [6, 22, 14]
    for i, n in enumerate(nodes):
        x0 = i * 8
        for y in range(H):
            for dx, c in enumerate(STALK):
                g.g[y][x0 + dx] = c
            # повздовжні волокна — тонкі, рідко, щоб не рябило
            if (y + i * 5) % 11 == 0:
                g.g[y][x0 + 4] = 'L'
        # колінце: темне кільце + світлий валик під ним, трохи ширше за стебло
        for dx in range(1, 8):
            g.g[n][x0 + dx] = 'n'
            g.g[(n + 1) % H][x0 + dx] = 'N' if dx < 6 else 'b'
        g.g[(n - 1) % H][x0 + 2] = 'H'
        g.g[(n + 2) % H][x0 + 7] = 'd'
    # внутрішній край (x 24–29): щілина, темна смуга й листя, що звисає з колінець донизу-вправо
    for y in range(H):
        g.g[y][24] = 's'
        for x in range(25, 30):
            g.g[y][x] = 'd' if x < 28 else 's'
        if y % 8 in (3, 7):
            g.g[y][28] = 'd'
    leaves = [(3, 0), (12, 1), (19, 0), (27, 1)]
    for y0, k in leaves:
        pts = [(24.5, y0), (29.6, y0 + 2.2 + k), (29.6, y0 + 3.6 + k), (24.5, y0 + 1.6)]
        g.poly(pts, 'l', lambda x, y, y0=y0: 'l' if y <= y0 + 1 + (x - 24) * 0.45 else 'm')
        g.put(24, y0, 'n')
    pal = {'s': 0x13280e, 'd': 0x24481a, 'b': 0x3f7a28, 'L': 0x5c9a3a, 'H': 0x8cc45e, 'n': 0x1a3412, 'N': 0x6fae4a,
           'l': 0x8fd065, 'm': 0x4f9636}
    emit('wallBamboo', pal, {'tile': g.rows()},
         "// HD-бамбукова стіна (етап 3, перемальована): 30×32 по 2 px — три стебла з колінцями, листя на внутрішньому краї.\n"
         "// Як wall.js: внутрішній край праворуч, права стіна віддзеркалюється; тайлиться по вертикалі.")


# ---------------- бамбуковий кілок 20×20: шип бамбука, вістрям праворуч, світлий скісний зріз ----------------
def pole(g, y0, y1, x_end, tip_x, tip_y, node_x):
    """Жердина від стіни (x 0) до скісного зрізу: x_end — де починається зріз, tip — вістря."""
    def shade(x, y):
        t = (y + 0.5 - y0) / (y1 - y0)
        return 'I' if t < 0.22 else ('i' if t < 0.6 else 'j')
    g.poly([(0, y0), (x_end, y0), (tip_x, tip_y), (x_end - 2.5, y1), (0, y1)], 'i', shade)
    # скісний зріз — світла внутрішня порожнина
    g.poly([(x_end - 0.4, y0 + 0.6), (tip_x - 0.6, tip_y), (x_end - 2.6, y1 - 0.4)], 'c')
    g.line(x_end - 1.2, y0 + 1.4, x_end - 2.4, y1 - 1.0, 'C')
    # колінце
    g.line(node_x, y0, node_x, y1 - 0.5, 'j')
    g.line(node_x + 1, y0 + 0.5, node_x + 1, y0 + 1.5, 'I')


def stake():
    g = Grid(20, 20)
    pole(g, 1.0, 10.0, 10.0, 19.6, 5.0, 4)
    pole(g, 11.0, 18.0, 5.0, 12.6, 13.6, 2)
    g.line(0, 10, 0, 11, 'j')
    pal = {'k': OUT, 'j': 0x5e4520, 'i': 0xb08f52, 'I': 0xe6d29a, 'c': 0xf4e8c2, 'C': 0xc9b070}
    emit('stake', pal, {'stake': g.outline('k').rows()},
         "// HD-бамбуковий кілок (етап 3): шип бамбукових стін, той самий розмір і хітбокс, що spike. Вістрям праворуч.")


# ---------------- ніндзя 20×24: темний костюм, червона пов'язка з хвостами, чіпляється за стіну ----------------
SUIT = ['n', 'N', 'N', 'M']


def ninja_frame(throw):
    g = Grid(20, 24)
    # хвости пов'язки позаду (ліворуч), майорять
    g.line(6, 5, 2, 3.5, 'r', 2)
    g.line(6, 6, 1.5, 7.5, 'R', 2)
    # ноги: присів, одна нога впирається в стіну (ліворуч)
    g.line(8, 17, 4.5, 19.5, 'N', 3)
    g.line(4.5, 19.5, 6.5, 22.5, 'N', 2)
    g.line(11.5, 17, 13.5, 20, 'N', 3)
    g.line(13.5, 20, 12.5, 22.5, 'N', 2)
    g.stamp(5, 22, ['nnn'])
    g.stamp(11, 22, ['nnnn'])
    # тулуб
    g.ellipse(10.0, 14.0, 4.4, 4.8, SUIT, bias=0.0)
    g.line(6.2, 16.2, 13.8, 16.2, 'r')  # пояс
    g.line(6.5, 17.2, 13.5, 17.2, 'R')
    g.put(9, 16.2, 'y')
    # руки
    if throw:
        g.line(12.5, 11.5, 18.0, 10.0, 'N', 2)  # рука вперед
        g.stamp(17, 8, ['.m.', 'mIm', '.m.'])  # сюрикен у пальцях
        g.line(7.5, 12, 4.5, 15.5, 'N', 2)
    else:
        g.line(7.5, 12, 4.0, 11.0, 'N', 2)  # хапається за стіну
        g.line(12.5, 12, 15.5, 15.5, 'N', 2)
        g.put(16, 16, 'm')                   # сюрикен напоготові
    # голова-каптур
    g.ellipse(10.5, 6.0, 4.6, 4.4, SUIT, bias=0.05)
    # пов'язка через лоб
    g.line(6.0, 4.6, 15.0, 4.6, 'r')
    g.line(6.0, 5.4, 15.0, 5.4, 'R')
    g.put(7, 4.6, 'o')
    # щілина для очей: шкіра й очі, дивиться праворуч
    g.stamp(9, 6, ['sssssss'])
    g.stamp(9, 7, ['sssssss'])
    g.stamp(10, 6, ['we.we'])
    g.stamp(10, 7, ['kk.kk'])
    g.line(8, 8.4, 15, 8.4, 'n')
    return g.outline('k').rows()


def ninja():
    pal = {'k': OUT, 'n': 0x15161f, 'N': 0x2c2f44, 'M': 0x4a4f6e, 'r': 0xc23b3b, 'R': 0x7e2026, 'o': 0xef7a6a,
           's': 0xe0b48a, 'w': 0xffffff, 'e': 0xffffff, 'm': 0x8a9aa0, 'I': 0xd8e2e6, 'y': 0xd8b04a}
    emit('ninja', pal, {'idle': ninja_frame(False), 'throw': ninja_frame(True)},
         "// HD-ніндзя (етап 3, перемальований): 20×24 по 2 px. Дивиться в коридор (праворуч); на правій стіні віддзеркалюється.\n"
         "// idle — чіпляється за стіну, throw — кидок сюрикена.")


# ---------------- дим 24×24: клуби з об'ємом, без контуру ----------------
SMOKE = ['d', 's', 's', 'S', 'W']


def smoke_frame(blobs):
    g = Grid(24, 24)
    for cx, cy, r in blobs:
        g.ellipse(cx, cy, r, r * 0.92, SMOKE, bias=0.1)
    return g.rows()


def smoke():
    p1 = [(12, 14, 7.0), (7, 11, 4.4), (16.5, 10, 4.6), (11, 7.5, 3.6), (18, 16, 3.4), (5.5, 16.5, 3.4)]
    p2 = [(12, 13, 7.6), (5.5, 10, 4.2), (18, 9, 4.4), (12, 5.6, 3.8), (19.5, 16, 3.8), (4.5, 16, 3.8), (12, 19.5, 3.4), (2.0, 4.0, 1.4), (21.5, 3.5, 1.2)]
    pal = {'d': 0x6c767c, 's': 0x9aa3a8, 'S': 0xc4cbce, 'W': 0xe6eaec}
    emit('smoke', pal, {'puff1': smoke_frame(p1), 'puff2': smoke_frame(p2)},
         "// HD-дим ніндзі (етап 3): клуби з об'ємом, 24×24 по 2 px, без контуру (як старий).")


# ---------------- ліхтарик-дух 18×22: паперовий ліхтар з ребрами, вогник усередині, китиця ----------------
def lantern_frame(inner, hot):
    g = Grid(18, 22)
    # дужка й верхня кришка
    g.line(9, 0, 9, 1, 'D')
    g.stamp(6, 2, ['DDDDDD'])
    g.stamp(5, 3, ['DddddDD'.replace('d', 'D')])
    # паперове тіло
    g.ellipse(9, 10.5, 7.6, 6.6, ['R', 'r', 'r', 'p'], bias=0.0)
    # сяйво зсередини
    g.ellipse(9, 10.8, 4.6, 4.2, [inner], only='rpR')
    g.ellipse(9, 11.0, 2.4, 2.4, [hot])
    # ребра каркаса
    for y in (6.5, 10.5, 14.5):
        for x in range(18):
            c = g.get(x, int(y))
            if c != '.':
                g.put(x, y, 'D' if c in 'rRp' else 'R')
    for x in (4.5, 13.5):
        for y in range(5, 17):
            if g.get(int(x), y) not in '.':
                g.put(x, y, 'D' if g.get(int(x), y) in 'rRp' else 'R')
    # нижня кришка й китиця
    g.stamp(5, 17, ['DDDDDDDD'])
    g.stamp(6, 18, ['DDDDDD'])
    g.line(9, 19, 9, 21, 'y', 2)
    g.put(8, 21, 'Y')
    return g.outline('k').rows()


def lantern():
    pal = {'k': OUT, 'D': 0x5a1c16, 'R': 0x822a20, 'r': 0xd2483a, 'p': 0xee7a5e, 'f': 0xffd34a, 'F': 0xfff2b0, 'w': 0xffffff,
           'y': 0xd8a03a, 'Y': 0xffe08a}
    emit('lantern', pal, {'glow1': lantern_frame('r', 'f'), 'glow2': lantern_frame('f', 'F'), 'blink': lantern_frame('F', 'w')},
         "// HD-ліхтарик-дух (етап 3): паперовий ліхтар 18×22 по 2 px. glow1/glow2 — вогник тремтить, blink — спалах перед вибухом.")


# ---------------- слимаки: спільне тіло (Коля 48×32, малі 32×24) ----------------
def slug_body(g, x0, x1, yb, hb, head_r, ramp, belly, bellyD, wave, mouth=None, stalks=None, eye_h=0.0, light='L'):
    """Тіло слимака мордою праворуч: x0..x1 — хвіст..ніс, yb — низ, hb — висота спини, head_r — радіус голови.
    stalks — x ріжок; eye_h — висота ріжок над головою (0 — втягнуті)."""
    W = x1 - x0
    hx, hy = x1 - head_r * 0.9, yb - hb * 0.95
    # ріжки-очі ззаду голови (малюємо першими: голова перекриє основу)
    if stalks:
        for i, sx in enumerate(stalks):
            tx, ty = sx + i * 1.4, hy - head_r * 0.6 - eye_h
            g.line(sx, hy - head_r * 0.6, tx, ty, ramp[1], 2)
            g.ellipse(tx + 0.5, ty - 0.6, 1.9, 1.9, ['W'])
    # тулуб — крапля: товстий біля голови, тоншає до хвоста
    def shade(x, y):
        t = (y + 0.5 - (yb - hb)) / hb
        return light if t < 0.14 else (ramp[2] if t < 0.78 else ramp[0])
    pts = [(x0, yb), (x0 + W * 0.12, yb - hb * 0.42), (x0 + W * 0.42, yb - hb * 0.78), (hx - head_r * 0.3, yb - hb), (hx, yb - hb * 0.7), (x1, yb - hb * 0.25), (x1 - 0.5, yb)]
    g.poly(pts, ramp[2], shade)
    g.ellipse(hx, hy, head_r, head_r * 0.92, ramp, bias=0.1)
    # блиск слизу на спині
    g.line(x0 + W * 0.3, yb - hb * 0.55, x0 + W * 0.55, yb - hb * 0.82, 'L')
    g.put(hx - head_r * 0.4, hy - head_r * 0.55, 'L')
    # підошва: світла смуга і хвиля (crawl2)
    for x in range(int(x0) + 1, int(x1)):
        if g.get(x, int(yb) - 1) != '.':
            g.put(x, yb - 1, belly if not (wave and (x - int(x0)) % 6 in (0, 1)) else bellyD)
    for x in range(int(x0) + 2, int(x1) - 1):
        g.put(x, yb, bellyD if not (wave and (x - int(x0)) % 6 in (3, 4)) else '.')
    # зіниці (дивляться праворуч) — після тіла, щоб не перекрило
    if stalks:
        for i, sx in enumerate(stalks):
            tx, ty = sx + i * 1.4, hy - head_r * 0.6 - eye_h
            g.stamp(int(tx + 0.5 + 0.5), int(ty - 0.6 + 0.5) - 1, ['k', 'k'])
            g.put(tx - 0.2, ty - 1.4, 'w')
    # рот
    if mouth:
        mx, my = x1 - 1.8, hy + head_r * 0.35
        for dx, dy in mouth:
            g.put(mx + dx, my + dy, 'm')
    return hx, hy


KOLYA = ['d', 'P', 'P', 'M']
MOUTH_SMALL = [(0, 0), (-1, 0)]
MOUTH_OPEN = [(0, 0), (-1, 0), (0, 1), (-1, 1), (-2, 1)]


def kolya_frame(kind):
    g = Grid(48, 32)
    wave = kind in ('crawl2', 'breathe')
    eye_h = {'squeeze': 2.0, 'crawl2': 4.8}.get(kind, 6.0)
    yb = 29 if kind != 'squeeze' else 29
    hb = 15 if kind != 'squeeze' else 12
    mouth = {'crawl1': MOUTH_SMALL, 'crawl2': MOUTH_SMALL, 'squeeze': None, 'breathe': MOUTH_OPEN, 'eat': None}[kind]
    x0 = 1 if kind != 'squeeze' else 5
    hx, hy = slug_body(g, x0, 47, yb, hb, 8.2, KOLYA, 'b', 'd', wave, mouth, stalks=[34, 41], eye_h=eye_h)
    if kind == 'eat':  # широкий рот унизу морди, жує
        g.poly([(39, yb - 4.5), (46.8, yb - 6.5), (46.8, yb - 1.5), (40, yb - 1.2)], 'm')
        g.line(41, yb - 4.6, 46, yb - 5.8, 't')
    if kind == 'squeeze':  # стиснувся: зморшки на спині
        for x in (14, 20, 26):
            g.line(x, yb - hb * 0.55, x + 1.2, yb - hb * 0.25, 'd')
    # рум'янець і крапля слизу позаду
    g.put(hx + 2.5, hy + 1.6, 'B'); g.put(hx + 3.5, hy + 1.6, 'B')
    g.put(x0 + 0.5, yb, 'o'); g.put(x0 + 1.5, yb, 'o')
    return g.outline('k').rows()


def kolya():
    pal = {'k': OUT, 'd': 0xc97f98, 'P': 0xf3b0c4, 'M': 0xf8c6d6, 'L': 0xffe0ea, 'b': 0xfad0dc, 'W': 0xffffff, 'w': 0xffffff,
           'm': 0x8a2a4a, 't': 0xffffff, 'B': 0xef8aa8, 'o': 0xd65d9a}
    emit('kolya', pal, {k: kolya_frame(k) for k in ('crawl1', 'crawl2', 'squeeze', 'breathe', 'eat')},
         "// HD-бос «Слимак Коля» (етап 3, перемальований): 48×32 по 2 px — рожевий слимак без мушлі з ріжками-очима.\n"
         "// Дивиться праворуч; коли повзе ліворуч, код віддзеркалює. Кадри й анімації — як у старого.")


def slug_frame(kind, wave):
    g = Grid(32, 24)
    if kind == 'biter':
        hx, hy = slug_body(g, 1, 31, 22, 12, 5.6, ['d', 'P', 'P', 'M'], 'b', 'd', wave, None, stalks=[22, 27], eye_h=3.4)
        # паща з зубками
        g.poly([(25.5, hy + 1.0), (31.0, hy + 0.2), (31.0, hy + 4.2), (26.0, hy + 3.4)], 'm')
        for x in (27, 29):
            g.put(x, hy + 1.2, 't'); g.put(x + 1, hy + 3.4, 't')
        g.line(22, hy - 2.6, 25.5, hy - 1.2, 'd')  # сердиті брови
    else:
        hx, hy = slug_body(g, 1, 31, 22, 12, 5.6, ['q', 'Q', 'Q', 'U'], 'u', 'q', wave, None, stalks=[22, 27], eye_h=3.4, light='V')
        # круглий рот-трубка з краплею слизу
        g.ellipse(30.0, hy + 1.6, 1.8, 2.0, ['q'])
        g.ellipse(30.2, hy + 1.6, 1.0, 1.2, ['o'])
        for x, y in ((12, 14), (17, 12), (8, 17)):  # плямки
            g.put(x, y, 'q')
    return g.outline('k').rows()


def slug():
    pal = {'k': OUT, 'd': 0x8a4a5c, 'P': 0xc97f98, 'M': 0xe09aae, 'L': 0xffd0dc, 'b': 0xf3b0c4, 'W': 0xffffff, 'w': 0xffffff,
           'm': 0x5a1428, 't': 0xfff4e0, 'q': 0x8e5ea6, 'Q': 0xc89ad8, 'U': 0xdcb8e8, 'V': 0xf0dcf6, 'u': 0xe6caf0, 'o': 0xd65d9a}
    emit('slug', pal, {'biter1': slug_frame('biter', False), 'biter2': slug_frame('biter', True),
                       'spitter1': slug_frame('spitter', False), 'spitter2': slug_frame('spitter', True)},
         "// HD-малі слимаки Колі (етап 3): кусака (рожевий, паща з зубками) і личинка-стрілець (бузкова, рот-трубка). 32×24 по 2 px.\n"
         "// Дивляться праворуч, код віддзеркалює.")


# ---------------- «Личинка-помічник» 13×10 (полотно 27×21, сітка 26×20 по центру) ----------------
def larva_frame(spit):
    g = Grid(13, 10)
    for i, (cx, r) in enumerate(((3.0, 2.4), (5.6, 2.8), (8.4, 3.0))):
        g.ellipse(cx, 6.0, r, 2.8, ['L', 'l', 'l', 'h'], bias=0.05)
    g.ellipse(10.6, 5.0, 2.2, 2.4, ['L', 'l', 'h'], bias=0.15)  # голова
    for x in (4, 7):  # перетяжки сегментів
        g.line(x, 4.5, x, 7.5, 'L')
    g.put(10.6, 3.6, 'w'); g.put(11.6, 3.6, 'w')
    g.put(11.0, 4.0, 'k'); g.put(12.0, 4.0, 'k')
    if spit:
        g.put(12.4, 5.6, 'm'); g.put(12.4, 6.4, 'm')
    else:
        g.put(12.2, 6.0, 'L')
    return g.outline('k').rows()


def larva():
    pal = {'k': OUT, 'l': 0xf2e6c4, 'L': 0xc2b07e, 'h': 0xfffaea, 'w': 0xffffff, 'm': 0xd65d9a}
    emit('larva', pal, {'idle': larva_frame(False), 'spit': larva_frame(True)},
         "// HD-«Личинка-помічник» (етап 3): 13×10 по 2 px (26×20 по центру полотна 27×21 — 27 на 2 не ділиться).")


# ---------------- скін «Я КОЛЯ» 24×24: HD-слизак рожевий, без очей на тілі — очі на ріжках ----------------
REMAP = {'d': 'D', 'g': 'g', 'G': 'G', 'M': 'M', 'L': 'L'}


def slime_kolya_frame(kind):
    rows = slime_frame(kind, mouth=True, outline=False)
    g = Grid(24, 24)
    g.g = [[REMAP.get(c, c) for c in r] for r in rows]
    inner = [(x, y) for y in range(24) for x in range(24) if g.get(x, y) in 'wk']
    mouth_top = max(y for _, y in inner) - 1
    for x, y in inner:  # великі очі слизака прибираємо — у Колі очі на ріжках
        if y < mouth_top:
            g.g[y][x] = 'G'
    body = [(x, y) for y in range(24) for x in range(24) if g.get(x, y) != '.']
    top = min(y for _, y in body)
    cx = 11.5
    spread = 4.0 if kind != 'jump' else 5.0
    h = {'idle1': 4.4, 'idle2': 3.4, 'jump': 5.0}[kind]
    for s in (-1, 1):
        bx = cx + s * spread * 0.6
        tx, ty = cx + s * spread, max(2.0, top - h + 1.5)
        g.line(bx, top + 1, tx, ty, 'g', 2)
        g.ellipse(tx + 0.5, ty - 0.4, 1.9, 1.9, ['w'])
        g.stamp(int(tx + 1), int(ty - 1), ['k', 'k'])
    # рум'янець
    g.put(7, mouth_top + 1, 'B'); g.put(16, mouth_top + 1, 'B')
    return g.outline('k').rows()


def slime_kolya():
    pal = {'k': OUT, 'D': 0xa8607a, 'g': 0xc97f98, 'G': 0xf3b0c4, 'M': 0xf8c6d6, 'L': 0xffe0ea, 'w': 0xffffff, 'B': 0xef8aa8}
    emit('slimeKolya', pal, {k: slime_kolya_frame(k) for k in ('idle1', 'idle2', 'jump')},
         "// HD-скін «Я КОЛЯ» (етап 3): HD-слизак (форма з gen_slime_hd.py) рожевий, очі — на ріжках, усмішка лишилась.")


# ---------------- бамбукова миша 20×14: як HD-кажан, зелена, з листочками на крилах ----------------
FUR = ['o', 'p', 'q', 'Q']


def wing(g, pts, bones, shoulder):
    top = min(p[1] for p in pts)
    g.poly(pts, 'P', shade=lambda x, y: 'W' if y < top + 1.6 else 'P')
    for bx, by in bones:
        g.line(shoulder[0], shoulder[1], bx, by, 'b')


def bat_frame(up):
    g = Grid(20, 14)
    if up:
        L = [(9.0, 6.0), (5.0, 3.0), (1.2, 1.2), (1.0, 7.6), (2.6, 6.6), (3.8, 8.2), (5.2, 7.2), (9.0, 10.6)]
        bones = [(1.6, 1.8), (3.6, 7.6)]
        leaves = [(1, 0), (2, 1), (1, 1)]
    else:
        L = [(9.0, 6.0), (5.0, 5.4), (2.6, 5.8), (1.0, 7.6), (1.4, 12.6), (2.8, 11.0), (4.0, 12.2), (5.2, 10.4), (9.0, 11.4)]
        bones = [(1.6, 12.0), (4.0, 11.6)]
        leaves = [(1, 12), (2, 13), (1, 13)]
    sh = (7.2, 7.4)
    wing(g, L, bones, sh)
    wing(g, [(20 - x, y) for x, y in L], [(20 - x, y) for x, y in bones], (20 - sh[0], sh[1]))
    for e in ((10, 9.8, 3.5, 3.4), (10, 6.0, 4.0, 3.7)):
        g.ellipse(*e, ['k'])
    g.poly([(6.2, 5.6), (6.5, 0.3), (10.0, 3.8)], 'k')
    g.poly([(13.8, 5.6), (13.5, 0.3), (10.0, 3.8)], 'k')
    g.ellipse(10, 9.8, 2.9, 2.8, FUR, bias=-0.15)
    # вуха — листочки бамбука
    g.poly([(6.8, 5.4), (7.0, 1.0), (9.4, 3.8)], 'l')
    g.poly([(13.2, 5.4), (13.0, 1.0), (10.6, 3.8)], 'l')
    g.put(7, 3, 'e'); g.put(12, 3, 'e')
    g.ellipse(10, 6.0, 3.4, 3.1, FUR)
    g.stamp(7, 5, ['wr', 'rR'])
    g.stamp(11, 5, ['wr', 'rR'])
    g.stamp(9, 7, ['kk', 'ww'])
    # листочки на кінчиках крил і посеред перетинки
    for x, y in leaves:
        g.put(x, y, 'l'); g.put(19 - x, y, 'l')
    for x, y in ((4, 4 if up else 9), (5, 5 if up else 10)):
        g.put(x, y, 'L'); g.put(19 - x, y, 'L')
    return g.outline().rows()


def bat_bamboo():
    pal = {'k': OUT, 'o': 0x13280e, 'p': 0x24481a, 'q': 0x335f24, 'Q': 0x4f8a34, 'b': 0x1a3412, 'P': 0x3f7a28, 'W': 0x6fae4a,
           'l': 0x9ad86a, 'L': 0x7cc25a, 'e': 0x4f8a34, 'r': 0xe23b3b, 'R': 0x8a1a2a, 'w': 0xffffff}
    emit('batBamboo', pal, {'up': bat_frame(True), 'down': bat_frame(False)},
         "// HD-бамбукова миша (етап 3): форма HD-кажана (mobs/bat.py), зелена, вуха-листочки й листя на крилах. 20×14 по 2 px.")


wall_bamboo()
stake()
ninja()
smoke()
lantern()
kolya()
slug()
larva()
slime_kolya()
bat_bamboo()
