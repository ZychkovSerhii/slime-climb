# HD-спрайти зими (апскейл ×2, етап 2): усе перемальовано з нуля фігурами (draw.py), cell 2, w/h/кадри/анімації старі.
# Запуск з кореня репо: python3 docs/art-upscale/mobs/winter.py → src/art/sprites_hd/<key>.js.
# Перегенерація затре ручні правки в .js! candy, snowball, snowflake уже cell 2 — не чіпаємо (як plantBullet).
import math
import random
import sys

sys.path.insert(0, 'docs/art-upscale')
from draw import Grid, mirror
from gen_slime_hd import frame as slime_frame

ONLY = set(sys.argv[1:])


def pal_js(p):
    return '{ ' + ', '.join(f"{k}: 0x{v:06x}" for k, v in p.items()) + ' }'


def body_js(frames):
    return ''.join(f"    {n}: [\n" + ''.join(f"      '{r}',\n" for r in rows) + "    ],\n" for n, rows in frames.items())


def emit(key, palette, frames, comment):
    if ONLY and key not in ONLY:
        return
    src = (f"{comment}\n// Генератор — docs/art-upscale/mobs/winter.py (перегенерація затре ручні правки). key, w, h, анімації — зі старого файлу.\n"
           f"import base from '../sprites/{key}.js';\n\n"
           f"export default {{\n  ...base,\n  cell: 2,\n  palette: {pal_js(palette)},\n  frames: {{\n{body_js(frames)}  }},\n}};\n")
    open(f'src/art/sprites_hd/{key}.js', 'w').write(src)


OUT = 0x0b1610  # C.outline

# ---------------- крижана стіна 30×32: блоки льоду, світлий верх, темні шви, тріщини; край праворуч — сніг з бурульками ----------------
def wall_ice():
    W, H, BW, RH = 30, 32, 25, 8
    g = Grid(W, H)
    for by in range(0, H, RH):
        off = 0 if (by // RH) % 2 == 0 else 7
        cuts = sorted({(off + i * 12) % BW for i in range(3)})
        for y in range(by, by + RH):
            yy = y - by
            for x in range(BW):
                if yy == RH - 1 or x in cuts:
                    c = 's'
                elif yy == 0:
                    c = 'h'
                elif yy == RH - 2 or x + 1 in cuts or x == BW - 1:
                    c = 'i'
                elif x - 1 in cuts or x == 0:
                    c = 'h'
                else:
                    c = 'I'
                g.g[y][x] = c
    # діагональні відблиски всередині блоків (лід прозорий)
    for x0, y0 in ((4, 2), (17, 3), (9, 10), (21, 11), (3, 18), (15, 19), (8, 26), (20, 27)):
        for i in range(3):
            if g.get(x0 + i, y0 + i) == 'I':
                g.put(x0 + i, y0 + i, 'h')
        if g.get(x0 + 1, y0) == 'I':
            g.put(x0 + 1, y0, 'b')
    # тріщини
    for pts in (((11, 1), (12, 3), (11, 5)), ((5, 12), (6, 13), (8, 13)), ((18, 20), (17, 22), (18, 24)), ((13, 28), (15, 29))):
        for (ax, ay), (bx, by_) in zip(pts, pts[1:]):
            g.line(ax, ay, bx, by_, 'c')
    # край: сніг (два стовпці) і іній-перехід
    for y in range(H):
        g.g[y][29] = 'w'
        g.g[y][28] = 'w' if (y % 16) not in (5, 12) else 'W'
        g.g[y][27] = 'W' if (y * 5) % 7 < 4 else 'w'
        g.g[y][26] = 'b' if (y * 3) % 8 == 0 else g.g[y][26]
    # снігові напливи на блоки й бурульки під ними
    for y0 in (6, 22):
        for i in range(3):
            g.put(25 - i, y0 + i // 2, 'w')
        g.put(24, y0 + 2, 'W')
        g.line(23, y0 + 2, 23, y0 + 4, 'b')
    pal = {'s': 0x2a4664, 'i': 0x3a5e80, 'I': 0x456f92, 'h': 0x6d9cc0, 'b': 0xb4dcf0, 'c': 0x2e4f70, 'w': 0xeaf6ff, 'W': 0xa9c4d8}
    emit('wallIce', pal, {'tile': g.rows()},
         "// HD-крижана стіна (етап 2, перемальована): 30×32 по 2 px, блоки льоду з відблисками й тріщинами, край — сніг.\n"
         "// Як wall.js: внутрішній край праворуч, права стіна віддзеркалюється; тайлиться по вертикалі (4 ряди по 8).")


# ---------------- бурулька 20×20: грона крижаних конусів від стіни вістрям праворуч ----------------
def icicle():
    g = Grid(20, 20)

    def cone(x0, yt, yb, tip_x, tip_y):
        def shade(x, y):
            t = (y - yt) / max(1, yb - yt)
            return 'w' if t < 0.18 else ('I' if t < 0.45 else ('i' if t < 0.8 else 'j'))
        g.poly([(x0, yt), (tip_x, tip_y), (x0, yb)], 'i', shade)

    cone(0, 1.5, 18.5, 19.6, 10.5)
    cone(0, 0.5, 8.0, 11.0, 3.2)
    cone(0, 13.0, 19.5, 10.5, 17.6)
    # блиск
    g.line(2, 8, 10, 9.4, 'w')
    g.put(4, 3, 'w')
    pal = {'k': 0x0b1a2a, 'j': 0x3d6a8f, 'i': 0x6fa4c8, 'I': 0xb4dcf0, 'w': 0xeaf6ff}
    emit('icicle', pal, {'icicle': g.outline('k').rows()},
         "// HD-бурулька (етап 2): шип зимових стін, той самий розмір і хітбокс, що spike. Вістрям праворуч.")


# ---------------- ельф 22×26: ковпак з помпоном, гострі вуха, зелена курточка, прозорі крильця (махають) ----------------
def elf_frame(up):
    g = Grid(22, 26)
    # крильця позаду (зліва)
    if up:
        g.poly([(9, 12), (1.0, 4.0), (0.5, 9.0), (6, 14)], 'b')
        g.poly([(9, 14), (2.0, 13.0), (4.0, 17.0)], 'B')
        g.line(8, 12, 2, 6, 'B')
    else:
        g.poly([(9, 13), (0.5, 17.0), (2.0, 21.0), (8, 16)], 'b')
        g.poly([(9, 13), (2.5, 11.0), (5.0, 10.0)], 'B')
        g.line(8, 14, 2, 19, 'B')
    # ноги звисають
    g.line(11, 21, 10.5, 24, 'g', 2)
    g.line(14, 21, 14.5, 24, 'g', 2)
    g.stamp(9, 24, ['nn'])
    g.stamp(14, 24, ['nnn'])
    # курточка
    g.ellipse(12.5, 18.0, 4.6, 4.4, ['g', 'G', 'G', 'L'], bias=0.05)
    g.line(8.5, 19, 16.5, 19, 'y')
    g.put(12, 19, 'Y'); g.put(13, 19, 'Y')
    # руки
    g.line(8.5, 16, 7, 19, 'G', 2)
    g.line(16.5, 16, 18, 18.5, 'G', 2)
    g.put(6.5, 20, 's'); g.put(18.5, 19.5, 's')
    # голова
    g.ellipse(12.6, 10.6, 4.4, 4.0, ['e', 's', 's', 's', 'S'], bias=0.35)
    g.poly([(8.6, 10.0), (5.6, 7.6), (8.8, 11.8)], 's')   # вухо ліве
    g.poly([(16.4, 10.0), (19.6, 7.4), (16.4, 11.8)], 's')  # вухо праве
    # ковпак: від лоба вгору й загнутий праворуч
    g.poly([(7.8, 8.2), (17.4, 8.2), (14.6, 4.0), (16.6, 2.0), (11.4, 2.0)], 'r',
           lambda x, y: 'R' if x >= 15 or y >= 7 and x >= 14 else 'r')
    g.line(8, 8, 17, 8, 'W', 2)
    g.ellipse(16.6, 2.4, 1.6, 1.6, ['B', 'W', 'W'])
    # обличчя: очі праворуч, рум'янець, усмішка
    g.stamp(10, 10, ['wk', 'kk'])
    g.stamp(14, 10, ['wk', 'kk'])
    g.put(10.6, 12.4, 'p'); g.put(15.6, 12.4, 'p')
    g.stamp(12, 13, ['m.m', '.m.'])
    return g.outline('k').rows()


def elf():
    pal = {'k': 0x0b1610, 'b': 0xb4dcf0, 'B': 0xeaf6ff, 'g': 0x1f6a2e, 'G': 0x2e8b3e, 'L': 0x5cc25a, 'y': 0xf2c440, 'Y': 0xfff1a8,
           'n': 0x4e2c12, 'e': 0xc9a07a, 's': 0xf2c29b, 'S': 0xffdcbc, 'r': 0xd2333a, 'R': 0x8e1b24, 'W': 0xeaf6ff,
           'w': 0xffffff, 'p': 0xe8807a, 'm': 0x8e1b24}
    emit('elf', pal, {'fly1': elf_frame(True), 'fly2': elf_frame(False)},
         "// HD-ельф (етап 2, перемальований): 22×26 по 2 px. Ковпак з помпоном, гострі вуха, прозорі крильця.\n"
         "// fly1 — крила вгорі, fly2 — внизу. Анімація 'run' (її викликає код).")


# ---------------- білий ведмідь 32×32: боком мордою праворуч (walk1/2) і на задніх лапах (rear) ----------------
FUR = ['D', 'd', 'w', 'w', 'W']


def bear_walk(step):
    g = Grid(32, 32)
    a = 1.6 if step else -1.6
    # дальні лапи
    for x0, dx in ((8, -a), (21, a)):
        g.line(x0, 20, x0 + dx, 28, 'd', 3)
    # тулуб
    g.ellipse(14.5, 18.5, 12.0, 6.8, FUR, bias=0.05)
    g.ellipse(9.0, 16.6, 6.0, 5.6, FUR, bias=0.1)  # горб-зад
    # ближні лапи
    for x0, dx in ((6, a), (19, -a)):
        g.line(x0, 21, x0 + dx, 28, 'w', 3)
        g.stamp(int(x0 + dx) - 1, 29, ['DDDD'])
    # голова, витягнута вперед
    g.ellipse(25.0, 16.0, 4.6, 4.0, FUR, bias=0.15)
    g.ellipse(28.6, 17.4, 2.8, 2.2, FUR, bias=0.25)  # морда
    g.ellipse(23.0, 12.6, 1.4, 1.3, ['d', 'w', 'w'])  # вухо
    g.put(23.0, 12.8, 'D')
    g.stamp(30, 16, ['nn', 'n.'])  # ніс
    g.stamp(25, 15, ['n'])          # око
    g.line(27, 19.2, 29.6, 19.2, 'D')  # лінія рота
    g.put(2.4, 17.2, 'w'); g.put(2.0, 16.4, 'D')  # хвостик
    return g.outline('k').rows()


def bear_rear():
    g = Grid(32, 32)
    # ноги
    g.ellipse(11.5, 27.0, 3.6, 4.0, FUR, bias=0.1)
    g.ellipse(20.5, 27.0, 3.6, 4.0, FUR, bias=0.0)
    g.stamp(9, 30, ['DDDDD']); g.stamp(18, 30, ['DDDDD'])
    # тулуб
    g.ellipse(16, 20.0, 8.2, 8.6, FUR, bias=0.05)
    g.ellipse(16, 22.0, 4.6, 5.0, ['d', 'w', 'W'], bias=0.2)  # живіт
    # лапи вгору з кігтями
    for s in (-1, 1):
        g.line(16 + s * 7, 16, 16 + s * 12, 7, 'w', 3)
        g.ellipse(16 + s * 12.4, 6.0, 2.2, 2.0, FUR, bias=0.2)
        for i in (-1, 0, 1):
            g.put(16 + s * 12.4 + i, 3.6, 'n')
    # голова
    g.ellipse(16, 10.0, 5.6, 5.0, FUR, bias=0.1)
    g.ellipse(11.4, 5.8, 1.6, 1.6, ['d', 'w']); g.ellipse(20.6, 5.8, 1.6, 1.6, ['d', 'w'])
    g.put(11.4, 6.0, 'D'); g.put(20.6, 6.0, 'D')
    g.stamp(13, 8, ['n....n'])  # очі злі
    g.line(12.5, 7, 14, 7.8, 'D'); g.line(19.5, 7, 18, 7.8, 'D')
    g.ellipse(16, 11.6, 3.0, 2.0, ['d', 'W'])  # морда
    g.stamp(15, 10, ['nn'])
    # пащека ричить
    g.poly([(13.4, 12.6), (18.6, 12.6), (17.6, 16.2), (14.4, 16.2)], 'R', lambda x, y: 'r' if y >= 15 else 'R')
    g.put(14, 13, 'W'); g.put(18, 13, 'W'); g.put(14.6, 15.4, 'W'); g.put(17.4, 15.4, 'W')
    return g.outline('k').rows()


def bear():
    pal = {'k': 0x0b1610, 'D': 0x8fa3b5, 'd': 0xc3cfd9, 'w': 0xf4f7fa, 'W': 0xffffff, 'n': 0x22262c, 'R': 0x5a0f1f, 'r': 0xc0404a}
    emit('bear', pal, {'walk1': bear_walk(0), 'walk2': bear_walk(1), 'rear': bear_rear()},
         "// HD-білий ведмідь (етап 2, перемальований): 32×32 по 2 px. walk1/walk2 — боком мордою праворуч; rear — стоїть і ричить.")


# ---------------- пінгвін 24×20: ковзає на пузі головою праворуч ----------------
def penguin_frame(f):
    g = Grid(24, 20)
    # дальня ласта
    g.poly([(10, 9), (6 if f else 8, 4.5), (13, 8.5)], 'b')
    # тулуб
    g.ellipse(11.5, 12.0, 10.6, 5.0, ['b', 'b', 'B', 'B'], bias=0.0)
    # біле пузо знизу
    g.ellipse(12.0, 15.0, 9.6, 3.0, ['W', 'w', 'w', 'w'], bias=0.4, only='bB')
    # голова
    g.ellipse(19.4, 10.2, 3.8, 3.6, ['b', 'B', 'B'], bias=0.1)
    g.ellipse(20.0, 11.4, 1.8, 1.4, ['W', 'w'])  # щока
    g.stamp(20, 9, ['wk'])
    g.poly([(22.6, 9.6), (24.0, 10.6), (22.6, 11.6)], 'o', lambda x, y: 'O' if y < 10.6 else 'o')
    # ближня ласта
    g.poly([(12, 11), (8 if f else 10, 16.5), (15, 12.5)], 'B')
    # лапки позаду
    g.stamp(0, 12 + f, ['oo', '.o'])
    # іскри снігу з-під пуза
    g.put(3 - f, 17.6, 'w'); g.put(5 + f, 18.6, 'W')
    return g.outline('k').rows()


def penguin():
    pal = {'k': 0x0b1610, 'b': 0x1d2330, 'B': 0x34405a, 'w': 0xffffff, 'W': 0xd8e6f2, 'o': 0xf0b82a, 'O': 0xffd96a}
    emit('penguin', pal, {'slide1': penguin_frame(0), 'slide2': penguin_frame(1)},
         "// HD-пінгвін (етап 2, перемальований): 24×20 по 2 px, ковзає на пузі головою праворуч; кадри — ласти ворушаться.")


# ---------------- Санта 28×28 на летючих санчатах, обличчям праворуч ----------------
def santa_frame(f):
    g = Grid(28, 28)
    bob = f
    # мішок позаду
    g.ellipse(5.5, 15.5 + bob, 4.4, 4.6, ['N', 'n', 'n', 'L'], bias=0.1)
    g.line(5, 11 + bob, 7, 11 + bob, 'y')
    # тіло
    g.ellipse(14.0, 16.0 + bob, 6.4, 5.4, ['R', 'r', 'r', 'P'], bias=0.05)
    g.line(14, 11 + bob, 14, 20 + bob, 'W')
    g.line(8.6, 19 + bob, 19.6, 19 + bob, 'y')  # пояс з пряжкою
    g.stamp(13, 18 + bob, ['yYy'])
    # рука з віжками
    g.line(18, 14 + bob, 22, 17 + bob, 'r', 2)
    g.ellipse(23.0, 17.4 + bob, 1.4, 1.3, ['W', 'W'])
    # голова: обличчя, вуса, борода
    g.ellipse(16.0, 8.6 + bob, 4.0, 3.6, ['e', 's', 's'], bias=0.1)
    g.ellipse(15.6, 11.8 + bob, 4.4, 3.4, ['B', 'W', 'W'], bias=0.15)
    g.stamp(16, 10 + bob, ['WWWW'])
    g.ellipse(19.4, 9.4 + bob, 1.2, 1.1, ['p', 'p'])  # ніс
    g.stamp(17, 7 + bob, ['k'])
    g.line(16.2, 6 + bob, 18.2, 6 + bob, 'W')  # брова
    # шапка, звисає назад з помпоном
    g.poly([(11.4, 6.4 + bob), (20.2, 6.4 + bob), (15.0, 1.4 + bob), (9.4, 3.0 + bob)], 'r',
           lambda x, y: 'R' if x < 12.5 else 'r')
    g.line(11, 6 + bob, 20, 6 + bob, 'W', 2)
    g.ellipse(8.6, 3.4 + bob, 1.5, 1.5, ['B', 'W'])
    # сани: короб і полоз з завитком спереду
    g.poly([(2, 19), (24, 19), (23, 24), (3, 24)], 'n', lambda x, y: 'L' if y < 20 else ('N' if y >= 23 else 'n'))
    g.line(2, 21.4, 24, 21.4, 'y')
    g.line(2, 26.4, 24, 26.4, 'm', 1)
    for x in (6, 19):
        g.line(x, 24, x, 26, 'm')
    g.line(24, 26.4, 26.4, 24.6, 'm'); g.put(26.2, 23.6, 'm'); g.put(25.4, 23.0, 'm')
    # блискітки позаду (кадр)
    for x, y in ((0.6, 23 + (2 if f else 0)), (1.6, 26 - f)):
        g.put(x, y, 'Y')
    return g.outline('k').rows()


def santa():
    pal = {'k': 0x0b1610, 'r': 0xd2333a, 'R': 0x8e1b24, 'P': 0xf06a6a, 'W': 0xf4f7fa, 'B': 0xc3cfd9, 'e': 0xd9a47a, 's': 0xf2c29b,
           'p': 0xe8807a, 'y': 0xf2c440, 'Y': 0xfff1a8, 'n': 0x7a4a24, 'N': 0x4e2c12, 'L': 0xa86a36, 'm': 0x8a9aa0}
    emit('santa', pal, {'fly1': santa_frame(0), 'fly2': santa_frame(1)},
         "// HD-Санта (етап 2, перемальований): 28×28 по 2 px, на летючих санчатах з мішком, обличчям праворуч.\n"
         "// Народний персонаж у загальному вигляді — без чужих логотипів. Кадри — сани гойдаються.")


# ---------------- подарунок 20×20 і подарунок-бомба Шкодька ----------------
def box(g, body, lit, dark, rib, ribL, ribD):
    # коробка з об'ємом: передня грань і верх
    g.poly([(2, 8), (18, 8), (18, 19), (2, 19)], body, lambda x, y: lit if x < 4 else (dark if x >= 16 or y >= 18 else body))
    g.poly([(1, 6), (19, 6), (19, 9), (1, 9)], lit, lambda x, y: lit if y < 7 else body)  # кришка
    g.line(10, 6, 10, 19, rib, 1)
    g.line(9, 6, 9, 19, ribL, 1)
    g.line(1, 7.5, 19, 7.5, rib, 1)
    g.put(10, 18, ribD); g.put(10, 17, ribD)
    # бант
    g.ellipse(6.6, 3.8, 3.0, 2.2, [ribD, rib, ribL])
    g.ellipse(12.6, 3.8, 3.0, 2.2, [ribD, rib, ribL])
    g.ellipse(9.6, 5.0, 1.4, 1.3, [rib, ribL])


def gift():
    g = Grid(20, 20)
    box(g, 'r', 'P', 'R', 'y', 'Y', 'o')
    g.put(4, 11, 'P'); g.put(15, 14, 'R')
    pal = {'k': 0x0b1610, 'r': 0xd2333a, 'R': 0x8e1b24, 'P': 0xf06a6a, 'y': 0xf2c440, 'Y': 0xfff1a8, 'o': 0xb07a14}
    emit('gift', pal, {'gift': g.outline('k').rows()},
         "// HD-подарунок (етап 2): червона коробка із золотим бантом (добрий — дає бонус). Не плутати з фіолетовою giftBomb.")


def gift_bomb(blink):
    g = Grid(20, 20)
    if blink:
        box(g, 'W', 'w', 's', 'y', 'Y', 'o')
    else:
        box(g, 'b', 'P', 'B', 'y', 'Y', 'o')
        g.put(4, 12, 'P')
    # ґніт з іскрою (замість середини банта — вгору)
    g.line(9.6, 4, 11, 1.4, 'n')
    g.put(12, 0.4, 'Y' if blink else 'y'); g.put(11.6, 1.0, 'r')
    if blink:
        g.put(13, 0, 'Y'); g.put(12.4, 1.8, 'Y')
    return g.outline('k').rows()


def giftbomb():
    pal = {'k': 0x0b1610, 'b': 0x7a3fa0, 'B': 0x4e2468, 'P': 0xa86ad0, 'y': 0xf2c440, 'Y': 0xfff1a8, 'o': 0xb07a14,
           'w': 0xffffff, 'W': 0xeaf6ff, 's': 0xa9c4d8, 'n': 0x4e2c12, 'r': 0xf06a1e}
    emit('giftBomb', pal, {'bomb': gift_bomb(False), 'blink': gift_bomb(True)},
         "// HD-подарунок-бомба Шкодька (етап 2): фіолетова коробка з бантом і ґнотом з іскрою; blink — світлий, перед вибухом.\n"
         "// Колір мусить відрізнятися від доброго червоного 'gift' з першого погляду.")


# ---------------- Шкодько 32×32: пухкий зелений гоблін у шапці-ялинці, шарф з мішури, латаний мішок ----------------
SKIN = ['G', 'g', 'g', 'L']


def shkodko_frame(kind):
    g = Grid(32, 32)
    sway = {'dance1': -1, 'dance2': 1}.get(kind, 0)
    # мішок за спиною (праворуч)
    g.ellipse(27.0, 24.0, 4.6, 5.6, ['N', 'n', 'n', 'l'], bias=0.1)
    g.stamp(26, 22, ['pp', 'pp'])
    g.line(27, 18.4, 29, 18.4, 'y')
    # ніжки
    g.ellipse(11 + sway, 29.6, 3.0, 2.0, SKIN)
    g.ellipse(20 + sway, 29.6, 3.0, 2.0, SKIN)
    # тулуб-голова (одне ціле, як слизак)
    g.ellipse(15.5 + sway * 0.5, 20.0, 12.0, 9.6, SKIN, bias=0.05)
    # вуха гострі
    for s in (-1, 1):
        cx = 15.5 + sway * 0.5 + s * 11.0
        g.poly([(cx + s * 0.6, 13.6), (cx + s * 4.6, 10.4), (cx + s * 2.6, 16.0), (cx - s * 1.2, 19.4)], 'g', lambda x, y: 'L' if y < 13 else 'g')
        g.put(cx + s * 2.2, 13.4, 'G')
    # руки: у танці вгору/вниз, у стані — звисають
    if kind in ('dance1', 'dance2'):
        up = 1 if kind == 'dance1' else -1
        g.line(4.5, 20, 1.5, 20 - 6 * up, 'g', 2)
        g.line(26, 21, 29.5, 21 + 4 * up, 'g', 2)
    elif kind == 'laugh':
        g.line(5, 22, 2, 25, 'g', 2)
        g.line(26, 22, 29, 25, 'g', 2)
    # шарф з мішури
    for x in range(5, 27):
        y = 23 + (1 if 9 < x < 22 else 0)
        g.put(x + sway * 0.5, y, 'y' if (x // 2) % 2 else 'Y')
        g.put(x + sway * 0.5, y + 1, 'y' if (x // 2) % 2 == 0 else 'o')
    cx = 15.5 + sway * 0.5
    # очі, рот
    if kind == 'laugh':
        g.line(cx - 6, 15, cx - 3, 14, 'k'); g.line(cx - 3, 14, cx - 1, 15, 'k')
        g.line(cx + 2, 15, cx + 4, 14, 'k'); g.line(cx + 4, 14, cx + 7, 15, 'k')
        g.poly([(cx - 6, 17), (cx + 7, 17), (cx + 4, 22), (cx - 3, 22)], 'm')
        for x in range(int(cx - 5), int(cx + 6), 2):
            g.put(x, 17, 'w')
        g.ellipse(cx + 0.5, 21.0, 2.4, 1.0, ['q', 'q'])
    elif kind == 'stun':
        for ex in (cx - 4, cx + 4):
            g.line(ex - 1.4, 13.6, ex + 1.4, 16.4, 'k'); g.line(ex - 1.4, 16.4, ex + 1.4, 13.6, 'k')
        g.ellipse(cx + 0.5, 19.6, 2.6, 1.6, ['m', 'm'])
        for x, y in ((cx - 8, 7), (cx + 8, 8)):
            g.stamp(int(x), y, ['.Y.', 'YwY', '.Y.'])
    else:
        for ex in (cx - 4, cx + 4):
            g.stamp(int(ex - 1.5), 13, ['.ww.', 'wwkk', 'wwkk', '.wk.'])
        g.line(cx - 6, 12, cx - 3, 12.6, 'G'); g.line(cx + 6, 12, cx + 3, 12.6, 'G')  # хитрі брови
        g.poly([(cx - 5, 18), (cx + 6, 18), (cx + 3, 20.6), (cx - 3, 20.6)], 'm')
        g.put(cx - 4, 18, 'w'); g.put(cx + 4, 18, 'w')
    # шапка-ялинка, кривувата, з кульками й зіркою
    hx = cx - 0.5
    g.poly([(hx - 9, 12.4), (hx + 9, 12.4), (hx + 3, 1.0), (hx - 1, 4.0)], 't',
           lambda x, y: 'T' if (x + y) % 4 == 0 or x > hx + 4 else 't')
    for x, y, c in ((hx - 4, 10, 'o'), (hx + 3, 9, 'y'), (hx, 7, 'o'), (hx + 4, 5, 'B'), (hx - 6, 11.6, 'B')):
        g.put(x, y, c)
    g.line(hx - 8.4, 12, hx + 8.4, 12, 'T')
    g.stamp(int(hx + 2), 0, ['.y.', 'yYy'])
    return g.outline('k').rows()


def shkodko():
    pal = {'k': 0x0b1610, 'G': 0x4f8a24, 'g': 0x7cbf3e, 'L': 0xb4e06a, 't': 0x1f7a3a, 'T': 0x125226, 'o': 0xd2333a,
           'y': 0xf2c440, 'Y': 0xfff1a8, 'B': 0x6fb4f0, 'w': 0xffffff, 'm': 0x5a0f1f, 'q': 0xc0404a,
           'n': 0x9a6a3a, 'N': 0x63401f, 'l': 0xc49058, 'p': 0xd2333a}
    emit('shkodko', pal, {k: shkodko_frame(k) for k in ('dance1', 'dance2', 'laugh', 'stun')},
         "// HD-Шкодько (етап 2, перемальований): 32×32 по 2 px. Оригінальний персонаж (§1): пухкий зелений гоблін-злодюга\n"
         "// у кривій шапці-ялинці з кульками, шарф із мішури, латаний мішок за спиною. dance1/dance2, laugh, stun.")


# ---------------- потяг: вагон 28×20 і паровоз 36×24 (дивиться ліворуч) ----------------
def wheel(g, cx, cy):
    g.ellipse(cx, cy, 2.4, 2.4, ['M', 'm', 'm'])
    g.put(cx, cy, 'k')


def wagon_frame():
    g = Grid(28, 20)
    g.poly([(1.5, 4), (26.5, 4), (26.5, 15), (1.5, 15)], 'r',
           lambda x, y: 'P' if y < 6 else ('R' if y >= 13 else 'r'))
    g.line(1, 4, 26, 4, 'y'); g.line(1, 5, 26, 5, 'y')
    for x0 in (3.5, 11.5, 19.5):
        g.poly([(x0, 7), (x0 + 5, 7), (x0 + 5, 11), (x0, 11)], 'w', lambda x, y: 'W' if y < 9 else 'w')
    g.line(1, 15.6, 26, 15.6, 'M')
    for cx in (7, 21):
        wheel(g, cx, 16.8)
    g.put(0.4, 13, 'M'); g.put(27.4, 13, 'M')  # зчіпки
    return g.outline('k').rows()


def loco_frame():
    g = Grid(36, 24)
    # котел
    g.ellipse(12.0, 13.0, 10.6, 4.6, ['B', 'b', 'b', 'c'], bias=0.05)
    g.poly([(2, 9), (22, 9), (22, 17.4), (2, 17.4)], 'b', lambda x, y: 'c' if y < 10.6 else ('B' if y >= 16 else 'b'))
    for x in (6, 11, 16):
        g.line(x, 9, x, 17, 'y')
    # труба
    g.poly([(4, 2.0), (9, 2.0), (8, 9), (5, 9)], 'm', lambda x, y: 'M' if x >= 7 else 'm')
    g.line(3, 2, 9.6, 2, 'M', 2)
    # фара спереду (ліворуч)
    g.ellipse(1.6, 12.0, 1.6, 1.8, ['y', 'Y'])
    g.put(1, 11.4, 'w')
    # кабіна
    g.poly([(22, 5), (33, 5), (33, 17.4), (22, 17.4)], 'r', lambda x, y: 'R' if y >= 15 or x >= 31 else 'r')
    g.line(21, 4.4, 34, 4.4, 'R', 2)
    g.poly([(24, 7.5), (31, 7.5), (31, 11.5), (24, 11.5)], 'w', lambda x, y: 'W' if y < 9 else 'w')
    # скидач і колеса
    g.poly([(0.4, 20), (3, 16), (3, 20)], 'M')
    g.line(3, 18, 33, 18, 'M')
    for cx in (7, 15, 28):
        wheel(g, cx, 20.0)
    g.line(7, 20, 15, 20, 'y')  # шатун
    return g.outline('k').rows()


def train():
    if ONLY and not ONLY & {'wagon', 'loco', 'train'}:
        return
    pal = {'k': 0x0b1610, 'r': 0xc2302f, 'R': 0x7d1a1c, 'P': 0xe0604a, 'b': 0x2f5e7a, 'B': 0x1c3b4f, 'c': 0x5a8cae,
           'y': 0xf2c440, 'Y': 0xfff1a8, 'm': 0x8a9aa0, 'M': 0x4c5a60, 'w': 0xb4dcf0, 'W': 0xeaf6ff}
    p = pal_js(pal)
    src = ("// HD-потяг Шкодька (етап 2, перемальований): вагон 28×20 і паровоз 36×24 по 2 px. Паровоз дивиться ліворуч\n"
           "// (труба й фара спереду); коли їде праворуч, код віддзеркалює спрайт. Генератор — docs/art-upscale/mobs/winter.py.\n"
           "import { wagon as wagonBase, loco as locoBase } from '../sprites/train.js';\n\n"
           f"const PAL = {p};\n\n"
           f"export const wagon = {{\n  ...wagonBase,\n  cell: 2,\n  palette: PAL,\n  frames: {{\n{body_js({'wagon': wagon_frame()})}  }},\n}};\n\n"
           f"export const loco = {{\n  ...locoBase,\n  cell: 2,\n  palette: PAL,\n  frames: {{\n{body_js({'loco': loco_frame()})}  }},\n}};\n")
    open('src/art/sprites_hd/train.js', 'w').write(src)


# ---------------- мішок Шкодька 12×12 (полотно 24×24) ----------------
def sack_frame(shake):
    g = Grid(12, 12)
    dx = 0.6 if shake else 0
    g.ellipse(6 + dx, 7.6, 4.8, 3.9, ['N', 'n', 'n', 'l'], bias=0.1)
    g.poly([(4.4 + dx, 4.2), (7.6 + dx, 4.2), (6.6 + dx, 2.4), (5.4 + dx, 2.4)], 'n')
    g.line(4.4 + dx, 3.6, 7.6 + dx, 3.6, 'y')
    g.put(4 + dx * 2, 1.2, 'y'); g.put(8 + dx * 2, 1.2, 'y')
    g.stamp(3, 7, ['pp', 'pp'])
    g.put(8.4, 9, 'N')
    if shake:
        g.put(11, 1, 'Y'); g.put(10, 2.4, 'y')
    return g.outline('k').rows()


def sack():
    pal = {'k': 0x0b1610, 'n': 0x9a6a3a, 'N': 0x63401f, 'l': 0xc49058, 'p': 0xd2333a, 'y': 0xf2c440, 'Y': 0xfff1a8}
    emit('sack', pal, {'sack': sack_frame(False), 'shake': sack_frame(True)},
         "// HD-«Мішок Шкодька» (етап 2): латаний мішок за спиною слизака, 12×12 по 2 px (було cell 3); shake — смикнувся.")


# ---------------- скін «Я ШКОДЬКО» 24×24: HD-слизак у зеленому, шапка-ялинка й шарф ----------------
REMAP = {'d': 'D', 'g': 'g', 'G': 'G', 'M': 'L', 'L': 'L'}


def slime_shkodko_frame(kind):
    rows = slime_frame(kind, mouth=True, outline=False)
    g = Grid(24, 24)
    g.g = [[REMAP.get(c, c) for c in r] for r in rows]
    body = [(x, y) for y in range(24) for x in range(24) if g.get(x, y) != '.']
    top = min(y for _, y in body)
    bot = max(y for _, y in body)
    # шарф з мішури — на 2/3 висоти, лише по тілу
    sy = top + int((bot - top) * 0.72)
    for y in (sy, sy + 1):
        for x in range(24):
            if g.get(x, y) not in '.wk':
                g.g[y][x] = 'y' if ((x + y) // 2) % 2 else 'Y'
    # шапка-ялинка, перекриває маківку, кривувата вправо
    hy = top + 2
    g.poly([(5.5, hy + 0.6), (17.5, hy + 0.6), (14.0, hy - 6.4), (11.0, hy - 4.0)], 't',
           lambda x, y: 'T' if (x + y) % 4 == 0 or x > 14 else 't')
    g.line(6, hy, 17, hy, 'T')
    g.put(9, hy - 1, 'o'); g.put(13, hy - 3, 'y')
    g.put(14.6, hy - 7.0, 'o')
    return g.outline('k').rows()


def slime_shkodko():
    pal = {'k': 0x0b1610, 'D': 0x2f5a14, 'g': 0x4f8a24, 'G': 0x7cbf3e, 'L': 0xb4e06a, 'w': 0xffffff,
           't': 0x1f7a3a, 'T': 0x125226, 'o': 0xd2333a, 'y': 0xf2c440, 'Y': 0xfff1a8}
    emit('slimeShkodko', pal, {k: slime_shkodko_frame(k) for k in ('idle1', 'idle2', 'jump')},
         "// HD-скін «Я ШКОДЬКО» (етап 2): HD-слизак (форма з gen_slime_hd.py) у зеленому, з шапкою-ялинкою й шарфом з мішури.")


wall_ice()
icicle()
elf()
bear()
penguin()
santa()
gift()
giftbomb()
shkodko()
train()
sack()
slime_shkodko()
