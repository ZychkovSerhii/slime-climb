# HD-скіни магазину (апскейл ×2, етап 6): кожен скін — форма HD-слизака (gen_slime_hd.py) з нуля в новому образі,
# постріли скінів — 8×8 з нуля. cell 2, w/h/кадри/анімації — зі старих файлів.
# Запуск з кореня репо: python3 docs/art-upscale/mobs/skins.py [key ...] → src/art/sprites_hd/<key>.js.
# Перегенерація затре ручні правки в .js!
import sys

sys.path.insert(0, 'docs/art-upscale')
from draw import Grid, mirror
from gen_slime_hd import frame as slime_frame

ONLY = set(sys.argv[1:])
KINDS = ('idle1', 'idle2', 'jump')
OUT = 0x0b1610  # C.outline
SLIME = {'d': 0x17703c, 'g': 0x1f8a4c, 'G': 0x3ccf6a, 'M': 0x62e07c, 'L': 0x9cff8a}  # як у HD-слизака


def pal_js(p):
    return '{ ' + ', '.join(f"{k}: 0x{v:06x}" for k, v in p.items()) + ' }'


def body_js(frames):
    return ''.join(f"    {n}: [\n" + ''.join(f"      '{r}',\n" for r in rows) + "    ],\n" for n, rows in frames.items())


def emit(key, palette, frames, comment):
    if ONLY and key not in ONLY:
        return
    src = (f"{comment}\n// Генератор — docs/art-upscale/mobs/skins.py (перегенерація затре ручні правки). key, w, h, анімації — зі старого файлу.\n"
           f"import base from '../sprites/{key}.js';\n\n"
           f"export default {{\n  ...base,\n  cell: 2,\n  palette: {pal_js(palette)},\n  frames: {{\n{body_js(frames)}  }},\n}};\n")
    open(f'src/art/sprites_hd/{key}.js', 'w').write(src)


class Slime:
    """HD-слизак без контуру + розмітка: тіло, очі, рот."""

    def __init__(self, kind, remap, mouth=True):
        rows = slime_frame(kind, mouth=mouth, outline=False)
        self.kind = kind
        self.g = Grid(24, 24)
        self.g.g = [[remap.get(c, c) for c in r] for r in rows]
        g = self.g
        self.body = {(x, y) for y in range(24) for x in range(24) if g.get(x, y) != '.'}
        self.top = min(y for _, y in self.body)
        self.bot = max(y for _, y in self.body)
        near_w = lambda x, y: any(g.get(x + dx, y + dy) == 'w' for dx in (-1, 0, 1) for dy in (-1, 0, 1))
        self.eye = {(x, y) for x, y in self.body if g.get(x, y) == 'w' or (g.get(x, y) == 'k' and near_w(x, y))}
        self.mouth = {(x, y) for x, y in self.body if g.get(x, y) == 'k' and (x, y) not in self.eye}
        ex = sorted({x for x, _ in self.eye})
        gap = next((a for a, b in zip(ex, ex[1:]) if b - a > 1), ex[-1])
        self.left_eye = {p for p in self.eye if p[0] <= gap}
        self.right_eye = self.eye - self.left_eye
        self.ey0 = min(y for _, y in self.eye)
        self.ey1 = max(y for _, y in self.eye)
        self.my0 = min((y for _, y in self.mouth), default=self.ey1 + 2)
        self.mx = sum(x for x, _ in self.mouth) / len(self.mouth) if self.mouth else 13.5

    def row(self, y):
        xs = [x for x, yy in self.body if yy == y]
        return (min(xs), max(xs)) if xs else (None, None)

    def skin(self, y):
        """Клітинки тіла в рядку, крім очей і рота."""
        return [(x, y) for x, yy in self.body if yy == y and (x, y) not in self.eye and (x, y) not in self.mouth]

    def fill(self, cells, c):
        for x, y in cells:
            self.g.g[y][x] = c

    def done(self):
        return self.g.outline('k').rows()


def ear(g, tip, a, b, outer, inner):
    """Трикутне вухо: tip — кінчик, a/b — основа; всередині менший трикутник."""
    g.poly([tip, a, b], outer)
    cx, cy = (tip[0] + a[0] + b[0]) / 3, (tip[1] + a[1] + b[1]) / 3
    sh = lambda p: (cx + (p[0] - cx) * 0.5, cy + (p[1] - cy) * 0.5 + 0.4)
    g.poly([sh(tip), sh(a), sh(b)], inner)


# ---------------- Асасин: темний каптур з гострим верхом, тінь під каптуром, червоний пояс з пряжкою ----------------
def assassin_frame(kind):
    s = Slime(kind, {}, mouth=False)
    g = s.g
    hood_bot = s.ey1 + 1
    hood = {'M': 'h', 'G': 'H', 'L': 'j', 'g': 'S', 'd': 'S'}
    for x, y in s.body:
        if y <= hood_bot and (x, y) not in s.eye:
            g.g[y][x] = hood.get(g.g[y][x], g.g[y][x])
    # гострий верх каптура, трохи завалений вправо
    t = s.top
    g.poly([(7.5, t + 1.2), (16.5, t + 1.2), (14.2, t - 2.6)], 'H', lambda x, y: 'h' if x < 13 else 'H')
    # проріз: тінь довкола очей, кути заокруглені
    x0 = min(x for x, _ in s.eye) - 1
    x1 = max(x for x, _ in s.eye) + 1
    for y in range(s.ey0 - 1, s.ey1 + 2):
        for x in range(x0, x1 + 1):
            corner = (x in (x0, x1)) and (y in (s.ey0 - 1, s.ey1 + 1))
            if (x, y) in s.body and (x, y) not in s.eye and not corner:
                g.g[y][x] = 's'
    # рубець каптура
    for x, y in s.skin(hood_bot + 1):
        g.g[y][x] = 'S'
    # пояс: 2 ряди, пряжка посередині
    for i, c in ((2, 'r'), (3, 'R')):
        s.fill(s.skin(hood_bot + i), c)
    bx = 11
    g.stamp(bx, hood_bot + 2, ['yY', 'Yq'])
    # кінці пояса звисають збоку
    lo, _ = s.row(hood_bot + 4)
    if lo is not None:
        g.put(lo + 2, hood_bot + 4, 'R'); g.put(lo + 3, hood_bot + 4, 'r'); g.put(lo + 2, hood_bot + 5, 'R')
    return s.done()


def assassin():
    pal = {'k': OUT, 'S': 0x1e2134, 'H': 0x2b2f45, 'h': 0x4a5070, 'j': 0x6a7298, 's': 0x0d0f18, 'w': 0xe8f6ff,
           'r': 0xb3202a, 'R': 0x7a1520, 'y': 0xc8ccd8, 'Y': 0x8a8ea0, 'q': 0x555a6c, **SLIME}
    emit('skinAssassin', pal, {k: assassin_frame(k) for k in KINDS},
         "// HD-скін «Асасин» (етап 6): HD-слизак у темному каптурі з гострим верхом, тінь довкола очей, червоний пояс з пряжкою.")


# ---------------- Главнокомандувачка: кашкет з кокардою, еполети, медаль, помада й вії ----------------
def commander_frame(kind):
    s = Slime(kind, {})
    g = s.g
    s.fill(s.mouth, 'r')
    # вії — на зовнішніх кутах очей
    lx = min(x for x, _ in s.left_eye); rx = max(x for x, _ in s.right_eye)
    ly = min(y for _, y in s.left_eye)
    for x, y in ((lx - 1, ly + 1), (lx - 1, ly), (lx, ly - 1)):
        g.put(x, y, 'k')
    for x, y in ((rx + 1, ly + 1), (rx + 1, ly), (rx, ly - 1)):
        g.put(x, y, 'k')
    # кашкет: широка тулія над маківкою, чорний козирок-околиш, кокарда
    t = s.top
    cy = t - 0.2
    for y in range(24):
        for x in range(24):
            dx, dy = (x + 0.5 - 12.3) / 8.6, (y + 0.5 - cy) / 3.0
            if dx * dx + dy * dy <= 1 and y <= t + 1:
                g.g[y][x] = 'q' if dx < -0.35 and dy < 0.2 else ('P' if dx > 0.45 else 'p')
    x_lo = min(x for x in range(24) if g.get(x, t + 1) in 'pqP')
    x_hi = max(x for x in range(24) if g.get(x, t + 1) in 'pqP')
    for x in range(x_lo + 1, x_hi):
        g.put(x, t + 2, 'v')
    for x in range(x_lo + 2, x_hi - 3):
        g.put(x, t + 2, 'V' if x < 9 else 'v')
    g.stamp(11, t - 1, ['yY', 'YY'])
    g.put(12, t - 2, 'y')
    # еполети з бахромою на «плечах»
    sy = s.ey1 + 1
    lo, hi = s.row(sy)
    for x in (lo, lo + 1):
        g.put(x, sy, 'y'); g.put(x, sy + 1, 'Y')
    for x in (hi, hi - 1):
        g.put(x, sy, 'y'); g.put(x, sy + 1, 'Y')
    g.put(lo, sy + 2, 'Y'); g.put(hi, sy + 2, 'Y')
    # медаль: синя стрічка і золотий кружечок, ліворуч унизу
    mx, my = 6, s.bot - 6
    g.stamp(mx, my, ['bB', 'bB', 'yY', 'YY'])
    g.put(mx, my + 2, 'w')
    return s.done()


def commander():
    pal = {'k': OUT, 'P': 0x4b5a2a, 'p': 0x6b7d3c, 'q': 0x8a9c52, 'v': 0x1a1a1a, 'V': 0x3a3a40,
           'y': 0xffcf3f, 'Y': 0xc9962a, 'b': 0x3a6fd8, 'B': 0x24489a, 'r': 0xe0405a, 'w': 0xffffff, **SLIME}
    emit('skinCommander', pal, {k: commander_frame(k) for k in KINDS},
         "// HD-скін «Жінка Главнокомандувач» (етап 6): HD-слизачка в кашкеті з кокардою, з еполетами, медаллю, помадою й віями.\n"
         "// Оригінальний образ, без реальних людей і чужих персонажів.")


# ---------------- Єнот: сірий, вушка, чорна маска з білою смугою на лобі, світла мордочка, чорний ніс ----------------
RACCOON = {'M': 'Q', 'G': 'R', 'g': 'r', 'd': 'z', 'L': 'W'}


def raccoon_frame(kind):
    s = Slime(kind, RACCOON)
    g = s.g
    t = s.top
    small = kind == 'jump'
    for d in (-1, 1):
        tip = (12 + d * (5.2 if small else 6.6), t - (1.6 if small else 2.6))
        a = (12 + d * (2.4 if small else 3.2), t + 1.6)
        b = (12 + d * (6.6 if small else 8.8), t + 2.8)
        ear(g, tip, a, b, 'R', 'm')
    # маска: смуга через очі, ширша за них, з білою облямівкою зверху
    x0 = min(x for x, _ in s.eye) - 1
    x1 = max(x for x, _ in s.eye) + 1
    for y in range(s.ey0 + 1, s.ey1 + 2):
        for x in range(x0, x1 + 1):
            if (x, y) in s.body and (x, y) not in s.eye:
                if y == s.ey1 + 1 and x0 + 3 <= x <= x1 - 3:
                    continue  # під очима маска розходиться — видно мордочку
                g.g[y][x] = 'm'
    for x in range(x0 + 1, x1):
        if (x, s.ey0) in s.body and (x, s.ey0) not in s.eye:
            g.g[s.ey0][x] = 'W'
    # біла смуга на лобі між вушками
    for y in range(t, s.ey0 - 1):
        for x in (11, 12):
            if (x, y) in s.body:
                g.g[y][x] = 'W'
    # мордочка й ніс
    mcx = s.mx
    for x, y in list(s.body):
        dx, dy = (x + 0.5 - mcx - 0.5) / 3.6, (y + 0.5 - s.my0 - 0.4) / 2.2
        if dx * dx + dy * dy <= 1 and (x, y) not in s.eye and (x, y) not in s.mouth and g.g[y][x] != 'm':
            g.g[y][x] = 'W'
    nx = int(mcx)
    g.stamp(nx, s.my0 - 1, ['mm'])
    # смугасті боки (як хвіст єнота)
    for y in range(s.bot - 5, s.bot + 1, 3):
        lo, hi = s.row(y)
        if lo is None:
            continue
        for x in (lo, lo + 1, hi, hi - 1):
            g.put(x, y, 'z')
    return s.done()


def raccoon():
    pal = {'k': OUT, 'z': 0x404049, 'r': 0x5b5b66, 'R': 0x8a8a96, 'Q': 0xa8a8b6, 'W': 0xe6e6ee, 'm': 0x1d1d24,
           'w': 0xffffff}
    emit('skinRaccoon', pal, {k: raccoon_frame(k) for k in KINDS},
         "// HD-скін «Єнот» (етап 6): сірий HD-слизак-єнот — вушка, чорна маска з білою смугою, світла мордочка, смугасті боки.")


# ---------------- Мурзик: рудий кіт — вушка з рожевим, чубчик, смужки на лобі, ластовиння, вуса, світла грудка ----------------
MURZIK = {'M': 'Q', 'G': 'O', 'g': 'o', 'd': 'u', 'L': 'c'}


def murzik_frame(kind):
    s = Slime(kind, MURZIK)
    g = s.g
    t = s.top
    small = kind == 'jump'
    for d in (-1, 1):
        tip = (12 + d * (5.0 if small else 6.0), t - (1.8 if small else 2.8))
        a = (12 + d * (2.4 if small else 3.0), t + 1.4)
        b = (12 + d * (6.4 if small else 8.2), t + 2.6)
        ear(g, tip, a, b, 'O', 'p')
    # чубчик
    for x, y in ((11, t - 1), (12, t - 2), (12, t - 1), (13, t - 1), (14, t - 2)):
        g.put(x, y, 'O')
    # смужки на лобі
    for x in (9, 12, 15):
        for y in (t + 1, t + 2):
            if (x, y) in s.body and (x, y) not in s.eye:
                g.g[y][x] = 'o'
    # світла грудка
    for x, y in s.body:
        dx, dy = (x + 0.5 - 12) / 4.8, (y + 0.5 - (s.bot - 2.2)) / 3.2
        if dx * dx + dy * dy <= 1 and g.g[y][x] in 'Oo':
            g.g[y][x] = 'c'
    # ніс (рожевий) над ротом, ластовиння й вуса на щоках
    nx = int(s.mx)
    g.stamp(nx, s.my0 - 1, ['pp'])
    lo, hi = s.row(s.my0)
    for x, y in ((lo + 2, s.my0 - 1), (lo + 3, s.my0), (lo + 4, s.my0 - 1), (hi - 2, s.my0 - 1), (hi - 3, s.my0), (hi - 4, s.my0 - 1)):
        if (x, y) in s.body and (x, y) not in s.eye:
            g.g[y][x] = 'f'
    y = s.my0 + 1  # вуса: дві рисочки на кожній щоці
    lo, hi = s.row(y)
    for x, yy in ((lo + 1, y), (lo + 2, y), (lo + 1, y + 2), (lo + 2, y + 1), (hi - 1, y), (hi - 2, y), (hi - 1, y + 2), (hi - 2, y + 1)):
        g.put(x, yy, 'u')
    return s.done()


def murzik():
    pal = {'k': OUT, 'u': 0x8a4a18, 'o': 0xc9762a, 'O': 0xf2a03a, 'Q': 0xffc062, 'c': 0xffe2b8,
           'f': 0x9a5a20, 'p': 0xf08a8a, 'w': 0xffffff}
    emit('skinMurzik', pal, {k: murzik_frame(k) for k in KINDS},
         "// HD-скін «Мурзик» (етап 6): рудий кіт-слизак — вушка з рожевим, чубчик, смужки, ластовиння, вуса, світла грудка.\n"
         "// Власний малюнок за загальними рисами — без перемальовування чужої картинки.")


# ---------------- Пес-патріот: вуха-лопухи, світла морда, чорний ніс, язик, синьо-жовта хустка ----------------
DOG = {'L': 'H', 'M': 'T', 'G': 't', 'g': 'q', 'd': 'Q'}


def dog_frame(kind):
    s = Slime(kind, DOG)
    g = s.g
    t = s.top
    small = kind == 'jump'
    drop = 7.5 if small else 9.5
    # вуха звисають по боках голови (очі не перекриваємо)
    left = [(4.2, t + 0.6), (7.6, t + 1.0), (6.0, t + drop), (2.6, t + drop - 0.6), (1.0, t + 4.0)]
    if small:
        left = [(x + 2.0, y) for x, y in left]
    for pts in (left, [(24 - x, y) for x, y in left]):
        g.poly(pts, 'b', lambda x, y: 'B' if y >= t + drop - 2 else 'b')
    # очі поверх вух, якщо вухо зачепило
    rows0 = slime_frame(kind, outline=False)
    for x, y in s.eye:
        g.g[y][x] = rows0[y][x]
    # світла морда довкола рота
    for x, y in s.body:
        dx, dy = (x + 0.5 - s.mx - 0.5) / 4.0, (y + 0.5 - s.my0 - 0.6) / 2.6
        if dx * dx + dy * dy <= 1 and (x, y) not in s.mouth and g.g[y][x] in 'tTq':
            g.g[y][x] = 'H'
    nx = int(s.mx)
    g.stamp(nx - 1, s.my0 - 1, ['Nnnn'])
    # язик під усмішкою
    my1 = max(y for _, y in s.mouth)
    g.put(nx, my1 + 1, 'p'); g.put(nx + 1, my1 + 1, 'p')
    # хустка: синій верх, жовтий низ і вузлик-трикутник спереду
    sy = my1 + 3 if not small else my1 + 2
    for i, c in enumerate('UUYY'):
        y = sy + i
        for x, yy in s.body:
            if yy == y:
                g.g[y][x] = c.lower() if (x + i) % 5 == 0 else c
    g.poly([(9.5, sy + 3.5), (14.5, sy + 3.5), (12.0, sy + 6.5)], 'Y', lambda x, y: 'y' if x >= 12 else 'Y')
    return s.done()


def dog():
    pal = {'k': OUT, 'Q': 0x6e4f2a, 'q': 0x9c7440, 't': 0xc49a5c, 'T': 0xe0b878, 'H': 0xf6dcae, 'b': 0x6b4423,
           'B': 0x4a2e16, 'n': 0x1d1d24, 'N': 0x5a5a66, 'p': 0xe86a7a, 'U': 0x2f6fd6, 'u': 0x2458b0,
           'Y': 0xffd23f, 'y': 0xd9ad20, 'w': 0xffffff}
    emit('skinDog', pal, {k: dog_frame(k) for k in KINDS},
         "// HD-скін «Пес-патріот» (етап 6): власний пес-слизак — вуха-лопухи, світла морда, чорний ніс, язик,\n"
         "// синьо-жовта хустка з вузликом. Не реальний пес-знаменитість (правило гри: без чужих персонажів).")


# ---------------- постріли скінів 8×8 ----------------
def shot_assassin():
    g = Grid(8, 8)
    for y in range(8):
        for x in range(8):
            dx, dy = abs(x - 3.5), abs(y - 3.5)
            if (dx <= 0.5 and dy <= 3.5) or (dy <= 0.5 and dx <= 3.5) or dx + dy <= 3:
                g.g[y][x] = 'P' if (x - 3.5) + (y - 3.5) < 0 else 'p'
    g.put(3, 3, 'w'); g.put(4, 4, 'q')
    emit('shotAssassin', {'p': 0x5a2a8a, 'P': 0x9a5ad0, 'q': 0x3a1a5a, 'w': 0xffffff}, {'shot': g.rows()},
         "// HD-постріл скіна «Асасин» (етап 6): фіолетова чотирикутна зірочка.")


def shot_commander():
    rows = ['...wy...', '..wyyY..', '..yyyY..', '..cccC..', '..yyyY..', '..yyYY..', '.YYYYYC.', '........']
    emit('shotCommander', {'w': 0xfff3b0, 'y': 0xffd84a, 'Y': 0xc9a020, 'c': 0xa07818, 'C': 0x7a5a10}, {'shot': rows},
         "// HD-постріл скіна «Жінка Главнокомандувач» (етап 6): золотий патрон.")


def shot_raccoon():
    rows = ['....s...', '..bBBB..', '.bBbBBB.', '.BBBBBB.', '..aAAa..', '..wAAA..', '...AA...', '........']
    emit('shotRaccoon', {'s': 0x3a2410, 'b': 0x7a5430, 'B': 0x5a3a1a, 'a': 0xc08a4a, 'A': 0x8a5a30, 'w': 0xffe2b0},
         {'shot': rows}, "// HD-постріл скіна «Єнот» (етап 6): жолудь.")


def shot_murzik():
    g = Grid(8, 8)
    g.ellipse(3.6, 3.6, 3.1, 3.1, ['O', 'o', 'o', 'Q'], bias=0.1)
    for x, y in ((2, 2), (3, 3), (4, 4), (5, 5), (1, 4), (2, 5), (4, 1), (5, 2)):
        if g.get(x, y) != '.':
            g.put(x, y, 'O')
    g.put(6, 6, 'o'); g.put(7, 7, 'o')
    emit('shotMurzik', {'O': 0xc9762a, 'o': 0xf2a03a, 'Q': 0xffd090}, {'shot': g.rows()},
         "// HD-постріл скіна «Мурзик» (етап 6): рудий клубочок з ниткою.")


def shot_dog():
    rows = ['........', '.w....w.', 'www..wwg', '.wwwwwg.', '.wwwwgg.', 'wwg..ggg', '.g....g.', '........']
    emit('shotDog', {'w': 0xffffff, 'g': 0xc8c8d0}, {'shot': rows},
         "// HD-постріл скіна «Пес-патріот» (етап 6): кісточка.")


assassin()
commander()
raccoon()
murzik()
dog()
shot_assassin()
shot_commander()
shot_raccoon()
shot_murzik()
shot_dog()
