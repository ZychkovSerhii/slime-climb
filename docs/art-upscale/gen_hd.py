# Генератор HD-сіток для ручних спрайтів (етап 1 апскейлу).
# Кроки: стара сітка (вже з контуром) → Scale2x (згладжені діагоналі; контур лишається 2 клітинки = 4 px,
# урок 2 з PLAN.md) → «фаска»: світліший тон під верхнім контуром, темніший над нижнім (об'єм) → ручні штампи.
# Друкує src/art/sprites_hd/<key>.js. Після генерації сітку можна правити руками прямо в .js.
#   node scripts/art/dump.mjs > /tmp/art.json && python3 docs/art-upscale/gen_hd.py /tmp/art.json spike bat ...
import json, sys

data = json.load(open(sys.argv[1]))
OLD = data['old']
EDGE = set('.k')


def scale2x(rows):
    h, w = len(rows), len(rows[0])
    at = lambda x, y: rows[y][x] if 0 <= x < w and 0 <= y < h else '.'
    out = [[None] * (w * 2) for _ in range(h * 2)]
    for y in range(h):
        for x in range(w):
            P = at(x, y); A = at(x, y - 1); B = at(x + 1, y); C = at(x - 1, y); D = at(x, y + 1)
            e0 = e1 = e2 = e3 = P
            if C == A and C != D and A != B: e0 = A
            if A == B and A != C and B != D: e1 = B
            if D == C and D != B and C != A: e2 = C
            if B == D and B != A and D != C: e3 = D
            out[2 * y][2 * x] = e0; out[2 * y][2 * x + 1] = e1
            out[2 * y + 1][2 * x] = e2; out[2 * y + 1][2 * x + 1] = e3
    return [''.join(r) for r in out]


def bevel(rows, tones, depth=1):
    """tones: {base: (світлий, темний)}; None — не міняти. Світло зверху-зліва, тінь знизу-справа."""
    g = [list(r) for r in rows]
    h, w = len(g), len(g[0])
    at = lambda x, y: rows[y][x] if 0 <= x < w and 0 <= y < h else '.'
    for y in range(h):
        for x in range(w):
            c = rows[y][x]
            if c not in tones:
                continue
            light, dark = tones[c]
            up = any(at(x, y - d) in EDGE for d in range(1, depth + 1)) or at(x - 1, y) in EDGE
            down = any(at(x, y + d) in EDGE for d in range(1, depth + 1)) or at(x + 1, y) in EDGE
            if down and dark:
                g[y][x] = dark
            elif up and light:
                g[y][x] = light
    return [''.join(r) for r in g]


def stamp(rows, x0, y0, pic):
    g = [list(r) for r in rows]
    for dy, r in enumerate(pic):
        for dx, c in enumerate(r):
            if c != ' ':
                g[y0 + dy][x0 + dx] = c
    return [''.join(r) for r in g]


def thin_outline(rows, keep='k'):
    """Контур Scale2x — 2 клітинки; на дрібних спрайтах лишаємо внутрішню, зовнішню прибираємо."""
    g = [list(r) for r in rows]
    h, w = len(g), len(g[0])
    for y in range(h):
        for x in range(w):
            if rows[y][x] != keep:
                continue
            nb = [rows[y + dy][x + dx] if 0 <= x + dx < w and 0 <= y + dy < h else '.' for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))]
            if all(n in '.k' for n in nb):
                g[y][x] = '.'
    return [''.join(r) for r in g]


def frames_of(key):
    return OLD[key]['frames']


def refine(rows, c, pat):
    """Кожен вирівняний блок 2×2 кольору c (стара клітинка) → візерунок pat з 2 рядків: деталь по 2 px."""
    g = [list(r) for r in rows]
    for y in range(0, len(rows) - 1, 2):
        for x in range(0, len(rows[0]) - 1, 2):
            if rows[y][x] == rows[y][x + 1] == rows[y + 1][x] == rows[y + 1][x + 1] == c:
                for dy in range(2):
                    for dx in range(2):
                        if pat[dy][dx] != ' ':
                            g[y + dy][x + dx] = pat[dy][dx]
    return [''.join(r) for r in g]


def sub(rows, old, new):
    return [r.replace(old, new) for r in rows]


# ---------- рецепти ----------
def spike():
    r = scale2x(frames_of('spike')['spike'])
    # метал: блік уздовж верхньої грані, тінь на нижній
    r = bevel(r, {'i': ('I', 'j'), 'j': (None, 'J')})
    return {'spike': r}


def bat():
    out = {}
    for n, rows in frames_of('bat').items():
        r = scale2x(rows)
        r = bevel(r, {'P': ('Q', 'o'), 'p': ('q', 'o')})
        out[n] = r
    for n in out:
        r = refine(out[n], 'r', ['wr', 'rr'])  # блік в очах
        # рот 4×2 → ікла: верхній ряд білий, у нижньому лише краї
        i = max(i for i, row in enumerate(r) if 'wwww' in row)
        r[i] = r[i].replace('wwww', 'wppw')
        out[n] = r
    return out


def plant():
    out = {}
    for n, rows in frames_of('plant').items():
        r = scale2x(rows)
        r = bevel(r, {'F': ('H', 'f'), 'V': ('M', 'v'), 'f': (None, 'e')})
        r = refine(r, 'w', ['ww', 'wk'])  # око з зіницею
        r = refine(r, 't', ['tt', 'tk'])  # гостріші зуби
        out[n] = r
    return out


def lion():
    out = {}
    for n, rows in frames_of('lion').items():
        r = scale2x(rows)
        r = bevel(r, {'b': ('B', 'd'), 'B': (None, 'b')})
        r = refine(r, 'e', ['ew', 'ee'])  # блік в оці
        r = refine(r, 'w', ['ww', 'wk'])  # зуби в укусі — з проміжком
        out[n] = r
    return out


def heart():
    r = scale2x(frames_of('heart')['heart'])
    r = bevel(r, {'X': ('Y', 'x')})
    r = refine(r, 'w', ['wY', 'YX'])  # менший блік
    return {'heart': r}


def projectile():
    r = scale2x(frames_of('projectile')['shot'])
    r = bevel(r, {'G': ('L', 'g'), 'L': (None, 'G')})
    return {'shot': r}


def generic(key, tones=None, refines=()):
    def make():
        out = {}
        for n, rows in frames_of(key).items():
            r = scale2x(rows)
            if tones:
                r = bevel(r, tones)
            for c, pat in refines:
                r = refine(r, c, pat)
            out[n] = r
        return out
    return make


def chakra():
    """Вени поверх слизака: вирізати там, де в HD-слизака очі (вони більші за старі) — у будь-якому кадрі."""
    r = scale2x(frames_of('chakraVeins')['on'])
    hd = data['hd']['slime']['frames']
    g = [list(x) for x in r]
    for rows in hd.values():
        for y, row in enumerate(rows):
            for x, c in enumerate(row):
                if c == 'w':  # біле ока + 1 клітинка навколо (зіниця, контур ока)
                    for dy in (-1, 0, 1):
                        for dx in (-1, 0, 1):
                            if 0 <= y + dy < len(g) and 0 <= x + dx < len(g[0]):
                                g[y + dy][x + dx] = '.'
    return {'on': [''.join(x) for x in g]}


RECIPES = {'spike': spike, 'bat': bat, 'plant': plant, 'lion': lion, 'heart': heart, 'projectile': projectile,
    'smallSpider': generic('smallSpider', {'A': ('c', None)}),
    'webShot': generic('webShot'),
    'slimeSpider': generic('slimeSpider', {'d': ('g', 'b')}),
    'shotgun': generic('shotgun', {'M': ('L', 'm'), 'W': ('V', 'D')}),
    'axe': generic('axe', {'M': ('L', 'm'), 'W': ('V', 'D')}),
    'hat': generic('hat', {'S': ('T', 's'), 'R': (None, 'r')}),
    'frost': generic('frost'),
    'chakraVeins': chakra,
}

PALETTES = {
    'spike': "{ k: C.outline, J: 0x2e3a3f, j: C.metalDark, i: C.metal, I: C.metalLight }",
    'bat': "{ k: C.outline, o: 0x24183a, p: C.batBody, q: 0x5a447d, P: C.batWing, Q: 0x9b80d6, r: C.eyeRed, w: C.white }",
    'plant': "{ k: C.outline, v: C.leafDark, V: C.leaf, M: C.mossLight, e: 0x5e1c3c, f: C.petalDark, F: C.petal, H: 0xf28fb0, t: C.tooth, R: C.mouth, w: C.white }",
    'lion': "{ k: C.outline, b: C.lionFur, d: C.lionShade, B: C.lionLight, e: C.outline, n: C.lionNose, w: C.white, q: C.lionMouth }",
    'heart': "{ k: C.outline, x: C.heartDark, X: C.heart, Y: 0xff8095, w: C.white }",
    'projectile': "{ g: C.slimeDark, G: C.slime, L: C.slimeLight, w: C.white }",
    'shotgun': "{ ...base.palette, m: C.metalDark, V: 0xb87a44 }",
    'axe': "{ ...base.palette, V: 0xb87a44 }",
    'hat': "{ ...base.palette, T: 0xfbe6a0 }",
}


def emit(key, frames, note=''):
    body = ''.join(f"    {n}: [\n" + ''.join(f"      '{r}',\n" for r in rows) + "    ],\n" for n, rows in frames.items())
    return (f"// HD-{key} (апскейл ×2, docs/art-upscale/PLAN.md, етап 1): сітка вдвічі детальніша, cell 2, те саме полотно.\n"
            f"// Стартову сітку дав docs/art-upscale/gen_hd.py (Scale2x + світло/тінь){note}; правити можна прямо тут.\n"
            f"// key, w, h і анімації беруться зі старого файлу — хітбокси й кадри ті самі.\n"
            f"import {{ C }} from '../palette.js';\nimport base from '../sprites/{key}.js';\n\n"
            f"export default {{\n  ...base,\n  cell: 2,\n  palette: {PALETTES.get(key, 'base.palette')},\n  frames: {{\n{body}  }},\n}};\n")


if __name__ == '__main__':
    for key in sys.argv[2:]:
        open(f'src/art/sprites_hd/{key}.js', 'w').write(emit(key, RECIPES[key]()))
        print('wrote', key)
