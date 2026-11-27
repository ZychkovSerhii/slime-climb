# HD-скін «Ти став павуком» 24×24: той самий HD-слизак (вужчий), чорний, з червоною «пісочною годинкою»,
# іклами й лапками з боків. Очі — як у HD-слизака (впізнаваність гравця).
import sys; sys.path.insert(0, 'docs/art-upscale')
from draw import Grid, emit
from gen_slime_hd import frame as slime_frame

REMAP = {'G': 'd', 'M': 'g', 'L': 'l', 'g': 'b', 'd': 'b'}


def frame(kind):
    rows = slime_frame(kind, scale=0.78, mouth=False, outline=False)
    g = Grid(24, 24)
    g.g = [[REMAP.get(c, c) for c in r] for r in rows]
    body = [(x, y) for y in range(24) for x in range(24) if g.get(x, y) != '.']
    top = min(y for _, y in body)
    bot = max(y for _, y in body)
    # лапки: 3 з кожного боку, від краю тіла назовні й донизу; у стрибку — підібрані
    for i, fy in enumerate((0.45, 0.62, 0.78)):
        y = top + (bot - top) * fy
        xs = [x for x, yy in body if yy == round(y)]
        if not xs:
            continue
        for d, x0 in ((-1, min(xs)), (1, max(xs))):
            spread = (2.2 + i * 0.4) if kind != 'jump' else 1.6
            kx, ky = x0 + d * spread, y - 1.6 + (0 if kind != 'idle2' else 0.6)
            g.line(x0, y, kx, ky, 'g')
            g.line(kx, ky, kx + d * 0.6, ky + 2.6, 'g')
    # пісочна годинка на маківці
    cx = 12 if kind != 'jump' else 11
    g.stamp(cx - 1, top + 2, ['rrr', ' r ', 'rrr'])
    # ікла під очима
    eye_rows = [y for y in range(24) if 'w' in ''.join(g.g[y])]
    fy = max(eye_rows) + 2
    g.stamp(cx, fy, ['r r', 'w w'])
    return g.outline().rows()


frames = {k: frame(k) for k in ('idle1', 'idle2', 'jump')}
pal = "{ k: C.outline, b: C.spiderBlack, d: C.spiderDark, g: C.spiderGrey, l: 0x9a9ab4, r: C.spiderMark, w: C.white }"
open('src/art/sprites_hd/slimeSpider.js', 'w').write(emit('slimeSpider', pal, frames, "// HD-скін «Ти став павуком» (етап 1, перемальований): HD-слизак у чорному з лапками. Генератор —\n// docs/art-upscale/mobs/slimeSpider.py (бере форму з gen_slime_hd.py). key, w, h, анімації — зі старого файлу."))
