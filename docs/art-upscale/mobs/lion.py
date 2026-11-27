# HD-левиця 28×28 клітинок (полотно 56×56), мордою праворуч: тулуб з об'ємом, голова, хвіст з китицею.
import sys; sys.path.insert(0, 'docs/art-upscale')
from draw import Grid, emit

FUR = ['D', 'd', 'b', 'b', 'B']


def leg(g, x0, y0, x1, y1, front):
    g.line(x0, y0, x1, y1, 'd' if not front else 'b', brush=2)
    g.line(x1, y1 + 0.6, x1 + 1, y1 + 0.6, 'D')  # лапа


def frame(kind):
    g = Grid(28, 28)
    bite = kind == 'bite'
    lift = -1 if bite else 0
    hx, hy = (21.6, 8.4) if bite else (22.0, 6.6)
    # дальні лапи (темніші) — до тулуба
    if kind == 'run1':
        legs_far = [((9, 15), (6, 21)), ((18, 15), (20, 21))]
        legs_near = [((7, 15), (9, 21)), ((16, 15), (14, 21))]
    elif kind == 'run2':
        legs_far = [((9, 15), (10, 21)), ((18, 15), (17, 21))]
        legs_near = [((7, 15), (6, 21)), ((16, 15), (19, 21))]
    else:  # укус: ривок, задні відштовхуються, передні вперед
        legs_far = [((8, 15), (3, 19)), ((19, 15), (24, 18))]
        legs_near = [((6, 15), (2, 18)), ((17, 15), (22, 19))]
    for a, b in legs_far:
        leg(g, *a, *b, False)
    # хвіст
    tail = [(5, 12), (3, 10), (2, 7), (2.6, 5)] if not bite else [(5, 12), (2.5, 11), (1, 9)]
    for (x0, y0), (x1, y1) in zip(tail, tail[1:]):
        g.line(x0, y0, x1, y1, 'd')
    tx, ty = tail[-1]
    g.ellipse(tx, ty - 0.2, 1.3, 1.3, ['n', 'n', 'D'])
    # тулуб
    g.ellipse(12.5, 12.6 + lift, 8.6 if not bite else 9.6, 4.2, FUR, bias=0.1)
    for a, b in legs_near:
        leg(g, *a, *b, True)
    # шия й голова
    g.ellipse(19.0, 9.6 + lift, 3.4, 3.8, FUR, bias=0.1)
    g.ellipse(hx, hy, 4.0, 3.6, FUR, bias=0.15)
    g.poly([(hx - 2.8, hy - 2.2), (hx - 2.2, hy - 6.0), (hx + 0.2, hy - 2.8)], 'd')  # вухо
    g.put(hx - 1.9, hy - 3.6, 'n')
    g.ellipse(hx + 3.0, hy + 1.4, 2.2, 1.7, ['b', 'B', 'B'])  # морда
    g.put(hx + 4.6, hy + 0.4, 'n'); g.put(hx + 4.0, hy + 0.4, 'n')  # ніс
    g.stamp(int(hx), int(hy - 1.5), ['we', 'ee'])  # око з бліком
    if bite:
        g.poly([(hx + 5.4, hy + 1.6), (hx + 1.6, hy + 2.2), (hx + 5.4, hy + 5.0)], 'q')
        g.put(hx + 4.6, hy + 2.0, 'w'); g.put(hx + 3.4, hy + 2.4, 'w')
        g.put(hx + 4.4, hy + 4.2, 'w')
    else:
        g.line(hx + 2.4, hy + 2.6, hx + 4.4, hy + 2.6, 'D')
    return g.outline().rows()


frames = {k: frame(k) for k in ('run1', 'run2', 'bite')}
pal = "{ k: C.outline, D: 0x7a5226, d: C.lionShade, b: C.lionFur, B: C.lionLight, e: C.outline, n: C.lionNose, w: C.white, q: C.lionMouth }"
open('src/art/sprites_hd/lion.js', 'w').write(emit('lion', pal, frames, "// HD-левиця (етап 1, перемальована): 28×28 по 2 px. Генератор — docs/art-upscale/mobs/lion.py; правити можна й тут.\n// Мордою праворуч (повертає Lion.js). key, w, h, анімації — зі старого файлу."))
