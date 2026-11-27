# HD-кажан 20×14 клітинок (полотно 40×28): анфас, великі червоні очі з бліком, ікла, перетинки з кістками.
import sys; sys.path.insert(0, 'docs/art-upscale')
from draw import Grid, emit

FUR = ['o', 'p', 'q', 'Q']


def wing(g, pts, bones, shoulder):
    top = min(p[1] for p in pts)
    g.poly(pts, 'P', shade=lambda x, y: 'W' if y < top + 1.6 else 'P')
    for bx, by in bones:
        g.line(shoulder[0], shoulder[1], bx, by, 'b')


def frame(up):
    g = Grid(20, 14)
    if up:  # крило вгору: кінчик у верхньому куті, низ фестонами
        L = [(9.0, 6.0), (5.0, 3.0), (1.2, 1.2), (1.0, 7.6), (2.6, 6.6), (3.8, 8.2), (5.2, 7.2), (9.0, 10.6)]
        bones = [(1.6, 1.8), (3.6, 7.6)]
    else:   # крило вниз
        L = [(9.0, 6.0), (5.0, 5.4), (2.6, 5.8), (1.0, 7.6), (1.4, 12.6), (2.8, 11.0), (4.0, 12.2), (5.2, 10.4), (9.0, 11.4)]
        bones = [(1.6, 12.0), (4.0, 11.6)]
    sh = (7.2, 7.4)
    wing(g, L, bones, sh)
    wing(g, [(20 - x, y) for x, y in L], [(20 - x, y) for x, y in bones], (20 - sh[0], sh[1]))
    # контур тіла поверх крил (інакше голова зливається з перетинками)
    for e in ((10, 9.8, 3.5, 3.4), (10, 6.0, 4.0, 3.7)):
        g.ellipse(*e, ['k'])
    g.poly([(6.2, 5.6), (6.5, 0.3), (10.0, 3.8)], 'k')
    g.poly([(13.8, 5.6), (13.5, 0.3), (10.0, 3.8)], 'k')
    # тулуб нижче голови — темніший
    g.ellipse(10, 9.8, 2.9, 2.8, FUR, bias=-0.15)
    # вуха (до голови: голова їх перекриває знизу)
    g.poly([(6.8, 5.4), (7.0, 1.0), (9.4, 3.8)], 'p')
    g.poly([(13.2, 5.4), (13.0, 1.0), (10.6, 3.8)], 'p')
    g.put(7, 3, 'e'); g.put(12, 3, 'e')
    g.ellipse(10, 6.0, 3.4, 3.1, FUR)
    g.stamp(7, 5, ['wr', 'rR'])      # очі 2×2 з бліком
    g.stamp(11, 5, ['wr', 'rR'])
    g.stamp(9, 7, ['kk', 'ww'])      # рот і ікла
    return g.outline().rows()


frames = {'up': frame(True), 'down': frame(False)}
pal = "{ k: C.outline, o: 0x24183a, p: C.batBody, q: 0x5a447d, Q: 0x7d65a8, b: 0x4a3478, P: C.batWing, W: 0x9b80d6, r: C.eyeRed, R: 0x8a1a2a, e: 0x7a3a6e, w: C.white }"
open('src/art/sprites_hd/bat.js', 'w').write(emit('bat', pal, frames, "// HD-кажан (етап 1, перемальований): 20×14 по 2 px. Генератор — docs/art-upscale/mobs/bat.py; правити можна й тут.\n// key, w, h і анімація fly — зі старого файлу."))
