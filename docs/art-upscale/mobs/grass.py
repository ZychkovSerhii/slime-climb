# HD-спрайти трави (апскейл ×2, етап 5): усе перемальовано з нуля фігурами (draw.py), cell 2, w/h/кадри/анімації старі.
# Запуск з кореня репо: python3 docs/art-upscale/mobs/grass.py [key ...] → src/art/sprites_hd/<key>.js.
# Перегенерація затре ручні правки в .js! arrow уже cell 2 — не чіпаємо.
import math
import random
import sys

sys.path.insert(0, 'docs/art-upscale')
from draw import Grid

ONLY = set(sys.argv[1:])
OUT = 0x0b1610  # C.outline


def pal_js(p):
    return '{ ' + ', '.join(f"{k}: 0x{v:06x}" for k, v in p.items()) + ' }'


def body_js(frames):
    return ''.join(f"    {n}: [\n" + ''.join(f"      '{r}',\n" for r in rows) + "    ],\n" for n, rows in frames.items())


def emit(key, palette, frames, comment):
    if ONLY and key not in ONLY:
        return
    src = (f"{comment}\n// Генератор — docs/art-upscale/mobs/grass.py (перегенерація затре ручні правки). key, w, h, анімації — зі старого файлу.\n"
           f"import base from '../sprites/{key}.js';\n\n"
           f"export default {{\n  ...base,\n  cell: 2,\n  palette: {pal_js(palette)},\n  frames: {{\n{body_js(frames)}  }},\n}};\n")
    open(f'src/art/sprites_hd/{key}.js', 'w').write(src)


def eye(g, x, y, look=1):
    """Око 2×2 з відблиском, як у HD-мобів."""
    g.stamp(x, y, ['ww', 'wp'] if look > 0 else ['ww', 'pw'])


# ---------------- трав'яна стіна 30×32: земля з камінцями й корінцями, внутрішній край — трава ----------------
def wall_grass():
    W, H = 30, 32
    rnd = random.Random(5)
    g = Grid(W, H)
    # земля: плавний шум у 3 тони (тайлиться по вертикалі — синус від y з періодом H)
    for y in range(H):
        for x in range(23):
            v = (math.sin(x * 0.7 + 2 * math.pi * y / H * 2) + math.sin(x * 0.31 - 2 * math.pi * y / H * 3 + 1.7)
                 + 0.8 * math.sin(2 * math.pi * y / H * 5 + x * 1.3))
            g.g[y][x] = 'd' if v < -0.9 else ('l' if v > 1.1 else 'D')
    # корінці: тонкі темні звивисті лінії
    for x0, y0, ln in ((2, 3, 9), (14, 17, 8), (7, 24, 6)):
        x = x0
        for i in range(ln):
            y = (y0 + i) % H
            x += (1 if i % 3 == 0 else 0) - (1 if i % 5 == 4 else 0)
            g.g[y][x] = 'r'
    # камінці 3×2 з відблиском і тінню
    for x, y in ((3, 8), (15, 4), (9, 14), (18, 22), (4, 27), (12, 29)):
        g.stamp(x, y % H, ['PpP', 'Pqp', '.PP'])
        g.put(x + 1, (y - 1) % H, 'd')
    # пісок цятками
    for _ in range(16):
        x, y = rnd.randrange(0, 21), rnd.randrange(0, H)
        if g.g[y][x] in 'Dl':
            g.g[y][x] = 's'
    # край: темна смуга землі під травою, далі трава
    for y in range(H):
        g.g[y][21] = 'd'
        g.g[y][22] = 'd' if y % 4 else 'D'
        for x in range(23, W):
            g.g[y][x] = 'g'
        # стеблинки: довжина хвилею, повторюється кожні 8 рядків (тайл 32)
        k = y % 8
        tip = [29, 27, 30, 28, 29, 26, 30, 28][k]
        for x in range(23, min(tip, W)):
            g.g[y][x] = 'G' if (x + y) % 3 else 'g'
        if tip < W:
            for x in range(tip, W):
                g.g[y][x] = '.'
        g.g[y][min(tip, W) - 1] = 'L'
        if k in (0, 3, 6):
            g.g[y][min(tip, W) - 2] = 'L'
        g.g[y][23] = 'g'
        # корінь трави заходить у землю
        if k == 2:
            g.g[y][21] = 'g'
            g.g[y][20] = 'g' if g.g[y][20] != 'P' else 'P'
    # квіточка на краю раз на тайл
    g.put(26, 12, 'y'); g.put(25, 12, 'Y'); g.put(26, 11, 'Y'); g.put(26, 13, 'Y'); g.put(27, 12, 'Y')
    pal = {'d': 0x34220f, 'D': 0x553820, 'l': 0x6e4c2a, 'r': 0x281808, 's': 0xb8965c, 'P': 0x5a564e, 'p': 0x8a857a, 'q': 0xb8b2a4,
           'g': 0x3e5e1e, 'G': 0x5e7f24, 'L': 0x9ab840, 'y': 0xe8c838, 'Y': 0xf4efd8}
    emit('wallGrass', pal, {'tile': g.rows()},
         "// HD-трав'яна стіна (етап 5, перемальована): 30×32 по 2 px — земля з камінцями, корінцями й піском, внутрішній край — трава.\n"
         "// Як wall.js: внутрішній край праворуч, права стіна віддзеркалюється; тайлиться по вертикалі.")


# ---------------- колючий кущ 20×20: шип трави, колючками праворуч, з ягідками ----------------
def thorn_bush():
    g = Grid(20, 20)
    # гілки з колючками (позаду листя)
    for x0, y0, x1, y1 in ((2, 10, 18.5, 10), (3, 6, 16.5, 3.5), (3, 14, 16.5, 16.5), (5, 8, 14, 6.4), (5, 12, 14, 13.8)):
        g.line(x0, y0, x1, y1, 't', 2)
    # листяна куля, притулена до стіни
    g.ellipse(4.5, 10, 9.0, 8.6, ['m', 'g', 'G', 'G', 'L'], bias=0.05)
    for x, y in ((3, 4), (7, 6), (2, 9), (6, 13), (9, 10), (4, 16), (10, 4)):
        if g.get(x, y) in 'gGL':
            g.put(x, y, 'm')
            g.put(x + 1, y - 1, 'L' if g.get(x + 1, y - 1) in 'gG' else g.get(x + 1, y - 1))
    # колючки: пари світлих вістр на гілках поза кулею
    for x, y, d in ((18.5, 10, 0), (16.5, 3.5, -1), (16.5, 16.5, 1), (15, 10, -1), (15, 10, 1), (13.5, 5, -1), (13.5, 15, 1)):
        g.put(x, y, 'w')
        g.put(x - 1, y, 'w')  # вістря на 2 клітинки — на 1:1 читається
        if d:
            g.put(x - 1, y + d, 'T')
    for x, y in ((17, 9), (17, 11)):
        g.put(x, y, 'T')
    # ягоди з відблиском
    for x, y in ((8, 7), (11, 11), (6, 15), (3, 5)):
        g.stamp(x, y, ['bh', 'Bb'])
    pal = {'k': OUT, 'm': 0x223a14, 'g': 0x3e5e1e, 'G': 0x5a7e26, 'L': 0x8cae3e, 't': 0x5a3218, 'T': 0x8a4e2a, 'w': 0xe8dcb0,
           'b': 0xc8324a, 'B': 0x7a1a2a, 'h': 0xffb0b8}
    emit('thornBush', pal, {'thornBush': g.outline('k').rows()},
         "// HD-колючий кущ (етап 5): шип трав'яних стін (розмір і хітбокс як spike). Листяна куля біля стіни, колючі гілки праворуч, ягоди.")


# ---------------- Волохань 24×20: волохатий павук мордою праворуч, купа червоних очей ----------------
def hairy_frame(kind):
    g = Grid(24, 20)
    up = kind == 'crawl1'
    # лапи: 4 пари від головогрудей, колінцем назовні, кінчики — у кадрах по черзі вперед/назад
    roots = [(13, 'B'), (15, 'b'), (17, 'f'), (19, 'F')]  # x основи; b/f — назад/вперед
    knees = {'B': (6, -3), 'b': (11, -1), 'f': (17, 1), 'F': (22, 3)}
    for i, (x, kind_) in enumerate(roots):
        kx, tx = knees[kind_]
        s = 1 if (i % 2 == 0) == up else -1
        for top in (True, False):
            sgn = -1 if top else 1
            y0 = 10 + sgn * 2.5
            ky = 10 + sgn * 8.2
            ty = 10 + sgn * 6.0
            g.line(x, y0, kx + s * 0.8, ky, 'L')
            g.line(kx + s * 0.8, ky, kx + tx * 0.6 + s, ty + sgn * 3.2, 'l')
    # черевце (ліворуч), головогруди (праворуч)
    g.ellipse(7.6, 10, 7.2, 5.6, ['f', 'f', 'F', 'F', 'H'], bias=0.05)
    g.ellipse(17.0, 10.2, 4.8, 4.0, ['f', 'F', 'F', 'H'], bias=0.08)
    rnd = random.Random(7 if up else 8)
    for _ in range(40):  # рвана шерсть по краю черевця
        a = rnd.random() * 2 * math.pi
        x, y = 7.6 + math.cos(a) * 7.6, 10 + math.sin(a) * 6.0
        if g.get(math.floor(x + 0.5), math.floor(y + 0.5)) == '.':
            g.put(x, y, 'f' if math.sin(a) > -0.3 else 'F')
    for x, y in ((3, 8), (5, 11), (8, 7), (10, 12), (4, 13), (11, 9), (7, 14), (2, 10)):
        g.put(x, y, 'f')
        g.put(x + 1, y - 1, 'H')
    # візерунок-ромб на спині
    for x, y in ((7, 8), (6, 9), (8, 9), (7, 10), (7, 11)):
        g.put(x, y, 'H')
    g.put(7, 9, 'f')
    # очі: 2 великі з відблиском + 4 малі
    g.stamp(18, 8, ['eE', 'ee'])
    g.stamp(18, 11, ['ee', 'eE'])
    for x, y in ((21, 9), (21, 11), (16, 9), (16, 11)):
        g.put(x, y, 'e')
    # ікла
    g.stamp(21, 12, ['w.', 'ww', '.w'])
    return g.outline('k').rows()


def hairy_spider():
    pal = {'k': OUT, 'f': 0x3e2a1e, 'F': 0x6a4c34, 'H': 0x9a7650, 'L': 0x8a6a48, 'l': 0xb8946a, 'e': 0xff3a2a, 'E': 0xffd0c0, 'w': 0xf0e8d0}
    emit('hairySpider', pal, {k: hairy_frame(k) for k in ('crawl1', 'crawl2')},
         "// HD-Волохань (етап 5): волохатий павук мордою праворуч, рвана шерсть, 6 червоних очей і ікла. Свій, не з чужих ігор.")


# ---------------- лучник у каптурі 20×24: дивиться праворуч, лук перед собою ----------------
def archer_frame(kind):
    g = Grid(20, 24)
    draw = kind == 'draw'
    # плащ трапецією
    g.poly([(5, 9), (12, 9), (14.5, 22.5), (3.0, 22.5)], 'h', lambda x, y: 'h' if x < 6 or y > 20 else ('H' if x < 10 else 'h'))
    for y in range(11, 22, 3):
        g.put(7, y, 'h')
    # пояс і чоботи
    g.line(5, 15, 12, 15, 'b')
    g.put(9, 15, 'y')
    g.stamp(4, 22, ['dd..dd'])
    g.stamp(5, 23, ['dd.dd'])
    # каптур: кругла голова з гостряком назад
    g.ellipse(9.4, 6.0, 5.0, 5.2, ['h', 'H', 'H', 'J'], bias=0.05)
    g.poly([(5, 3), (3.2, 7.6), (5.6, 8.4)], 'h')
    # обличчя в тіні — лише нижня половина й очі
    g.ellipse(11.2, 7.0, 2.8, 2.6, ['n'])
    g.put(12, 6, 'e'); g.put(13, 6, 'e')
    g.put(11, 8, 's'); g.put(12, 8, 's'); g.put(13, 8, 's'); g.put(12, 9, 's')
    # колчан за спиною
    g.line(4, 9, 3, 15, 'q', 2)
    for x, y in ((3, 8), (4, 7.6), (5, 8)):
        g.put(x, y, 'r')
    # лук: дуга праворуч
    bx = 15 if not draw else 16
    for y in range(4, 21):
        t = (y - 12) / 8.5
        x = bx + 2.2 * (1 - t * t)
        g.put(x, y, 'b' if abs(t) < 0.75 else 'B')
    g.put(bx + 2, 12, 'B')
    # тятива й рука
    if draw:
        g.line(bx, 4, 10.5, 12, 'w')
        g.line(10.5, 12, bx, 20, 'w')
        g.line(10.5, 12, bx + 3.6, 12, 'a')
        g.put(bx + 4, 12, 'A'); g.put(bx + 4, 11, 'A'); g.put(bx + 4, 13, 'A')
        g.put(10, 11, 'r'); g.put(11, 11, 'r')
        g.stamp(10, 12, ['s'])
        g.line(10, 12, 9, 13, 'H')
    else:
        g.line(bx, 4.3, bx, 19.7, 'w')
        g.line(10, 12, bx + 1, 12, 'H')
        g.put(bx + 1, 12, 's'); g.put(bx + 1, 11, 's')
    return g.outline('k').rows()


def archer():
    pal = {'k': OUT, 'h': 0x2a3e22, 'H': 0x4a6a3a, 'J': 0x6a8c4e, 'n': 0x141c12, 'e': 0xf2e68a, 's': 0xd9a876,
           'b': 0x8a5a2a, 'B': 0x5e3a18, 'w': 0xe8e0c8, 'a': 0xb08a5a, 'A': 0xcfd6dc, 'r': 0xc8324a, 'q': 0x5e3a18,
           'y': 0xd8b040, 'd': 0x3a2616}
    emit('archer', pal, {k: archer_frame(k) for k in ('idle', 'draw')},
         "// HD-лучник у каптурі (етап 5): дивиться праворуч, обличчя в тіні з очима, плащ, колчан, лук. draw — тятива натягнута, стріла на тятиві.")


# ---------------- Пшикач 20×20: гриб-дощовик із сердитими очима; swell — роздувся ----------------
def puff_frame(kind):
    g = Grid(20, 20)
    sw = kind == 'swell'
    rx, ry, cy = (8.6, 7.4, 10.6) if sw else (7.2, 6.2, 11.6)
    # ніжка й земля
    g.ellipse(10, 18.8, 6.0, 1.6, ['d', 'D'])
    g.poly([(7, 15), (13, 15), (12.2, 18.6), (7.8, 18.6)], 'p')
    g.ellipse(10, cy, rx, ry, ['p', 'P', 'P', 'Q'], bias=0.08)
    # бородавки-лусочки
    for x, y in ((6, 7), (9, 5), (13, 6), (4, 13), (15, 13)):
        y = y + (cy - 11.6) * 0.6
        if g.get(x, round(y)) in 'pPQ':
            g.put(x, y, 'S')
            g.put(x + 1, y, 'Q')
    # сердиті очі й рот
    ey = round(cy + 0.2)
    g.stamp(7, ey - 1, ['e.', 'ee'])
    g.stamp(12, ey - 1, ['.e', 'ee'])
    g.put(6, ey - 2, 'e'); g.put(14, ey - 2, 'e')
    if sw:
        g.stamp(8, ey + 3, ['eeee', 'e..e'])
        for x, y in ((1, 3), (18, 2), (3, 1), (17, 5), (0, 8)):
            g.put(x, y, 'Q')
    else:
        g.line(8, ey + 3, 11, ey + 3, 'e')
    # верхівка-дірочка
    g.put(10, round(cy - ry + 0.6), 'S')
    return g.outline('k').rows()


def puffball():
    pal = {'k': OUT, 'p': 0x8a7650, 'P': 0xc8b48a, 'Q': 0xf0e4c2, 'S': 0x7a5a36, 'e': 0x1a1208, 'd': 0x3a2616, 'D': 0x5c3d22}
    emit('puffball', pal, {k: puff_frame(k) for k in ('idle', 'swell')},
         "// HD-Пшикач (етап 5): гриб-дощовик на ніжці з лусочками й сердитими очима. swell — роздувся, рот відкритий, спори в повітрі.")


# ---------------- Мрець-Велетень 48×64: бос трави ----------------
def zombie_frame(kind):
    g = Grid(48, 64)
    raise_ = kind == 'raise'
    # ноги (у кадрах — по черзі довша/коротша)
    lift = {'walk1': (0, 2), 'walk2': (2, 0), 'raise': (0, 0)}[kind]
    for x0, dl in ((15, lift[0]), (27, lift[1])):
        g.poly([(x0, 44), (x0 + 7, 44), (x0 + 7, 58 - dl), (x0, 58 - dl)], 'c', lambda x, y, x0=x0: 'C' if x < x0 + 2 else ('c' if x < x0 + 5 else 'b'))
        for y in (49, 53):
            g.put(x0 + 2, y - dl, 'C'); g.put(x0 + 3, y - dl, 'C')
        g.poly([(x0 - 1, 58 - dl), (x0 + 8.5, 58 - dl), (x0 + 8.5, 61 - dl), (x0 - 1, 61 - dl)], 'C')
        g.line(x0 + 1, 58 - dl, x0 + 7, 58 - dl, 'c')
    # штани-лахміття
    g.poly([(13, 34), (35, 34), (35.5, 44), (33, 47), (30, 44), (27, 47), (24, 43), (21, 47), (18, 44), (15, 47), (12.5, 44)], 'R',
           lambda x, y: 'R' if x < 17 or y > 43 else 'r')
    # тулуб-сорочка
    g.ellipse(24, 26, 13.2, 10.8, ['R', 'r', 'r', 'o'], bias=0.05)
    # латки й дірки
    g.poly([(27, 22), (32, 22), (32, 26), (27, 26)], 'o')
    g.line(27, 22, 32, 22, 'R'); g.line(27, 26, 32, 26, 'R')
    for x, y in ((28, 24), (30, 23), (31, 25)):
        g.put(x, y, 'R')
    g.ellipse(17, 29, 1.8, 1.5, ['c'])
    g.ellipse(30, 31, 1.4, 1.2, ['C'])
    # пояс-мотузка
    g.line(12, 35, 36, 35, 't', 2)
    for x in range(13, 36, 3):
        g.put(x, 35, 'T')
    g.line(22, 36, 21, 40, 't'); g.line(24, 36, 25, 39, 't')
    # руки
    if raise_:
        for side in (-1, 1):
            sx = 24 + side * 13
            g.line(sx, 20, sx + side * 6, 6, 'c', 4)
            g.line(sx - side * 1.2, 20, sx + side * 4.6, 6, 'C', 1)
            g.ellipse(sx + side * 6.5, 4.6, 3.0, 2.8, ['C', 'c', 'b'])
            for f in (-1.5, 0.5, 2.5):
                g.put(sx + side * 6.5 + f, 1.6, 'n')
    else:
        for side in (-1, 1):
            sx = 24 + side * 14
            g.line(sx, 20, sx + side * 2, 38, 'c', 5)
            g.line(sx - side * 2, 20, sx + side * 0, 38, 'C' if side < 0 else 'b', 1)
            g.ellipse(sx + side * 2, 40.4, 3.0, 2.8, ['C', 'c', 'b'])
            for f in (-1.5, 0.5, 2.5):
                g.put(sx + side * 2 + f, 43, 'n')
        # рвані рукави
        for side in (-1, 1):
            g.stamp(24 + side * 14 - 2, 22, ['RrrR', '.R.R'])
    # голова
    g.ellipse(24, 9.6, 9.2, 8.6, ['C', 'c', 'c', 'b'], bias=0.04)
    g.poly([(16, 14), (32, 14), (30.6, 18.6), (17.4, 18.6)], 'c', lambda x, y: 'C' if x < 19 else 'c')  # щелепа
    # шви й рана
    g.line(18, 4, 22, 3, 'n'); g.put(19, 3, 'n'); g.put(21, 2, 'n')
    g.ellipse(30.5, 4.6, 1.6, 1.2, ['m'])
    # очі: ліве світиться, праве западине з маленькою зіницею
    g.ellipse(19.6, 9.6, 2.8, 2.6, ['n'])
    g.ellipse(19.6, 9.4, 2.0, 1.9, ['Y', 'y'])
    g.put(19, 9, 'w')
    g.ellipse(28.4, 9.8, 2.4, 2.0, ['n'])
    g.put(28.6, 9.6, 'y')
    g.line(16.5, 6.4, 22.5, 7.2, 'C', 1)  # брова
    g.line(26, 7.4, 31, 6.8, 'C', 1)
    # рот із кривими зубами
    g.poly([(17.5, 13.6), (30.5, 13.6), (29.6, 17.2), (18.4, 17.2)], 'n')
    for x, top in ((19, True), (21, False), (23, True), (25, True), (27, False), (29, True)):
        if top:
            g.put(x, 14, 'w'); g.put(x, 15, 'W')
        else:
            g.put(x, 16, 'w')
    g.put(24, 17, 'm')
    if raise_:
        g.put(22, 16, 'm'); g.put(26, 16, 'w')
    return g.outline('k').rows()


def zombie():
    pal = {'k': OUT, 'C': 0x4e6a50, 'c': 0x7a9a78, 'b': 0xa8c0a0, 'n': 0x14201a, 'y': 0xc8e050, 'Y': 0xf2ff9a, 'w': 0xf0ecd8,
           'W': 0xa89e80, 'm': 0x6a1a1a, 'R': 0x4a3424, 'r': 0x6e5238, 'o': 0x8a6a44, 't': 0xa8864a, 'T': 0xd2b26a}
    emit('zombie', pal, {k: zombie_frame(k) for k in ('walk1', 'walk2', 'raise')},
         "// HD-бос «Мрець-Велетень» (етап 5): 48×64 по 2 px. Сірозелена шкіра, одне око світиться, криві зуби, шви,\n"
         "// лахміття з латкою, пояс-мотузка. walk1/walk2 — кроки, raise — руки вгору (удар рукою). Голова й тулуб там само, де в старого (хітбокс).")


# ---------------- курка 32×28: дзьобом праворуч, рябенька, бігає ----------------
def hen_frame(kind):
    g = Grid(32, 28)
    one = kind == 'run1'
    # ноги
    legs = [((12, 20), (9, 26)), ((17, 20), (20, 26))] if one else [((12, 20), (14, 26)), ((17, 20), (15, 26))]
    for (x0, y0), (x1, y1) in legs:
        g.line(x0, y0, x1, y1, 'y')
        g.line(x1 - 1.5, y1, x1 + 2, y1, 'y')
        g.put(x1 + 2, y1 - 1, 'Y')
    # хвіст
    g.poly([(3, 12), (1.0, 4.4), (5.6, 6.0), (8, 11)], 'h')
    g.line(2, 5, 5, 10, 'H')
    # тулуб і шия
    g.ellipse(13.4, 14.4, 10.6, 7.2, ['h', 'm', 'H', 'H', 'L'], bias=0.06)
    g.ellipse(22.6, 8.4, 4.4, 5.4, ['h', 'm', 'H', 'L'], bias=0.06)
    g.poly([(18, 11), (24, 9), (24.6, 15), (19, 18)], 'H')
    # крило з пір'їнками
    g.ellipse(12, 14.6, 6.2, 3.8, ['h', 'm', 'm', 'H'], bias=-0.1)
    for x in (8, 10, 12, 14):
        g.put(x, 17, 'h')
    # рябі цятки
    for x, y in ((7, 11), (17, 13), (19, 17), (5, 16), (15, 19), (21, 12)):
        if g.get(x, y) in 'mHL':
            g.put(x, y, 'h')
    # гребінь, дзьоб, бородка, око
    for x, y, r in ((20.4, 2.2, 1.4), (22.6, 1.6, 1.5), (24.8, 2.4, 1.4)):
        g.ellipse(x, y, r, r, ['R', 'r'])
    g.poly([(26.4, 7), (30.6, 8.6), (26.4, 10.2)], 'y')
    g.line(26.6, 8.6, 29.6, 8.6, 'Y')
    g.ellipse(26.2, 12, 1.2, 1.8, ['R', 'r'])
    g.stamp(23, 6, ['ew', 'ee'])
    return g.outline('k').rows()


def hen():
    pal = {'k': OUT, 'h': 0x7a4218, 'm': 0xb8702e, 'H': 0xdca060, 'L': 0xf2c888, 'R': 0x9a1428, 'r': 0xe03040,
           'y': 0xe8a020, 'Y': 0xffd25a, 'e': 0x0b1610, 'w': 0xffffff}
    emit('hen', pal, {k: hen_frame(k) for k in ('run1', 'run2')},
         "// HD-курка (етап 5): руда рябенька курка з гребенем і бородкою, дзьобом праворуч; на ній їздить Мрець-Велетень з 40% HP.")


# ---------------- гнила плоть 14×12: шматок з кісткою ----------------
def flesh():
    g = Grid(14, 12)
    g.ellipse(6.4, 7.0, 5.6, 4.0, ['f', 'F', 'F', 'G'], bias=0.05)
    for x, y in ((4, 6), (7, 8), (8, 5), (3, 8)):
        g.put(x, y, 'f')
    g.put(5, 5, 'p'); g.put(9, 7, 'p')
    # кістка навскіс
    g.line(8.6, 5.4, 12.4, 2.2, 'b', 1)
    g.line(9, 6, 12.8, 2.8, 'B', 1)
    g.stamp(12, 1, ['bb', 'bB'])
    # краплі
    g.put(3, 11, 'f'); g.put(8, 11, 'F')
    pal = {'k': OUT, 'f': 0x4e5e1e, 'F': 0x7a8a34, 'G': 0xa8b84a, 'p': 0x8a3a4a, 'b': 0xf2eada, 'B': 0xb8ac90}
    emit('flesh', pal, {'flesh': g.outline('k').rows()},
         "// HD-гнила плоть (етап 5): зеленкуватий шматок з кісткою; падає з малого мерця, лежить на стіні.")


# ---------------- тимчасове серце 16×14 ----------------
def heart_rot():
    g = Grid(16, 14)
    g.ellipse(4.4, 4.6, 4.2, 4.2, ['X'])
    g.ellipse(11.6, 4.6, 4.2, 4.2, ['X'])
    g.poly([(0.4, 5.6), (15.6, 5.6), (8, 13.6)], 'X')
    for y in range(14):
        for x in range(16):
            if g.g[y][x] == 'X':
                t = (x - 1) * 0.5 + (y - 1) * 0.8
                g.g[y][x] = 'L' if t < 3.2 else ('X' if t < 10 else 'x')
    g.stamp(2, 2, ['ww', 'w.'])
    for x, y in ((11, 4), (12, 5), (6, 8), (9, 9), (12, 7)):
        if g.get(x, y) != '.':
            g.put(x, y, 'x')
    pal = {'k': 0x1e3210, 'x': 0x3e6a22, 'X': 0x6aa83a, 'L': 0x9ad05a, 'w': 0xe8f8a0}
    emit('heartRot', pal, {'heartRot': g.outline('k').rows()},
         "// HD-тимчасове серце з гнилої плоті (етап 5): хворобливо-зелене з плямами й темним контуром (у HUD тремтить і згасає).")


# ---------------- сонце і місяць 24×24 ----------------
def sun():
    g = Grid(24, 24)
    for y in range(24):
        for x in range(24):
            d = math.hypot(x + 0.5 - 12, y + 0.5 - 12)
            if d <= 11.4:
                g.g[y][x] = 'o' if d > 10.2 else ('S' if d > 7.2 else ('s' if d > 3.6 else 'w'))
    # дизеринг на межах — м'яке сяйво без нового кольору
    for y in range(24):
        for x in range(24):
            d = math.hypot(x + 0.5 - 12, y + 0.5 - 12)
            if 6.8 < d < 7.6 and (x + y) % 2:
                g.g[y][x] = 's'
            if 3.2 < d < 4.0 and (x + y) % 2:
                g.g[y][x] = 'w'
    pal = {'o': 0xf2b030, 'S': 0xffd84a, 's': 0xffec8a, 'w': 0xfffad8}
    emit('sun', pal, {'sun': g.rows()}, "// HD-сонце над пагорбами (етап 5, день): кругле, жарке до середини.")


def moon():
    g = Grid(24, 24)
    for y in range(24):
        for x in range(24):
            d = math.hypot(x + 0.5 - 12, y + 0.5 - 12)
            d2 = math.hypot(x + 0.5 - 18.6, y + 0.5 - 8.6)
            if d <= 11.4 and d2 > 9.0:
                g.g[y][x] = 'M' if d < 9.4 else 'm'
                if d2 < 10.4:
                    g.g[y][x] = 'm'
    for x, y, r in ((6, 9, 1.4), (8.4, 16, 1.8), (4.6, 13.4, 0.9), (11.6, 20, 1.1)):
        g.ellipse(x, y, r, r, ['c', 'm'], only='Mm')
    g.put(4, 7, 'w'); g.put(5, 6, 'w'); g.put(3, 9, 'w')
    pal = {'m': 0xa0acc2, 'M': 0xe2e8f2, 'c': 0x8a96ae, 'w': 0xffffff}
    emit('moon', pal, {'moon': g.rows()}, "// HD-місяць (етап 5, ніч): серп з кратерами.")


wall_grass()
thorn_bush()
hairy_spider()
archer()
puffball()
zombie()
hen()
flesh()
heart_rot()
sun()
moon()
