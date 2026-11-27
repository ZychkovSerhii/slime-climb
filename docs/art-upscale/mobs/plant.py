# HD-рослина 22×22 клітинок (полотно 44×44): бутон на стеблі від лівої стіни, паща праворуч, око, зуби.
import sys; sys.path.insert(0, 'docs/art-upscale')
from draw import Grid, emit

PETAL = ['e', 'f', 'F', 'F', 'H']
LEAF = ['v', 'V', 'V', 'M']


def frame(open_):
    g = Grid(22, 22)
    # стебло: від стіни знизу вгору дугою до бутона
    pts = [(0.8, 20.6), (2.2, 18.4), (3.0, 16.0), (4.0, 13.6), (5.6, 12.0)]
    for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
        g.line(x0, y0, x1, y1, 'v', brush=2)
        g.line(x0 + 0.6, y0 - 0.4, x1 + 0.6, y1 - 0.4, 'V')
    # листя
    g.ellipse(4.6, 18.4, 2.6, 1.3, LEAF)
    g.ellipse(1.8, 14.2, 1.4, 2.2, LEAF)
    g.line(3.0, 18.6, 6.0, 18.2, 'v')
    # бутон
    sq = 0.9 if open_ else 1.0
    g.ellipse(11.6, 10.4, 7.0 * sq, 6.6 / sq, PETAL)
    # плямки
    for x, y in ((8, 7), (10, 14), (13, 5), (7, 11)):
        if g.get(x, y) in 'fF':
            g.put(x, y, 'H' if g.get(x, y) == 'F' else 'F')
    # паща: клин праворуч
    a = 7.0 if open_ else 2.8
    jaw = [(21.5, 10.4 - a), (10.0, 10.4), (21.5, 10.4 + a)]
    bulb = {(x, y) for y in range(22) for x in range(22) if g.get(x, y) in PETAL}
    g.poly(jaw, 'R', shade=lambda x, y: ('D' if x < 15 else 'R') if (x, y) in bulb else '.')
    # зуби зигзагом: верхня й нижня клітинка пащі в кожному другому стовпчику
    for x in range(12, 21):
        col = [y for y in range(22) if g.get(x, y) in 'RD']
        if len(col) >= 2 and x % 2 == 0:
            g.put(x, col[0], 't')
            g.put(x + 1 if g.get(x + 1, col[-1]) in 'RD' else x, col[-1], 't')
    if open_:
        g.ellipse(14.4, 10.6, 1.5, 1.5, ['y', 'Y'])  # насінина в пащі
    # око: велике, зіниця дивиться в бік пащі
    g.stamp(8, 5, [' ww ', 'wwkk', 'wwkk', ' ww '] if not open_ else [' ww ', 'wwwk', 'wwkk', ' ww '])
    g.put(10, 6, 'w')
    return g.outline().rows()


frames = {'idle': frame(False), 'shoot': frame(True)}
pal = ("{ k: C.outline, v: C.leafDark, V: C.leaf, M: C.mossLight, e: 0x5e1c3c, f: C.petalDark, F: C.petal, H: 0xf28fb0, "
       "t: C.tooth, R: C.mouth, D: 0x2a0610, y: 0xc99a20, Y: C.seed, w: C.white }")
open('src/art/sprites_hd/plant.js', 'w').write(emit('plant', pal, frames, "// HD-рослина (етап 1, перемальована): 22×22 по 2 px. Генератор — docs/art-upscale/mobs/plant.py; правити можна й тут.\n// Паща праворуч (на правій стіні віддзеркалюється кодом). key, w, h, анімації — зі старого файлу."))
