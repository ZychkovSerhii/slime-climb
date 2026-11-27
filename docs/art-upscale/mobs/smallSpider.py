# HD-павучок 14×11 клітинок (полотно 28×22), вигляд згори: черевце з бліком, голова, 2 червоні очі, 8 лапок.
import sys; sys.path.insert(0, 'docs/art-upscale')
from draw import Grid, emit

RAMP = ['a', 'a', 'A', 'A', 'c']


def frame(kind):
    g = Grid(14, 11)
    s = 1 if kind == 'a' else -1
    ends = [(-1.6, 1.2), (-0.4, 5.0), (0.8, 5.4), (2.2, 4.6)]  # куди дивляться 4 лапки (dy, dx)
    for i, (y, (dy, dx)) in enumerate(zip((4.2, 5.4, 6.6, 7.6), ends)):
        sw = (s if i % 2 else -s) * 0.6
        for d in (-1, 1):
            g.line(7 + d * 1.6, y, 7 + d * (1.6 + dx), y + dy + sw, 'c')
    g.ellipse(7, 6.4, 2.8, 2.4, RAMP)       # черевце
    g.ellipse(7, 3.6, 1.8, 1.5, RAMP)       # голова
    g.put(6, 3, 'r'); g.put(8, 3, 'r')
    g.put(7, 6, 'R'); g.put(7, 7, 'R')        # смужка на черевці
    return g.outline().rows()


frames = {'a': frame('a'), 'b': frame('b')}
pal = "{ k: C.outline, a: C.spiderDark, A: C.spiderGrey, c: C.spiderLight, l: 0xc8c8dc, r: C.eyeRed, R: C.spiderMark }"
open('src/art/sprites_hd/smallSpider.js', 'w').write(emit('smallSpider', pal, frames, "// HD-павучок (етап 1, перемальований): 14×11 по 2 px. Генератор — docs/art-upscale/mobs/smallSpider.py.\n// key, w, h, анімація crawl — зі старого файлу."))
