# Мінінабір для малювання HD-спрайтів фігурами (етап 1, перемальовані моби).
# Сітка — список списків символів; '.' — прозоро. Об'єм — освітлення зліва-згори (як у слизака й павучихи).
import math

LIGHT = (-0.55, -0.65, 0.52)
_n = math.sqrt(sum(c * c for c in LIGHT))
LIGHT = tuple(c / _n for c in LIGHT)


class Grid:
    def __init__(self, w, h):
        self.w, self.h = w, h
        self.g = [['.'] * w for _ in range(h)]

    def put(self, x, y, c):
        x, y = math.floor(x + 0.5), math.floor(y + 0.5)  # не round: той округлює 0,5 до парного й дірявить пензель
        if 0 <= x < self.w and 0 <= y < self.h:
            self.g[y][x] = c

    def get(self, x, y):
        return self.g[y][x] if 0 <= x < self.w and 0 <= y < self.h else '.'

    def ellipse(self, cx, cy, rx, ry, ramp, bias=0.0, only=None):
        """Еліпс з об'ємом: ramp — тони від темного до світлого; bias зсуває освітленість."""
        for y in range(self.h):
            for x in range(self.w):
                dx = (x + 0.5 - cx) / rx
                dy = (y + 0.5 - cy) / ry
                d = dx * dx + dy * dy
                if d > 1:
                    continue
                if only and self.g[y][x] not in only:
                    continue
                nz = math.sqrt(max(0.0, 1 - d))
                lam = dx * LIGHT[0] + dy * LIGHT[1] + nz * LIGHT[2] + bias
                i = int((lam + 0.15) / 1.15 * len(ramp))
                self.g[y][x] = ramp[max(0, min(len(ramp) - 1, i))]

    def poly(self, pts, c, shade=None):
        """Заливка багатокутника (центри клітинок). shade(x, y) → символ, якщо треба градієнт."""
        n = len(pts)
        for y in range(self.h):
            for x in range(self.w):
                px, py = x + 0.5, y + 0.5
                inside = False
                j = n - 1
                for i in range(n):
                    xi, yi = pts[i]
                    xj, yj = pts[j]
                    if (yi > py) != (yj > py) and px < (xj - xi) * (py - yi) / (yj - yi) + xi:
                        inside = not inside
                    j = i
                if inside:
                    self.g[y][x] = shade(x, y) if shade else c

    def line(self, x0, y0, x1, y1, c, brush=1):
        n = int(math.ceil(max(abs(x1 - x0), abs(y1 - y0)))) or 1
        for i in range(n + 1):
            x = x0 + (x1 - x0) * i / n
            y = y0 + (y1 - y0) * i / n
            for by in range(brush):
                for bx in range(brush):
                    self.put(x + bx - (brush - 1) / 2, y + by - (brush - 1) / 2, c)

    def stamp(self, x0, y0, pic):
        for dy, r in enumerate(pic):
            for dx, c in enumerate(r):
                if c != ' ':
                    self.put(x0 + dx, y0 + dy, c)

    def recolor(self, src, dst, where):
        for y in range(self.h):
            for x in range(self.w):
                if self.g[y][x] == src and where(x, y):
                    self.g[y][x] = dst

    def outline(self, ink='k'):
        o = [r[:] for r in self.g]
        for y in range(self.h):
            for x in range(self.w):
                if self.g[y][x] != '.':
                    continue
                for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    if self.get(x + dx, y + dy) not in '.' + ink:
                        o[y][x] = ink
                        break
        self.g = o
        return self

    def rows(self):
        return [''.join(r) for r in self.g]


def mirror(rows):
    return [r[::-1] for r in rows]


def emit(key, palette_js, frames, comment, extra_import=''):
    body = ''.join(f"    {n}: [\n" + ''.join(f"      '{r}',\n" for r in rows) + "    ],\n" for n, rows in frames.items())
    return (comment + "\nimport { C } from '../palette.js';\n" + f"import base from '../sprites/{key}.js';\n" + extra_import + "\n"
            f"export default {{\n  ...base,\n  cell: 2,\n  palette: {palette_js},\n  frames: {{\n{body}  }},\n}};\n")
