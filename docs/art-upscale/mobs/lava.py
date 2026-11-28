# HD-спрайти лави (апскейл ×2, етап 4): усе перемальовано з нуля фігурами (draw.py), cell 2, w/h/кадри/анімації старі.
# Запуск з кореня репо: python3 docs/art-upscale/mobs/lava.py [key ...] → src/art/sprites_hd/<key>.js.
# Перегенерація затре ручні правки в .js! sparkling, magma і lavaBall (= snowball) уже cell 2 — не чіпаємо (як candy).
import math
import random
import sys

sys.path.insert(0, 'docs/art-upscale')
from draw import Grid
from gen_slime_hd import frame as slime_frame

ONLY = set(sys.argv[1:])
OUT = 0x0b1610  # C.outline

# спільна гама лави: від кірки до білого жару
LAVA = {'r': 0x6e1606, 'R': 0xa8321a, 'O': 0xf06a1e, 'y': 0xffa82e, 'Y': 0xffd25a, 'w': 0xfff6d8}
IRON = {'f': 0x16171b, 'i': 0x24262c, 'I': 0x3a3d46, 'h': 0x5a5f6c, 'H': 0x8a90a0, 'Z': 0xc4c9d4}


def pal_js(p):
    return '{ ' + ', '.join(f"{k}: 0x{v:06x}" for k, v in p.items()) + ' }'


def body_js(frames):
    return ''.join(f"    {n}: [\n" + ''.join(f"      '{r}',\n" for r in rows) + "    ],\n" for n, rows in frames.items())


def emit(key, palette, frames, comment):
    if ONLY and key not in ONLY:
        return
    src = (f"{comment}\n// Генератор — docs/art-upscale/mobs/lava.py (перегенерація затре ручні правки). key, w, h, анімації — зі старого файлу.\n"
           f"import base from '../sprites/{key}.js';\n\n"
           f"export default {{\n  ...base,\n  cell: 2,\n  palette: {pal_js(palette)},\n  frames: {{\n{body_js(frames)}  }},\n}};\n")
    open(f'src/art/sprites_hd/{key}.js', 'w').write(src)


def glow(g, cx, cy, rx, ry, ramp=('R', 'O', 'y', 'Y', 'w'), only=None):
    """Лава світиться зсередини: тон за відстанню від центру, а не за освітленням."""
    for y in range(g.h):
        for x in range(g.w):
            d = ((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2
            if d > 1 or (only and g.g[y][x] not in only):
                continue
            i = int((1 - math.sqrt(d)) * len(ramp) * 1.05)
            g.g[y][x] = ramp[max(0, min(len(ramp) - 1, i))]


# ---------------- лавова стіна 30×32: базальтові стовпи, шви з лавою, жевріюча кромка ----------------
def wall_lava():
    W, H = 30, 32
    rnd = random.Random(11)
    g = Grid(W, H)
    cols = [(0, 8, [3, 19]), (9, 16, [11, 27]), (17, 23, [6, 22])]  # x0, x1, шви по y
    for x0, x1, joints in cols:
        for y in range(H):
            for x in range(x0, x1 + 1):
                t = (x - x0) / max(1, x1 - x0)
                g.g[y][x] = 'B' if t < 0.18 else ('b' if t < 0.72 else 'm')
            g.g[y][x1] = 'd' if x1 < 23 else 'd'
        for j in joints:
            for x in range(x0, x1):
                g.g[j % H][x] = 'd'
                g.g[(j + 1) % H][x] = 'B' if x < x1 - 1 else 'b'  # світлий край каменю під швом
        # пористість
        for _ in range(7):
            x, y = rnd.randrange(x0 + 1, x1 - 1), rnd.randrange(0, H)
            if g.g[y][x] in 'bB':
                g.g[y][x] = 'm'
                if rnd.random() < 0.4 and g.get(x, y + 1) in 'bB':
                    g.g[y + 1][x] = 'H'
    # лава в швах: вертикальні шви жевріють уривками, горизонтальні — окремі «жилки»
    for x, y0, n in ((8, 6, 7), (16, 21, 8), (8, 24, 4), (23, 1, 5), (16, 2, 3)):
        for i in range(n):
            y = (y0 + i) % H
            g.g[y][x] = 'O' if 0 < i < n - 1 else 'R'
            if 1 < i < n - 2 and i % 2:
                g.g[y][x] = 'Y'
    for x0, x1, y in ((1, 6, 3), (10, 14, 27), (18, 22, 22)):
        for x in range(x0, x1 + 1):
            g.g[y][x] = 'R' if x in (x0, x1) else 'O'
    # тріщина в стовпі, що жевріє
    for x, y in ((3, 10), (4, 11), (4, 12), (5, 13), (5, 14), (4, 15)):
        g.g[y][x] = 'R'
    g.g[12][4] = 'O'; g.g[13][5] = 'O'
    for x, y in ((12, 15), (12, 16), (13, 17), (13, 18)):
        g.g[y][x] = 'R'
    g.g[16][12] = 'O'
    # внутрішній край (x 24–29): щілина, темна кірка, потічок лави вздовж кромки
    for y in range(H):
        g.g[y][24] = 'd'
        g.g[y][25] = 'm'
        g.g[y][26] = 'b' if (y // 3) % 3 else 'm'
        g.g[y][27] = 'm'
        g.g[y][28] = 'R'
        w = (y * 5) % 16
        g.g[y][29] = 'Y' if w < 3 else ('O' if w < 9 else 'R')
        if w < 2:
            g.g[y][28] = 'O'
    pal = {'d': 0x120c0a, 'm': 0x241a16, 'b': 0x3a2a24, 'B': 0x4e3c34, 'H': 0x6a5850,
           'R': LAVA['R'], 'O': LAVA['O'], 'Y': LAVA['Y']}
    emit('wallLava', pal, {'tile': g.rows()},
         "// HD-лавова стіна (етап 4, перемальована): 30×32 по 2 px — базальтові стовпи, шви з лавою, потічок лави на кромці.\n"
         "// Як wall.js: внутрішній край праворуч, права стіна віддзеркалюється; тайлиться по вертикалі.")


# ---------------- базальтовий кілок 20×20: уламок вістрям праворуч, гребінь жевріє ----------------
def basalt():
    g = Grid(20, 20)
    upper = [(0, 0.2), (3, 1.2), (6, 2.8), (9, 4.0), (12, 5.6), (15.5, 7.4), (19.8, 9.8)]
    lower = [(15, 11.4), (12, 12.4), (13.2, 14.2), (9, 14.6), (6.6, 16.6), (3.6, 18.2), (0, 19.8)]
    g.poly(upper + lower, 'j')
    # грані: верхня світліша, нижня темніша; ребро — від стіни до вістря
    g.poly([(0, 0.2)] + upper[1:] + [(0, 9.6)], 'i', lambda x, y: 'I' if y < 3 + x * 0.32 else 'i')
    g.line(0, 10, 18.5, 9.8, 'j')
    # фактура
    for x, y in ((4, 6), (7, 7), (10, 8), (5, 14), (9, 12), (3, 4), (13, 8)):
        if g.get(x, y) in 'iIj':
            g.put(x, y, 'n' if g.get(x, y) == 'j' else 'j')
    # жевріючий гребінь по верхньому ребру
    for x0, y0, x1, y1 in zip([p[0] for p in upper], [p[1] for p in upper], [p[0] for p in upper[1:]], [p[1] for p in upper[1:]]):
        g.line(x0, y0 + 0.6, x1, y1 + 0.6, 'E')
    for x, y in ((5, 3.4), (11, 6.2), (16, 8.6)):
        g.put(x, y, 'Y')
    g.put(18.6, 9.6, 'Y')
    pal = {'k': OUT, 'n': 0x2a1e1a, 'j': 0x5a4a42, 'i': 0x8a7a70, 'I': 0xb0a296, 'E': LAVA['O'], 'Y': LAVA['Y']}
    emit('basalt', pal, {'basalt': g.outline('k').rows()},
         "// HD-базальтовий кілок (етап 4): шип лавових стін, той самий розмір і хітбокс, що spike. Вістрям праворуч, гребінь жевріє.")


# ---------------- калюжа лави 12×24: пласт лави, що стікає по стіні ----------------
def puddle():
    g = Grid(12, 24)
    for y in range(24):
        edge = 7.4 + 0.9 * math.sin(y * 0.45)
        if y < 2 or y > 21:
            edge -= 2.6 if y in (0, 23) else 1.0
        for x in range(12):
            if x + 0.5 <= edge:
                d = (x + 0.5) / edge
                g.g[y][x] = 'R' if d > 0.82 else ('O' if d > 0.55 else ('y' if d > 0.2 else 'O'))
    # гарячі хвилі навскіс і темна кірка
    for y in range(1, 23):
        x = 2 + round(1.5 + 1.5 * math.sin(y * 0.5))
        if g.get(x, y) in 'Oy' and y % 5 != 0:
            g.put(x, y, 'Y')
    for x, y in ((1, 4), (1, 12), (1, 18)):
        if g.get(x, y) != '.':
            g.put(x, y, 'r')
    for x, y in ((4, 6), (3, 14), (4, 20)):
        g.put(x, y, 'w')
    pal = {'k': OUT, **{k: LAVA[k] for k in 'rROyYw'}}
    emit('puddle', pal, {'puddle': g.outline('k').rows()},
         "// HD-калюжа лави (етап 4): після виливання Казана стіна ще зайнята (коло 2+). Притулена до лівої стіни.")


# ---------------- лавова крапля 20×24: набухає на стіні й стікає ----------------
def lava_drop():
    frames = {}
    g = Grid(20, 24)
    g.ellipse(0, 16.5, 6.2, 4.6, ['R'])
    glow(g, 0.2, 16.5, 5.6, 4.0, only='R')
    g.put(3, 15, 'w')
    frames['swell1'] = g.outline('k').rows()

    g = Grid(20, 24)
    g.ellipse(0, 15.0, 9.6, 7.4, ['R'])
    g.ellipse(2.6, 21.6, 2.2, 1.8, ['R'])  # перший потік донизу
    glow(g, 0.5, 15.0, 9.0, 6.8, only='R')
    for x, y in ((1, 10), (2, 10), (6, 13)):
        g.put(x, y, 'r')
    g.stamp(4, 12, ['ww', 'w.'])
    frames['swell2'] = g.outline('k').rows()

    g = Grid(20, 24)
    # стікає: тонкий слід згори, важке тіло внизу, хвіст
    g.poly([(0, 0), (3.2, 0), (6.8, 5), (11.6, 10.5), (15.4, 15.5), (15.4, 18.5), (12.6, 21.6), (8.4, 23.2), (4.4, 24), (0, 24)], 'R')
    glow(g, 3.0, 15.5, 12.0, 11.5, only='R')
    for y in range(0, 7):
        if g.get(0, y) != '.':
            g.put(0, y, 'r')
    for x, y in ((9, 10), (12, 14), (2, 4)):
        if g.get(x, y) != '.':
            g.put(x, y, 'r')
    g.stamp(6, 12, ['.ww', 'www', 'ww.'])
    frames['run'] = g.outline('k').rows()
    pal = {'k': OUT, **{k: LAVA[k] for k in 'rROyYw'}}
    emit('lavaDrop', pal, frames,
         "// HD-лавова крапля (етап 4): набухає на внутрішньому краю лівої стіни (як шип) і стікає; на правій код віддзеркалює.")


# ---------------- струмінь вогню 16×6: смуги полум'я, код розтягує по ширині ----------------
def beam():
    rows = []
    bands = ['oooOoooooOoooooO', 'OyOOOyOOyOOOyOOy', 'YwYYwYYYYwYYwYYY', 'yYyyYyyyYyyyYyyY', 'OOyOOOyOOOOyOOyO', 'ooooOoooooOooooo']
    for r in bands:
        rows.append(r)
    pal = {'o': 0xc8381a, 'O': LAVA['O'], 'y': LAVA['y'], 'Y': LAVA['Y'], 'w': 0xfffbe8}
    emit('beam', pal, {'beam': rows},
         "// HD-струмінь вогню саламандри (етап 4): код розтягує по ширині коридору; попередження — той самий спрайт, напівпрозорий.")


# ---------------- іскра 12×12: вогняна зірочка з променями ----------------
def spark():
    frames = {}
    for name, diag in (('fly1', False), ('fly2', True)):
        g = Grid(12, 12)
        rays = [(1, 1), (-1, -1), (1, -1), (-1, 1)] if diag else [(1, 0), (-1, 0), (0, 1), (0, -1)]
        L = 4.6 if diag else 5.4
        for dx, dy in rays:
            g.line(6 + dx * 1.5 - 0.5, 6 + dy * 1.5 - 0.5, 5.5 + dx * L, 5.5 + dy * L, 'R')
        for dx, dy in rays:
            g.line(5.5 + dx * 1.2, 5.5 + dy * 1.2, 5.5 + dx * (L - 2), 5.5 + dy * (L - 2), 'O')
        g.ellipse(6, 6, 3.0, 3.0, ['R'])
        glow(g, 6, 6, 3.0, 3.0, only='R')
        g.put(5, 5, 'w')
        frames[name] = g.outline('k').rows()
    pal = {'k': OUT, **{k: LAVA[k] for k in 'ROyYw'}}
    emit('spark', pal, frames, "// HD-іскра (етап 4): летить зигзагом; убита — розпадається на дрібні sparkling.")


# ---------------- надрова миша 20×14: форма HD-кажана, розпечена, жар на кінчиках крил ----------------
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
        tips = [(1, 1), (1, 2), (3, 8)]
    else:
        L = [(9.0, 6.0), (5.0, 5.4), (2.6, 5.8), (1.0, 7.6), (1.4, 12.6), (2.8, 11.0), (4.0, 12.2), (5.2, 10.4), (9.0, 11.4)]
        bones = [(1.6, 12.0), (4.0, 11.6)]
        tips = [(1, 12), (1, 11), (4, 12)]
    sh = (7.2, 7.4)
    wing(g, L, bones, sh)
    wing(g, [(20 - x, y) for x, y in L], [(20 - x, y) for x, y in bones], (20 - sh[0], sh[1]))
    for e in ((10, 9.8, 3.5, 3.4), (10, 6.0, 4.0, 3.7)):
        g.ellipse(*e, ['k'])
    g.poly([(6.2, 5.6), (6.5, 0.3), (10.0, 3.8)], 'k')
    g.poly([(13.8, 5.6), (13.5, 0.3), (10.0, 3.8)], 'k')
    g.ellipse(10, 9.8, 2.9, 2.8, ['p', 'q', 'Q'], bias=-0.15)
    g.poly([(6.8, 5.4), (7.0, 1.0), (9.4, 3.8)], 'q')
    g.poly([(13.2, 5.4), (13.0, 1.0), (10.6, 3.8)], 'q')
    g.put(7, 3, 'E'); g.put(12, 3, 'E')
    g.ellipse(10, 6.0, 3.4, 3.1, ['p', 'q', 'Q'])
    # тріщини з жаром на тілі
    g.put(10, 10, 'E')
    g.stamp(7, 5, ['Yy', 'yE'])
    g.stamp(11, 5, ['yY', 'Ey'])
    g.stamp(9, 7, ['ww'])
    # кінчики крил жевріють
    for x, y in tips:
        g.put(x, y, 'Y'); g.put(19 - x, y, 'Y')
    return g.outline().rows()


def bat_lava():
    pal = {'k': OUT, 'o': 0x7a220e, 'p': 0xa8341a, 'q': 0xd2541f, 'Q': 0xf07a2a, 'b': 0x6e1a0a, 'P': 0xc8481e, 'W': 0xf07a2a,
           'E': LAVA['O'], 'y': LAVA['y'], 'Y': LAVA['Y'], 'w': 0xffffff}
    emit('batLava', pal, {'up': bat_frame(True), 'down': bat_frame(False)},
         "// HD-надрова миша (етап 4): форма HD-кажана (mobs/bat.py), розпечена, очі й тріщини жевріють, кінчики крил горять. 20×14 по 2 px.")


# ---------------- саламандра 24×16: вилазить із тріщини стіни, дихає вогнем праворуч ----------------
SAL = ['s', 'S', 'T', 'U']


def salamander_frame(kind):
    g = Grid(24, 16)
    if kind == 'emerge':
        # з тріщини видно лише голову
        g.ellipse(19.5, 10.5, 3.6, 2.8, SAL, bias=0.05)
        g.ellipse(17.0, 11.6, 2.4, 2.2, SAL)
        g.stamp(20, 8, ['wk'])
        g.put(23, 11, 'm')
        g.put(18, 13, 'l'); g.put(16, 13, 'l')
        return g.outline('k').rows()
    # хвіст до стіни (ліворуч), хвилястий
    g.line(0, 8.5, 3.5, 7.0, 'S', 2)
    g.line(3.5, 7.0, 6.5, 8.6, 'S', 2)
    g.put(0, 9, 's')
    # тіло
    g.ellipse(12.0, 10.0, 7.4, 3.6, SAL, bias=0.0)
    # лапи, розчепірені по стіні
    for x0, d in ((7.0, -1), (9.5, 1), (14.0, -1), (16.4, 1)):
        g.line(x0, 12.0, x0 + d * 1.2, 14.6, 'S', 2)
        g.put(x0 + d * 1.8, 15, 'l'); g.put(x0 + d * 0.6, 15, 'l')
    # голова
    g.ellipse(19.4, 8.6, 3.9, 3.0, SAL, bias=0.1)
    # гребінь — полум'яні шипи вздовж спини
    for x in (8, 11.5, 15):
        g.line(x, 6.6, x + 0.8, 4.8, 'E')
        g.put(x + 1, 4.6, 'e')
    # жилка лави вздовж спини
    g.line(7, 8.0, 16, 8.0, 'e')
    # око
    g.stamp(19, 6, ['ww', 'wk'])
    if kind == 'breathe':
        g.ellipse(23.0, 9.6, 1.6, 2.2, ['m', 'M'])  # роззявлена паща з вогнем
        g.put(22, 10, 'm')
        g.line(17, 10.4, 21, 10.4, 'k')
    else:
        g.line(17.5, 10.0, 22.6, 9.4, 'k')
        g.put(23, 8, 'S')
    return g.outline('k').rows()


def salamander():
    pal = {'k': OUT, 's': 0x5a1e0e, 'S': 0x9a3414, 'T': 0xd2541f, 'U': 0xf08a3a, 'l': 0x3a1208, 'e': LAVA['y'], 'E': LAVA['O'],
           'w': 0xffffff, 'm': LAVA['Y'], 'M': 0xfff6d8}
    emit('salamander', pal, {k: salamander_frame(k) for k in ('emerge', 'idle', 'breathe')},
         "// HD-саламандра (етап 4): вилазить із тріщини стіни й дихає вогнем через коридор. Дивиться праворуч, на правій стіні код віддзеркалює.\n"
         "// Полум'яний гребінь на спині, лапи розчепірені по стіні.")


# ---------------- Пан Казан 56×48: чавунний казан на ніжках, кришка-капелюх, вуса з пари ----------------
POT = ['f', 'i', 'I', 'h', 'H']


def kazan_frame(kind):
    g = Grid(56, 48)
    cx = 28
    lid_up = 3 if kind == 'boil' else 0
    # ніжки
    for x0, d in ((12, -1), (20, -0.4), (36, 0.4), (44, 1)):
        g.line(x0, 36, x0 + d * 2.2, 42.5, 'i', 3)
        g.line(x0 + d * 2.2 - 1.5, 43.5, x0 + d * 2.2 + 1.5, 43.5, 'f', 2)
    # тіло
    g.ellipse(cx, 26.8, 25.6, 12.6, POT, bias=0.08)
    # обідок і лава між обідком і кришкою
    g.ellipse(cx, 15.2, 24.0, 3.0, ['i', 'I', 'h'])
    g.ellipse(cx, 14.6, 21.6, 1.6, ['R'])
    glow(g, cx, 14.6, 21.6, 1.6, ('R', 'O', 'y', 'Y'), only='R')
    if kind in ('boil', 'shake'):
        for bx in (12, 19, 27, 34, 42):
            g.ellipse(bx, 13.6, 1.4, 1.4, ['O', 'Y'])
            g.put(bx - 0.5, 13, 'w')
    # кришка-капелюх з ручкою
    ly = 11.4 - lid_up
    g.ellipse(cx, ly + 0.6, 19.4, 1.6, ['i', 'I'])
    for y in range(g.h):
        for x in range(g.w):
            dx, dy = (x + 0.5 - cx) / 16.4, (y + 0.5 - ly) / 5.6
            if dx * dx + dy * dy <= 1 and y + 0.5 <= ly:
                lam = -dx * 0.6 - dy * 0.4
                g.g[y][x] = 'H' if lam > 0.55 else ('h' if lam > 0.05 else ('I' if lam > -0.5 else 'i'))
    g.ellipse(cx, ly - 6.4, 2.6, 1.8, ['i', 'h', 'H'])
    g.line(cx, ly - 5.2, cx, ly - 4.6, 'i', 2)
    # блиск на боці
    g.line(9, 21, 7, 27, 'H')
    g.line(10, 20, 13, 19, 'Z')
    # заклепки на поясі
    for x in (8, 18, 38, 48):
        g.put(x, 18.2, 'h')
    # обличчя
    ey = 22
    angry = kind == 'shake'
    for ex, pdir in ((19, 1), (37, -1)):
        g.ellipse(ex, ey, 3.3, 3.6, ['w'])
        px = ex + pdir * 0.8
        g.stamp(int(px) - 1 if pdir > 0 else int(px) - 1, ey, ['kk', 'kk'])
        g.put(int(px) - (1 if pdir > 0 else 0), ey, 'W')
        if angry:  # брови навскіс до перенісся
            g.line(ex - 4 * pdir, ey - 5.6, ex + 3 * pdir, ey - 3.4, 'f', 2)
        else:
            g.line(ex - 3.6, ey - 5.0, ex + 3.0, ey - 5.4, 'f', 2)
    if kind == 'tilt':
        g.ellipse(cx, 30.6, 6.6, 3.0, ['m'])
        g.ellipse(cx, 31.6, 5.0, 1.6, ['R'])
        glow(g, cx, 31.6, 5.0, 1.6, ('R', 'O', 'Y'), only='R')
    elif kind in ('boil', 'shake'):
        g.ellipse(cx, 30.0, 6.0, 1.8, ['m'])
        g.line(cx - 4.5, 30, cx + 4.5, 30, 'Y')
        if angry:
            for x in range(cx - 4, cx + 5, 2):
                g.put(x, 29, 'w')
    else:
        g.ellipse(cx, 30.0, 5.4, 1.6, ['m'])
        g.line(cx - 3, 30.4, cx + 3, 30.4, 'M')
    # вуса з пари: від носа в боки й угору завитком
    for d in (-1, 1):
        g.line(cx + d * 1, 27.4, cx + d * 7, 27.8, 's', 2)
        g.line(cx + d * 7, 27.8, cx + d * 12, 26.4, 's', 2)
        g.line(cx + d * 12, 26.4, cx + d * 14, 24.4, 's')
        g.put(cx + d * 13, 24, 'v')
        g.line(cx + d * 2, 27.0, cx + d * 9, 27.0, 'v')
    g = g.outline('k')
    # пара над казаном
    puffs = {'sway1': [(10, 3), (44, 2)], 'sway2': [(14, 1), (40, 4)], 'tilt': [(8, 2), (40, 1)],
             'boil': [(9, 1), (20, 3), (36, 2), (47, 3)], 'shake': [(12, 2), (26, 0), (44, 1)]}[kind]
    for px, py in puffs:
        g.ellipse(px, py + 2, 2.6, 1.9, ['v', 's'])
        g.put(px - 1, py + 1, 'v')
    rows = g.rows()
    # гойдання/нахил: зсув рядків (вгорі — більше), як у старого
    shift = {'sway1': (0, 0), 'sway2': (2, 0), 'tilt': (-2, 0.09), 'boil': (0, 0), 'shake': (2, -0.03)}[kind]
    out = []
    for y, r in enumerate(rows):
        k = round(shift[0] + shift[1] * (y - 40))
        r = ('.' * k + r[:56 - k]) if k > 0 else (r[-k:] + '.' * (-k)) if k < 0 else r
        out.append(r)
    return out


def kazan():
    pal = {'k': OUT, **IRON, 'R': LAVA['R'], 'O': LAVA['O'], 'y': LAVA['y'], 'Y': LAVA['Y'], 'w': 0xffffff, 'W': 0x9aa4b4,
           'm': 0x3a0a08, 'M': 0x8a1a1a, 's': 0xd8dde4, 'v': 0x9aa4b0}
    emit('kazan', pal, {k: kazan_frame(k) for k in ('sway1', 'sway2', 'tilt', 'boil', 'shake')},
         "// HD-бос «Пан Казан» (етап 4): чавунний казан на кривих ніжках, кришка-капелюх, лава під кришкою, вуса з пари. 56×48 по 2 px.\n"
         "// Кадри: sway1/sway2 — гойдається, tilt — нахиляється виливати (рот з лавою), boil — кришка підстрибує, бульки; shake — лють (брови, зуби).")


# ---------------- кришка 24×10: летить бумерангом ----------------
def lid():
    g = Grid(24, 10)
    g.ellipse(12, 7.0, 11.4, 1.5, ['i', 'I'])
    for y in range(10):
        for x in range(24):
            dx, dy = (x + 0.5 - 12) / 9.6, (y + 0.5 - 6.6) / 3.8
            if dx * dx + dy * dy <= 1 and y + 0.5 <= 6.6:
                lam = -dx * 0.6 - dy * 0.4
                g.g[y][x] = 'H' if lam > 0.55 else ('h' if lam > 0.05 else ('I' if lam > -0.5 else 'i'))
    g.ellipse(12, 2.2, 2.2, 1.4, ['i', 'h', 'H'])
    g.line(4, 7.2, 20, 7.2, 'f')
    pal = {'k': OUT, **IRON}
    emit('lid', pal, {'lid': g.outline('k').rows()}, "// HD-кришка Казана (етап 4): летить бумерангом через коридор.")


# ---------------- бульбашка 14×14: лавова булька, лопається біля гравця ----------------
def bubble():
    g = Grid(14, 14)
    g.ellipse(7, 7, 6.2, 6.2, ['R'])
    glow(g, 7, 7, 6.2, 6.2, ('y', 'O', 'R', 'r'), only='R')  # навпаки: край яскравий, середина темніша
    g.line(3.4, 5.6, 5.4, 3.4, 'w')
    g.put(3, 7, 'Y')
    g.put(9, 10, 'Y')
    pal = {'k': OUT, **{k: LAVA[k] for k in 'rROyYw'}}
    emit('bubble', pal, {'bubble': g.outline('k').rows()}, "// HD-бульбашка кипіння Казана (етап 4): пливе до гравця і лопається.")


# ---------------- черпачок 12×12 ----------------
def ladle():
    g = Grid(12, 12)
    g.line(6.5, 7.5, 10.8, 0.8, 'h', 2)
    g.line(7.0, 7.0, 10.6, 1.2, 'H')
    g.ellipse(4.2, 8.6, 3.8, 2.9, ['f', 'i', 'I', 'h'])
    g.ellipse(4.2, 7.6, 3.0, 1.2, ['O'])
    g.put(3, 7, 'Y'); g.put(4, 7, 'Y')
    pal = {'k': OUT, **IRON, 'O': LAVA['O'], 'Y': LAVA['Y']}
    emit('ladle', pal, {'ladle': g.outline('k').rows()}, "// HD-«Черпачок» (етап 4): трофей Казана, хлюпає магмою.")


# ---------------- скін «Я КАЗАН» 24×24: HD-слизак чавунний, кришка-капелюх, вуса з пари, лава в роті ----------------
REMAP = {'d': 'i', 'D': 'i', 'g': 'I', 'G': 'h', 'M': 'h', 'L': 'H'}


def slime_kazan_frame(kind):
    rows = slime_frame(kind, mouth=True, outline=False)
    g = Grid(24, 24)
    g.g = [[REMAP.get(c, c) for c in r] for r in rows]
    # рот: 'k' без білого поруч → лава
    for y in range(24):
        for x in range(24):
            if g.g[y][x] == 'k' and not any(g.get(x + dx, y + dy) == 'w' for dx in (-1, 0, 1) for dy in (-1, 0, 1)):
                g.g[y][x] = 'O'
                mouth = (x, y)
    mx, my = mouth
    mx -= 1
    for d in (-1, 1):
        g.line(mx + d * 2, my - 1, mx + d * 5, my - 1.4, 's')
        g.put(mx + d * 6, my - 2, 's')
    body = [(x, y) for y in range(24) for x in range(24) if g.get(x, y) != '.']
    top = min(y for _, y in body)
    # кришка-капелюх
    hy = top + 1
    for y in range(24):
        for x in range(24):
            dx, dy = (x + 0.5 - 12) / 7.4, (y + 0.5 - hy) / 3.2
            if dx * dx + dy * dy <= 1 and y + 0.5 <= hy:
                g.g[y][x] = 'H' if dx < -0.3 else ('h' if dx < 0.4 else 'I')
    g.line(3.5, hy, 20.5, hy, 'f')
    g.stamp(11, int(hy - 4.2), ['hH'])
    return g.outline('k').rows()


def slime_kazan():
    pal = {'k': OUT, **IRON, 'w': 0xffffff, 'O': LAVA['O'], 's': 0xd8dde4}
    emit('slimeKazan', pal, {k: slime_kazan_frame(k) for k in ('idle1', 'idle2', 'jump')},
         "// HD-скін «Я КАЗАН» (етап 4): HD-слизак (форма з gen_slime_hd.py) чавунний, з кришкою-капелюхом, вусами з пари й лавою в роті.")


# ---------------- гаряче джерело 44×60: святилище в стіні, вода б'є в кам'яну чашу ----------------
# Для правої стіни (чаша виступає ліворуч). Тіло (HotSpring.js) — чаша: x 0…27, y 32…53 у клітинках по 2 px.
def hot_spring_frame(kind):
    g = Grid(44, 60)
    rnd = random.Random(3)
    # кладка нижньої частини стіни й боків святилища
    for y in range(0, 60):
        for x in range(12, 44):
            row = y // 5
            off = 4 if row % 2 else 0
            joint = (y % 5 == 4) or ((x + off) % 9 == 0)
            g.g[y][x] = 'd' if joint else ('S' if y % 5 == 0 else 's')
    for _ in range(40):
        x, y = rnd.randrange(13, 44), rnd.randrange(0, 60)
        if g.g[y][x] == 's':
            g.g[y][x] = 'D' if rnd.random() < 0.5 else 'S'
    # перемичка з рунами
    for y in range(0, 7):
        for x in range(12, 44):
            g.g[y][x] = 'H' if y == 0 else ('S' if y in (1, 6) else 's')
    for x in range(15, 43, 6):
        g.stamp(x, 2, ['r.r', '.r.', 'r.r'] if (x // 6) % 2 else ['rrr', 'r..', 'rr.'])
    # колони
    for x0, x1 in ((12, 18), (38, 43)):
        for y in range(7, 33):
            for x in range(x0, x1 + 1):
                g.g[y][x] = 'H' if x == x0 else ('S' if x < x0 + 3 else 's')
            if y % 7 == 3:
                g.put(x0 + 3, y, 'r')
    # ніша-арка
    for y in range(9, 33):
        for x in range(19, 38):
            dx = (x + 0.5 - 28.5) / 9.5
            top = 9 + 6 * (1 - math.sqrt(max(0, 1 - dx * dx)))
            if y + 0.5 >= top:
                g.g[y][x] = 'D' if x < 22 or y < top + 2 else 'd'
    # мох
    for x, y in ((12, 7), (13, 7), (14, 8), (13, 8), (42, 7), (43, 8), (41, 7), (12, 20), (12, 21), (13, 34), (40, 46), (41, 47), (12, 52), (13, 53), (26, 7), (27, 7)):
        g.put(x, y, 'm')
    for x, y in ((13, 7), (42, 7), (12, 21), (40, 46), (26, 7)):
        g.put(x, y, 'M')
    # постамент чаші
    g.poly([(6, 37), (17, 37), (15, 41), (15, 53), (17, 55), (5, 55), (7, 53), (7, 41)], 's',
           lambda x, y: 'S' if x < 9 else ('D' if x > 13 else 's'))
    # чаша: кам'яна плита з заглибленням
    g.poly([(0, 32), (28, 32), (28, 38), (26, 39), (2, 39), (0, 37)], 'S', lambda x, y: 'H' if y == 32 else ('S' if y < 36 else 's'))
    g.poly([(2, 32), (26, 32), (25, 34.6), (3, 34.6)], 'D')
    g.line(1, 38.5, 27, 38.5, 'D')
    if kind != 'dry':
        ph = 0 if kind == 'flow1' else 1
        # вода в чаші
        g.poly([(2.2, 32), (25.8, 32), (25, 34.2), (3, 34.2)], 'w', lambda x, y: 'W' if (x + ph * 3) % 7 == 0 else ('r' if y == 32 else 'w'))
        # струмінь з ніші вниз-ліворуч у чашу
        pts = [(31, 13), (36.5, 16.5), (33, 23), (26, 30), (18, 32.4), (6, 32.4), (12, 27), (20, 21), (27, 15)]
        g.poly(pts, 'w', lambda x, y: 'W' if (x - y + ph * 3) % 6 == 0 else ('t' if (x + y) % 9 == 0 else 'w'))
        g.line(32, 14.5, 18.5, 26.5, 'r')
        # горбик води над чашею (переливається)
        for y in range(24, 33):
            for x in range(1, 27):
                dx, dy = (x + 0.5 - 13.5) / 12.5, (y + 0.5 - 32.4) / 6.0
                if dx * dx + dy * dy <= 1:
                    g.g[y][x] = 'W' if (x * 2 + y + ph * 4) % 9 == 0 else ('r' if dy < -0.75 else 'w')
        # бризки й пара
        drops = [(4, 27), (2, 23), (7, 25), (1, 18), (5, 14)] if ph == 0 else [(3, 28), (1, 24), (6, 22), (3, 16), (6, 12)]
        for x, y in drops:
            g.put(x, y, 'W')
        for x, y in ((9, 29), (11, 27)) if ph else ((10, 28), (12, 26)):
            g.put(x, y, 'r')
    return g.outline('k').rows()


def hot_spring():
    pal = {'k': OUT, 'D': 0x1c2524, 'd': 0x2e3a38, 's': 0x6f7c78, 'S': 0x8f9c96, 'H': 0xbcc8c2, 'm': 0x3f7a28, 'M': 0x6fae4a,
           'r': 0x7fe8ff, 'w': 0x35d3df, 'W': 0xc8fdff, 't': 0x1f8f99}
    emit('hotSpring', pal, {k: hot_spring_frame(k) for k in ('flow1', 'flow2', 'dry')},
         "// HD-гаряче джерело (етап 4): кам'яне святилище з рунами й мохом у стіні, з ніші б'є бірюзова вода в кам'яну чашу.\n"
         "// Для правої стіни (чаша ліворуч); на лівій — flipX. Чаша на тому ж місці, що в старого (тіло — HotSpring.js).")


wall_lava()
basalt()
puddle()
lava_drop()
beam()
spark()
bat_lava()
salamander()
kazan()
lid()
bubble()
ladle()
slime_kazan()
hot_spring()
