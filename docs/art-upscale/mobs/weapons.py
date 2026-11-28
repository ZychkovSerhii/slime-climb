# HD-зброя й снаряди (етап 7, перемальовані з нуля): вогняний і блискавичний жезли, вогняна куля,
# хвиля сокири, плювок павучихи. Решта зброї/снарядів уже cell 2 — не чіпали.
#   python3 docs/art-upscale/mobs/weapons.py [ключі...]   (без ключів — усі) → src/art/sprites_hd/<key>.js
# Перегенерація затре ручні правки в .js!
import math, sys
sys.path.insert(0, 'docs/art-upscale')
from draw import Grid, emit


def shaft(g, x0, x1, top, light, mid, dark):
    """Древко 2 клітинки завтовшки: верх світлий, низ темний."""
    for x in range(x0, x1):
        g.put(x, top, light)
        g.put(x, top + 1, mid if x % 5 else dark)
        g.put(x, top + 2, dark)


def staff_fire():
    # дерев'яне древко з обмоткою, залізна «лапа» тримає жарину, над нею язички полум'я
    g = Grid(22, 8)
    shaft(g, 1, 15, 4, 'V', 'W', 'D')
    g.put(0, 4, 'm'); g.put(0, 5, 'M'); g.put(0, 6, 'm')  # оковка на кінці
    for x in (8, 10):  # шкіряна обмотка
        for y in (4, 5, 6):
            g.put(x, y, 'D')
    g.put(9, 4, 'L'); g.put(9, 5, 'D'); g.put(9, 6, 'D')
    for y in range(2, 8):  # лапа-тримач
        g.put(14, y, 'M' if y < 5 else 'm')
    g.put(15, 7, 'm'); g.put(16, 7, 'm'); g.put(20, 7, 'm'); g.put(21, 6, 'm')
    g.ellipse(18.2, 4.3, 3.3, 3.0, ['r', 'o', 'o', 'y', 'y'], bias=0.1)
    g.put(17, 3, 'w'); g.put(17, 4, 'y'); g.put(18, 3, 'y')
    for x, y, c in ((17, 1, 'o'), (17, 0, 'y'), (19, 1, 'y'), (19, 0, 'o'), (20, 1, 'o'), (16, 1, 'r')):
        g.put(x, y, c)
    g.put(14, 1, 'L'); g.put(21, 2, 'M')  # вістря лапи
    return {'hold': g.outline().rows()}


def staff_bolt():
    # сталеве древко з блакитними кільцями, оправа й гранований кристал, навколо — іскорки
    g = Grid(22, 8)
    shaft(g, 1, 15, 4, 'L', 'M', 'm')
    g.put(0, 4, 'i'); g.put(0, 5, 'I'); g.put(0, 6, 'i')  # навершя-ковпачок
    for x in (5, 10):
        g.put(x, 4, 'I'); g.put(x, 5, 'i'); g.put(x, 6, 'b')
    for y in range(3, 8):  # оправа
        g.put(14, y, 'L' if y == 3 else 'M' if y < 6 else 'm')
        g.put(15, y, 'M' if y > 3 else 'L')
    cx, cy = 18.5, 3.6

    def facet(x, y):
        dx, dy = x + 0.5 - cx, y + 0.5 - cy
        if abs(dx) < 0.6 and dy < 0:
            return 'w'
        if dy < 0:
            return 'I' if dx < 0 else 'w' if dx < 1.2 and dy > -1.5 else 'i'
        return 'i' if dx < 0 else 'b'
    g.poly([(cx, 0.0), (cx + 3.3, cy), (cx, 7.8), (cx - 3.3, cy)], 'i', shade=facet)
    g.put(17, 2, 'w')
    for x, y in ((21, 0), (16, 0), (21, 7)):  # іскорки
        g.put(x, y, 'w')
    return {'hold': g.outline().rows()}


def fireball():
    # жарина: темно-червоний низ, жовте серце з білою цяткою, язички вгору (вона ж — вогник над палаючим ворогом)
    g = Grid(8, 8)
    g.ellipse(4.0, 4.8, 3.4, 3.1, ['r', 'o', 'o', 'y'], bias=0.05)
    g.ellipse(3.8, 4.9, 1.7, 1.5, ['y', 'y', 'w'], bias=0.3)
    for x, y, c in ((2, 1, 'o'), (4, 0, 'o'), (4, 1, 'y'), (5, 1, 'o'), (3, 1, 'r'), (6, 2, 'r'), (1, 2, 'r')):
        g.put(x, y, c)
    return {'shot': g.rows()}


def axe_wave():
    # серп-«шеврон»: товстий посередині (5 клітинок), гострі кінці; кромка праворуч біла, далі світло-синя, хвіст синій
    g = Grid(12, 12)
    for y in range(12):
        dy = (y + 0.5 - 6) / 6
        xr = 11.0 - 8.5 * dy * dy          # кромка
        t = 4.4 - 2.8 * dy * dy             # товщина: кінці тонкі
        for x in range(12):
            d = xr - (x + 0.5)
            if 0 <= d <= t:
                g.put(x, y, 'w' if d < 1.6 else 'I' if d < t * 0.7 else 'i' if d < t - 0.6 else 'b')
    return {'wave': g.rows()}


def web_ball():
    # грудка павутини 13×13 (26 px по центру полотна 27): об'ємна біла кулька, радіальні й кругові нитки, контур
    g = Grid(13, 13)
    c = 6.5
    g.ellipse(c, c, 5.6, 5.6, ['w', 'W', 'W', 'W', 'W'], bias=0.1)
    o = c - 0.5  # центр у координатах клітинок
    ang = [math.radians(45 * i) for i in range(8)]
    pts = [(o + math.cos(r) * 3.3, o + math.sin(r) * 3.3) for r in ang]
    for i in range(8):  # кругова нитка-восьмикутник
        g.line(*pts[i], *pts[(i + 1) % 8], 'g')
    for r in ang[1::2]:  # 4 промені: від центру до краю, крізь кільце
        g.line(o + math.cos(r) * 1.4, o + math.sin(r) * 1.4, o + math.cos(r) * 5.2, o + math.sin(r) * 5.2, 'g')
    g.put(o, o, 'g')
    g.put(4, 4, 'W'); g.put(4, 3, 'W'); g.put(3, 4, 'W')  # блік
    return {'ball': g.outline().rows()}


SPRITES = {
    'staffFire': (staff_fire, "{ k: C.outline, V: 0xb87a44, W: C.wood, D: C.woodDark, M: C.metal, m: C.metalDark, L: C.metalLight, r: C.lavaDark, o: C.lava, y: C.lavaHot, w: C.white }"),
    'staffBolt': (staff_bolt, "{ k: C.outline, L: C.metalLight, M: C.metal, m: C.metalDark, i: C.ice, I: C.iceLight, b: 0x3d6a8f, w: C.white }"),
    'fireball': (fireball, "{ r: C.lavaDark, o: C.lava, y: C.lavaHot, w: C.white }"),
    'axeWave': (axe_wave, "{ w: C.white, I: C.iceLight, i: C.ice, b: 0x3d6a8f }"),
    'webBall': (web_ball, "{ k: C.outline, W: C.white, w: 0xe4ebe7, g: 0xa9b4ae }"),
}

if __name__ == '__main__':
    for key in sys.argv[1:] or SPRITES:
        fn, pal = SPRITES[key]
        open(f'src/art/sprites_hd/{key}.js', 'w').write(emit(key, pal, fn(), f"// HD-{key} (етап 7, перемальований з нуля): cell 2, те саме полотно. Генератор — docs/art-upscale/mobs/weapons.py;\n// правити можна й тут (перегенерація затре). key, w, h, анімації — зі старого файлу."))
