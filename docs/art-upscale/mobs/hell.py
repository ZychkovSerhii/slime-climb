# Спрайти пекла (біом 6, PR 1) — одразу HD (cell 2), старої версії немає. Друкує .js у src/art/sprites/.
# Запуск з кореня репо: python3 docs/art-upscale/mobs/hell.py. Перегенерація затре ручні правки в .js!
# Вигляд свій (не Minecraft): свинорил-мрець з тесаком, вогняний дух-жаровня з вугільними стрижнями, кам'яна рамка порталу.
import math
import random
import sys

sys.path.insert(0, 'docs/art-upscale')
from draw import Grid, mirror


def emit(key, w, h, palette, frames, comment, anims=None):
    body = ''.join(f"    {n}: [\n" + ''.join(f"      '{r}',\n" for r in rows) + "    ],\n" for n, rows in frames.items())
    pal = '{ ' + ', '.join(f"{k}: 0x{v:06x}" for k, v in palette.items()) + ' }'
    an = ''
    if anims:
        an = '  anims: {\n' + ''.join(f"    {n}: {{ frames: [{', '.join(repr(f) for f in fr)}], fps: {fps}, repeat: -1 }},\n" for n, (fr, fps) in anims.items()) + '  },\n'
    src = (f"{comment}\n// Генератор — docs/art-upscale/mobs/hell.py (перегенерація затре ручні правки).\n\n"
           f"export default {{\n  key: '{key}',\n  w: {w},\n  h: {h},\n  cell: 2,\n  palette: {pal},\n  frames: {{\n{body}  }},\n{an}}};\n")
    open(f'src/art/sprites/{key}.js', 'w').write(src.replace("'", "'"))


OUT = 0x1a0a0c

# ---------------- стіна пекла: пористий брудно-червоний камінь, темні тріщини, рожеві вкраплення ----------------
def wall_hell():
    W, H = 30, 32
    rnd = random.Random(6)
    g = Grid(W, H)
    # базовий шум 3 тонами, тайлиться по вертикалі (синус по y з періодом H)
    for y in range(H):
        for x in range(W):
            v = (math.sin(x * 0.9 + 1.3) + math.sin(y * 2 * math.pi / H * 3 + x * 0.4) + math.sin((x + y) * 0.7)) / 3
            v += rnd.uniform(-0.25, 0.25)
            g.g[y][x] = 'd' if v < -0.35 else ('b' if v < 0.3 else 'B')
    # пори: темні ямки з підсвіченим нижнім краєм
    for _ in range(26):
        cx, cy = rnd.randrange(1, W - 5), rnd.randrange(1, H - 1)
        g.put(cx, cy, 'p')
        if rnd.random() < 0.6:
            g.put(cx + 1, cy, 'p')
        g.put(cx, cy + 1, 'B') if cy + 1 < H else None
    # тріщини: зигзаг униз, тайлиться (y по модулю H)
    for x0, y0, n in ((6, 0, 14), (17, 9, 12), (11, 20, 16), (22, 26, 10)):
        x = x0
        for i in range(n):
            y = (y0 + i) % H
            g.g[y][x] = 'c'
            if i % 3 == 0 and x + 1 < W - 4:
                g.g[y][x + 1] = 'c'
            x += (1 if i % 4 == 0 else -1 if i % 4 == 2 else 0)
            x = max(1, min(W - 6, x))
    # рожеві вкраплення
    for _ in range(14):
        x, y = rnd.randrange(0, W - 5), rnd.randrange(0, H)
        if g.g[y][x] in 'bB':
            g.g[y][x] = 'r'
    # внутрішній край (праворуч): темна кромка і жар під нею
    for y in range(H):
        g.g[y][W - 1] = 'c'
        g.g[y][W - 2] = 'd' if (y // 4) % 2 else 'c'
        g.g[y][W - 3] = 'h' if (y * 7) % 11 < 3 else g.g[y][W - 3]
    pal = {'d': 0x4a1416, 'b': 0x6e2020, 'B': 0x8c2e28, 'p': 0x2a0a0c, 'c': 0x1c0607, 'r': 0xe07a8a, 'h': 0xc8481e}
    emit('wallHell', 60, 64, pal, {'tile': g.rows()},
         "// Плитка стіни пекла (біом 6): пористий брудно-червоний камінь з темними тріщинами й рожевими вкрапленнями.\n"
         "// Як wall.js: внутрішній край праворуч (жар під кромкою), права стіна віддзеркалюється; тайлиться по вертикалі.")


# ---------------- лава, що пульсує (замість шипа): горб лави від стіни вістрям у прохід ----------------
def lava_pulse():
    W, H = 25, 20
    frames = {}
    for name, bulge, drip in (('a', 0.0, 0), ('b', 1.2, 1)):
        g = Grid(W, H)
        # горб: півеліпс від лівого краю (стіна), верх — «язик» у прохід
        g.ellipse(-2, 10, 18 + bulge, 7.6, ['o', 'O', 'y', 'Y'], bias=0.05)
        g.ellipse(16.5 + bulge, 7.0, 4.4, 3.4, ['o', 'O', 'y', 'Y'], bias=0.15)  # язик вище
        g.ellipse(13, 14.2, 3.4, 2.4, ['r', 'o', 'O'])  # нижчий горбик
        # скоринка: темні плями на поверхні
        for x, y in ((4, 4), (5, 4), (9, 3), (3, 15), (8, 16), (11, 5), (12, 15)):
            if g.get(x, y) != '.':
                g.put(x, y, 'r')
        # біла гаряча серцевина
        g.ellipse(6, 10, 4.2, 3.0, ['y', 'Y', 'w'], only='oOyY')
        # бульбашка
        bx = 12 if name == 'a' else 15
        g.stamp(bx, 8, ['YY', 'Yw'])
        if drip:
            g.put(21, 9, 'O'); g.put(22, 10, 'o')
        frames[name] = g.outline('k').rows()
    pal = {'k': 0x3a0a04, 'r': 0x7a1a08, 'o': 0xc8381a, 'O': 0xf06a1e, 'y': 0xffb43a, 'Y': 0xffe07a, 'w': 0xfff6d8}
    emit('lavaPulse', 50, 40, pal, frames,
         "// Лава, що пульсує (біом 6): замість шипа, вістрям праворуч (права стіна — віддзеркалення). Пульс — масштаб у LavaPulse.",
         {'bubble': (['a', 'b'], 3)})


# ---------------- свинорил-мрець: згорблений, сіро-рожева гнила шкіра, ікла, ганчірки, іржавий тесак ----------------
SKIN = ['s', 'S', 'P', 'Q']


def pig_frame(step, swing):
    W, H = 22, 28
    g = Grid(W, H)
    lift = 1 if step else 0
    # ноги
    g.line(8, 21, 7 - step, 26, 'n', 2)
    g.line(12, 21, 13 + step, 26 - lift, 'n', 2)
    g.stamp(5 - step, 26, ['hhh'])
    g.stamp(12 + step, 26 - lift, ['hhh'])
    # тулуб у ганчірках
    g.ellipse(10, 17, 5.2, 5.6, ['c', 'C', 'C', 'D'])
    for y in range(13, 23):
        if (y % 3 == 0):
            g.put(6 + (y % 2), y, 'c')
    g.put(9, 21, '.'); g.put(13, 22, '.')  # рвані краї
    # голова: велика, рило вперед (праворуч)
    g.ellipse(10, 8.2, 6.2, 5.6, SKIN, bias=0.05)
    g.ellipse(15.6, 9.6, 2.9, 2.3, SKIN, bias=0.25)  # рило
    g.put(16, 9, 'k'); g.put(17, 10, 'k')            # ніздрі
    # вухо обвисле
    g.poly([(5.0, 4.5), (2.0, 7.5), (5.5, 7.0)], 'S')
    # оголена кістка на щоці (гниле)
    g.stamp(7, 9, ['bB', 'Bb'])
    # очі: одне червоне, одне біле мертве
    g.stamp(11, 6, ['RR', 'Rw'])
    g.put(8, 6, 'w'); g.put(8, 7, 'W')
    # ікла
    g.put(14, 12, 'w'); g.put(14, 11, 'w'); g.put(17, 12, 'w')
    # рука і тесак
    if swing:
        g.line(13, 15, 17, 9, 'S', 2)
        blade = [(16.5, 9.5), (19.5, 1.0), (21.6, 1.6), (19.8, 10.0)]
        g.poly(blade, 'm', shade=lambda x, y: 'M' if x >= 20 else ('x' if (x + y) % 5 == 0 else 'm'))
        g.line(16, 9, 18, 11, 'h', 2)
    else:
        g.line(13, 15, 16, 19, 'S', 2)
        blade = [(16.0, 18.5), (21.6, 19.0), (21.6, 23.0), (16.4, 22.0)]
        g.poly(blade, 'm', shade=lambda x, y: 'M' if y <= 19 else ('x' if (x + 2 * y) % 5 == 0 else 'm'))
        g.line(14, 19, 16, 20, 'h', 2)
    return g.outline('k').rows()


def pig():
    frames = {'walk1': pig_frame(0, False), 'walk2': pig_frame(1, False), 'swing': pig_frame(0, True)}
    pal = {'k': OUT, 's': 0x6e4a52, 'S': 0x9a6e72, 'P': 0xc0908e, 'Q': 0xe0b8b0, 'b': 0xd8d0bc, 'B': 0x8a826e,
           'R': 0xff3a2a, 'w': 0xf4efe0, 'W': 0x9aa0a0, 'n': 0x4a3a3e, 'h': 0x3a2418, 'c': 0x3a2e2a, 'C': 0x5e4a3a, 'D': 0x7a6448,
           'm': 0x8a5a3a, 'M': 0xc89a6a, 'x': 0x5a3020}
    emit('pigZombie', 44, 56, pal, frames,
         "// Свинорил-мрець (біом 6): дивиться праворуч (у прохід), на правій стіні віддзеркалюється. Іржавий тесак;\n"
         "// кадр swing — замах. Свій вигляд, не персонаж Minecraft.",
         {'walk': (['walk1', 'walk2'], 4)})


# ---------------- вогняний дух: жаровня-голова з вугільним обличчям, довкола 3 стрижні, дим знизу ----------------
def spirit_frame(phase, flare):
    W, H = 24, 28
    g = Grid(W, H)
    # дим-хвіст
    for i, (x, y, r) in enumerate(((12, 24.5, 2.6), (11 + phase, 21.5, 3.2), (13 - phase, 18.5, 3.6))):
        g.ellipse(x, y, r, r * 0.8, ['u', 'U'])
    # полум'я-корона
    ramp = ['O', 'y', 'Y', 'w'] if flare else ['r', 'O', 'y', 'Y']
    g.poly([(5.0, 11.0), (7.0, 2.5 + phase), (9.5, 7.0), (12.0, 0.5), (14.5, 7.0), (17.0, 2.5 - phase + 1), (19.0, 11.0)], 'O')
    g.ellipse(12, 11.5, 7.0, 6.6, ramp, bias=0.1)
    # вугільне обличчя
    g.ellipse(12, 12.8, 4.6, 3.6, ['f', 'F'])
    eye = 'w' if flare else 'Y'
    g.stamp(9, 12, [eye + eye, 'y.'])
    g.stamp(13, 12, [eye + eye, '.y'])
    g.stamp(10, 15, ['yyyy'])
    # стрижні: 3 штуки на колі, phase повертає
    for i in range(3):
        a = phase * 0.5 + i * 2 * math.pi / 3
        x = 12 + math.cos(a) * 10.2
        y = 13 + math.sin(a) * 4.2
        front = math.sin(a) > 0
        c = 'g' if front else 'G'
        g.line(x, y - 3, x, y + 3, c, 2)
        g.put(x, y - 3.5, 'Y' if flare else 'O')
    return g.outline('k').rows()


def spirit():
    frames = {'f1': spirit_frame(0, False), 'f2': spirit_frame(1, False), 'flare': spirit_frame(0, True)}
    pal = {'k': 0x2a0804, 'r': 0xa8280e, 'O': 0xe8601a, 'y': 0xffa82e, 'Y': 0xffe07a, 'w': 0xfffbe8,
           'f': 0x1e0e0a, 'F': 0x3a1c12, 'g': 0x5a4a44, 'G': 0x32282a, 'u': 0x2e2628, 'U': 0x4a3e3e}
    emit('fireSpirit', 48, 56, pal, frames,
         "// Вогняний дух (біом 6): жаровня-голова з вугільним обличчям, 3 стрижні по колу, дим знизу.\n"
         "// Кадр flare — спалах перед залпом. Свій вигляд, не персонаж Minecraft.",
         {'idle': (['f1', 'f2'], 6)})


# ---------------- вогняна куля духа ----------------
def hell_ball():
    frames = {}
    for name, t in (('a', 0), ('b', 1)):
        g = Grid(10, 10)
        g.ellipse(5, 5, 4.6, 4.6, ['r', 'O', 'y', 'Y'])
        g.ellipse(4.4 + t * 0.4, 4.4, 2.0, 2.0, ['Y', 'w'])
        if t:
            g.put(8, 2, 'O')
        else:
            g.put(1, 8, 'O')
        frames[name] = g.rows()
    pal = {'r': 0xa8280e, 'O': 0xe8601a, 'y': 0xffa82e, 'Y': 0xffe07a, 'w': 0xfffbe8}
    emit('hellBall', 20, 20, pal, frames, "// Вогняна куля вогняного духа (біом 6): підпалює (лише вигляд) і знімає 1 життя.",
         {'spin': (['a', 'b'], 10)})


# ---------------- полум'я на слизаку (підпал) ----------------
def player_flame():
    frames = {}
    for name, ph in (('a', 0), ('b', 1)):
        g = Grid(16, 16)
        g.poly([(2, 15), (3, 7 + ph), (5, 10), (6, 3 - ph), (8, 8), (10, 1 + ph), (11, 8), (13, 5 - ph), (14, 15)], 'O')
        g.poly([(4, 15), (5, 10), (7, 12), (8, 6 + ph), (10, 11), (12, 9), (12, 15)], 'y')
        g.poly([(6, 15), (7, 12), (8, 13), (9, 10), (10, 15)], 'Y')
        frames[name] = g.rows()
    pal = {'O': 0xe8501a, 'y': 0xffa82e, 'Y': 0xfff0a0}
    emit('playerFlame', 32, 32, pal, frames, "// Полум'я поверх слизака, поки він горить (лава й кулі пекла): лише вигляд.",
         {'burn': (['a', 'b'], 10)})


# ---------------- портал: рамка з темного вулканічного каменю, фіолетова мерехтлива завіса ----------------
def portal():
    W, H = 32, 64
    rnd = random.Random(13)
    frames = {}
    # кам'яна рамка нерівними блоками (однакова в усіх кадрах)
    stone = Grid(W, H)
    for y in range(H):
        for x in range(W):
            edge = x < 5 or x >= W - 5 or y < 5 or y >= H - 5
            if edge:
                blk = ((x // 4) + (y // 5) * 3) % 3
                stone.g[y][x] = 'a' if blk == 0 else ('A' if blk == 1 else 'B')
    for _ in range(40):  # світлі грані й тріщини
        x, y = rnd.randrange(W), rnd.randrange(H)
        if stone.g[y][x] != '.':
            stone.g[y][x] = 'c' if rnd.random() < 0.5 else 'l'
    for k in range(3):
        cells = []
        g = Grid(W, H)
        g.g = [r[:] for r in stone.g]
        for y in range(5, H - 5):
            for x in range(5, W - 5):
                cx, cy = (x - W / 2 + 0.5) / 11, (y - H / 2 + 0.5) / 27
                r = math.hypot(cx, cy)
                ang = math.atan2(cy, cx)
                v = math.sin(ang * 3 + r * 9 - k * 2.1) + 0.6 * math.sin(y * 0.55 + k * 2.1)
                g.g[y][x] = 'q' if v < -0.6 else ('v' if v < 0.4 else ('V' if v < 1.1 else 'W'))
        # квадратні іскри, що злітають
        for i in range(5):
            x = 7 + (i * 5 + k * 3) % (W - 14)
            y = H - 8 - ((i * 13 + k * 9) % (H - 16))
            g.stamp(x, y, ['WW', 'WW'])
        # внутрішній бортик рамки темніший
        for y in range(4, H - 4):
            for x in (4, W - 5):
                g.g[y][x] = 'a'
        for x in range(4, W - 4):
            for y in (4, H - 5):
                g.g[y][x] = 'a'
        frames[f'f{k + 1}'] = g.outline('k').rows()
    pal = {'k': 0x080410, 'a': 0x1a1424, 'A': 0x2a2236, 'B': 0x352c44, 'c': 0x0e0a16, 'l': 0x524668,
           'q': 0x3a1068, 'v': 0x6a22b0, 'V': 0x9a4ae0, 'W': 0xd6a8ff}
    emit('portal', 64, 128, pal, frames, "// Портал у пекло (біом 6): рамка з темного вулканічного каменю, фіолетова завіса мерехтить (3 кадри).\n"
         "// Свій вигляд: нерівні блоки й вихор, не обсидіанова рамка Minecraft.", {'shimmer': (['f1', 'f2', 'f3'], 6)})


wall_hell(); lava_pulse(); pig(); spirit(); hell_ball(); player_flame(); portal()
print('ok')
