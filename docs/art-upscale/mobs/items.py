# HD-предмети й ефекти печери, перемальовані з нуля (етап 1c): шип, серце (+кожух), постріл, дробовик,
# сокира (5 рівнів), капелюх, іній, вени чакри, постріл павутиною. Кожен — функція → кадри; пише sprites_hd/<key>.js.
#   python3 docs/art-upscale/mobs/items.py [ключі...]   (без ключів — усі)
import math, sys
sys.path.insert(0, 'docs/art-upscale')
from draw import Grid, emit
from gen_slime_hd import frame as slime_frame


def spike():
    # сталевий конус вістрям праворуч: верх освітлений, хребет-блік, низ у тіні; біля стіни — кільце з заклепкою
    g = Grid(20, 20)
    cy, base_half, tip = 9.5, 7.6, 18.6
    for y in range(20):
        for x in range(1, 20):
            half = base_half * (1 - (x - 1) / (tip - 1))
            if half <= 0.15:
                continue
            v = (y + 0.5 - cy) / half
            if abs(v) > 1:
                continue
            c = 'I' if v < -0.45 else 'w' if v < -0.15 else 'i' if v < 0.25 else 'j' if v < 0.7 else 'J'
            g.put(x, y, c)
    g.put(17, 9, 'w')
    for y in range(2, 18):  # кільце-основа
        g.put(0, y, 'J'); g.put(1, y, 'j' if 4 < y < 15 else 'J')
        g.put(2, y, 'i' if y < cy else 'j')
    g.put(1, 5, 'I'); g.put(1, 14, 'I')  # заклепки
    return {'spike': g.outline().rows()}


def heart():
    # дві «долі» + трикутник; об'єм від центру лівої долі, блік 2×2 і відблиск
    g = Grid(16, 14)
    def inside(x, y):
        px, py = x + 0.5, y + 0.5
        if (px - 4.9) ** 2 + (py - 4.9) ** 2 <= 3.7 ** 2 or (px - 11.1) ** 2 + (py - 4.9) ** 2 <= 3.7 ** 2:
            return True
        return py >= 4.9 and abs(px - 8) <= (12.9 - py) * 0.86
    for y in range(14):
        for x in range(16):
            if inside(x, y):
                d = math.hypot(x + 0.5 - 4.6, y + 0.5 - 4.2) / 7.0
                g.put(x, y, 'Y' if d < 0.28 else 'X' if d < 1.05 else 'x')
    g.stamp(3, 3, ['ww', 'wY'])
    return {'heart': g.outline().rows()}


def projectile():
    # грудочка слизу: глянцева, з бліком і крапелькою позаду
    g = Grid(8, 8)
    g.ellipse(4.0, 4.0, 3.4, 3.4, ['g', 'G', 'G', 'G', 'L'], bias=0.12)
    g.put(2, 2, 'w'); g.put(3, 2, 'L'); g.put(2, 3, 'L')
    return {'shot': g.rows()}


def shotgun():
    # обріз збоку, дуло праворуч: дерев'яний приклад з текстурою, ствольна коробка, два стволи, цівка, скоба
    g = Grid(20, 8)
    g.poly([(0.2, 2.2), (6.6, 1.6), (6.6, 4.6), (3.6, 5.2), (1.6, 7.6), (0.2, 7.0)], 'W',
           shade=lambda x, y: 'V' if y <= 2 else 'D' if y >= 6 or x == 0 else 'W')
    for x, y in ((2, 4), (3, 3), (4, 4), (1, 5)):
        g.put(x, y, 'D')  # волокна
    for x in range(6, 10):  # ствольна коробка
        for y in range(1, 5):
            g.put(x, y, 'L' if y == 1 else 'M' if y < 4 else 'm')
    for x in range(9, 20):  # два стволи
        g.put(x, 1, 'L'); g.put(x, 2, 'M'); g.put(x, 3, 'm'); g.put(x, 4, 'M' if x > 14 else '.')
    for x in range(10, 15):  # цівка
        g.put(x, 4, 'W'); g.put(x, 5, 'D')
    g.put(19, 1, 'M'); g.put(19, 2, 'k'); g.put(19, 3, 'k')  # дула
    g.stamp(7, 5, ['m ', ' m', 'mm'])  # скоба й гачок
    g.put(8, 2, 'k')  # гвинт
    return {'hold': g.outline().rows()}


AXE_TIERS = {
    # лезо: (кромка, основний, світлий, темний, подвійне?)
    'hold': ('L', 'M', 'L', 'm', False),
    'tier1': ('G', 'M', 'L', 'm', False),
    'tier2': ('G', 'M', 'L', 'm', True),
    'tier3': ('I', 'i', 'I', 'b', True),
    'tier4': ('R', 'M', 'L', 'r', True),
}


def axe_frame(name):
    edge, mid, light, dark, double = AXE_TIERS[name]
    g = Grid(16, 20)
    hx = 8 if double else 11  # руків'я — клітинки hx-1 і hx

    def blade(d):
        # півмісяць: вузька шийка біля руків'я, опукла кромка назовні
        o = hx - 0.5 + d * (6.0 if double else 8.4)
        c = hx - 0.5
        pts = [(c, 4.4), (c + d * 2.6, 4.0), (o - d * 0.6, 0.6), (o + d * 0.8, 3.0), (o + d * 1.0, 6.4),
               (o + d * 0.6, 9.6), (o - d * 0.6, 11.8), (c + d * 2.6, 8.6), (c, 8.2)]
        g.poly(pts, mid, shade=lambda x, y: light if y < 4 else dark if y > 8 else mid)
        for y in range(20):  # кромка: дві крайні клітинки рядка
            xs = [x for x in range(16) if g.get(x, y) in (mid, light, dark) and (x < hx - 1 if d < 0 else x > hx)]
            if xs:
                xe = min(xs) if d < 0 else max(xs)
                g.put(xe, y, edge)
                if name != 'hold':
                    g.put(xe - d, y, edge if name == 'tier4' else light)
    blade(-1)
    if double:
        blade(1)
    for y in range(2, 19):  # руків'я з обмоткою
        g.put(hx - 1, y, 'V'); g.put(hx, y, 'W')
    for y in (12, 14, 16):
        g.put(hx - 1, y, 'D'); g.put(hx, y, 'D')
    pom = {'hold': 'D', 'tier1': 'G', 'tier2': 'G', 'tier3': 'I', 'tier4': 'R'}[name]
    g.put(hx - 1, 18, pom); g.put(hx, 18, pom)
    g.put(hx - 1, 3, 'm'); g.put(hx, 3, 'm'); g.put(hx - 1, 9, 'm'); g.put(hx, 9, 'm')  # оковка
    if name == 'tier3':
        for x, y in ((4, 3), (3, 7), (12, 4), (13, 8)):
            if g.get(x, y) not in '.':
                g.put(x, y, 'w')
    if name == 'tier4':
        for x, y in ((4, 5), (4, 7), (5, 6), (11, 5), (11, 7), (10, 6)):
            g.put(x, y, 'R')
        g.put(hx - 1, 1, 'R'); g.put(hx, 1, 'R')
    return g.outline().rows()


def axe():
    return {n: axe_frame(n) for n in AXE_TIERS}


def hat():
    # солом'яний капелюх у ВЕРХНІЙ частині полотна: Combat ставить його на HAT_Y −15 від центру слизака,
    # а очі HD-слизака вищі й більші, ніж у старого, — криси мають закінчуватись над ними (низ на 14 px з 24).
    g = Grid(20, 12)
    g.ellipse(10, 5.4, 9.2, 1.5, ['s', 'S', 'S', 'T'])
    for y in range(12):
        for x in range(20):
            dx = (x + 0.5 - 10) / 4.6
            dy = (y + 0.5 - 4.6) / 3.9
            if dx * dx + dy * dy <= 1 and y + 0.5 < 5.2:
                c = 'T' if dx < -0.3 and dy < -0.35 else 's' if dx > 0.55 else 'S'
                if (x + y) % 4 == 0 and c == 'S':
                    c = 's'  # плетіння
                g.put(x, y, c)
    for x in range(5, 15):
        if g.get(x, 4) != '.':
            g.put(x, 4, 'r' if x > 11 else 'R')
    return {'hat': g.outline().rows()}


def frost():
    # кірка льоду поверх ворога: кристали по кутах, сніжинки, іскорки — рідко, щоб ворога було видно
    g = Grid(16, 16)
    for (x0, y0, dx, dy) in ((0, 0, 1, 1), (15, 0, -1, 1), (0, 15, 1, -1), (15, 15, -1, -1)):
        g.poly([(x0 + 0.5, y0 + 0.5), (x0 + dx * 4.5 + 0.5, y0 + 0.5), (x0 + 0.5, y0 + dy * 4.5 + 0.5)], 'c',
               shade=lambda x, y, x0=x0, y0=y0: 'w' if abs(x - x0) + abs(y - y0) <= 1 else 'b' if abs(x - x0) + abs(y - y0) >= 3 else 'c')
    for cx, cy in ((8, 5), (10, 11), (4, 9)):
        g.stamp(cx - 1, cy - 1, [' c ', 'cwc', ' c '])
        g.put(cx, cy - 2, 'b'); g.put(cx, cy + 2, 'b')
    for x, y in ((12, 3), (2, 6), (13, 7), (7, 13)):
        g.put(x, y, 'w')
    return {'frost': g.rows()}


def chakra():
    # набряклі вени лише всередині HD-слизака в УСІХ кадрах і повз очі; світла жилка + темна тінь знизу
    masks = []
    for k in ('idle1', 'idle2', 'jump'):
        rows = slime_frame(k)
        m = {(x, y) for y, r in enumerate(rows) for x, c in enumerate(r) if c not in '.k'}
        eyes = {(x + dx, y + dy) for y, r in enumerate(rows) for x, c in enumerate(r) if c == 'w' for dx in (-1, 0, 1) for dy in (-1, 0, 1)}
        masks.append(m - eyes)
    ok = set.intersection(*masks)
    # тільки клітинки, що не на самому краю тіла (щоб вени не лізли на контур)
    ok = {(x, y) for x, y in ok if all((x + dx, y + dy) in set.union(*masks) for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)))}
    ok -= {(x, y) for x in range(10, 18) for y in range(13, 21)}  # повз рот
    g = Grid(24, 24)
    veins = [
        [(5, 16), (6, 13), (5, 11), (6, 9)],
        [(6, 13), (8, 14), (9, 17)],
        [(18, 19), (19, 16), (18, 13)],
        [(19, 16), (17, 17)],
        [(6, 19), (8, 20)],
    ]
    for path in veins:
        for (x0, y0), (x1, y1) in zip(path, path[1:]):
            n = int(max(abs(x1 - x0), abs(y1 - y0))) or 1
            for i in range(n + 1):
                x = round(x0 + (x1 - x0) * i / n)
                y = round(y0 + (y1 - y0) * i / n)
                if (x, y) in ok:
                    g.put(x, y, 'r')
                    if (x, y + 1) in ok and g.get(x, y + 1) == '.':
                        g.put(x, y + 1, 'd')
    for x, y in ((6, 13), (19, 16)):  # вузлики
        if (x, y) in ok:
            g.put(x, y, 'R')
    return {'on': g.rows()}


def webshot():
    # грудка павутини: біла кулька з сірими нитками й хвостиком
    g = Grid(8, 8)
    g.ellipse(4.0, 4.0, 3.4, 3.4, ['g', 'w', 'w', 'w'])
    for x, y in ((3, 2), (4, 2), (5, 3), (5, 4), (4, 5), (3, 5), (2, 4), (4, 4)):
        g.put(x, y, 'g')
    return {'shot': g.rows()}


SPRITES = {
    'spike': (spike, "{ k: C.outline, J: 0x2e3a3f, j: C.metalDark, i: C.metal, I: C.metalLight, w: C.white }"),
    'heart': (heart, "{ k: C.outline, x: C.heartDark, X: C.heart, Y: 0xff8095, w: C.white }"),
    'projectile': (projectile, "{ g: C.slimeDark, G: C.slime, L: C.slimeLight, w: C.white }"),
    'shotgun': (shotgun, "{ k: C.outline, L: C.metalLight, M: C.metal, m: C.metalDark, V: 0xb87a44, W: C.wood, D: C.woodDark }"),
    'axe': (axe, "{ ...base.palette, V: 0xb87a44, b: 0x3d6a8f }"),
    'hat': (hat, "{ ...base.palette, T: 0xfbe6a0 }"),
    'frost': (frost, "base.palette"),
    'chakraVeins': (chakra, "{ ...base.palette, R: 0xff6a8a }"),
    'webShot': (webshot, "base.palette"),
}

if __name__ == '__main__':
    for key in sys.argv[1:] or SPRITES:
        fn, pal = SPRITES[key]
        open(f'src/art/sprites_hd/{key}.js', 'w').write(emit(key, pal, fn(), f"// HD-{key} (етап 1c, перемальований з нуля): cell 2, те саме полотно. Генератор — docs/art-upscale/mobs/items.py;\n// правити можна й тут. key, w, h, анімації — зі старого файлу."))
