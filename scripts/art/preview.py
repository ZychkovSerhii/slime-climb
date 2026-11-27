# Прев'ю «старе vs HD» з JSON від dump.mjs: node scripts/art/dump.mjs slime | python3 scripts/art/preview.py out.png [масштаб]
import json, sys, glob
from PIL import Image, ImageDraw, ImageFont
data = json.load(sys.stdin); out = sys.argv[1]; S = int(sys.argv[2]) if len(sys.argv) > 2 else 4
def rgba(v): return ((v >> 16) & 255, (v >> 8) & 255, v & 255, 255)
def render(s, name):
    rows = s['frames'][name]; c = s['cell']; im = Image.new('RGBA', (s['w'], s['h']))
    ox = (s['w'] - len(rows[0]) * c) // 2; oy = (s['h'] - len(rows) * c) // 2
    for y, r in enumerate(rows):
        for x, ch in enumerate(r):
            if ch != '.': im.paste(rgba(s['palette'][ch]), (ox + x * c, oy + y * c, ox + x * c + c, oy + y * c + c))
    return im
fp = (glob.glob('/usr/share/fonts/**/DejaVuSans.ttf', recursive=True) + [None])[0]; font = ImageFont.truetype(fp, 14)
blocks = []
for key, hd in data['hd'].items():
    old = data['old'][key]
    for label, s in (('стара', old), ('HD', hd)):
        blocks.append((f'{key} {label}', [render(s, n) for n in s['frames']], list(s['frames'])))
W = max(10 + len(fr) * (fr[0].width * S + 10) for _, fr, _ in blocks) + 200
H = sum(fr[0].height * S + 30 for _, fr, _ in blocks) + 10
pv = Image.new('RGBA', (W, H), (20, 28, 24, 255)); d = ImageDraw.Draw(pv); y = 6
for label, frs, names in blocks:
    x = 10
    for im, n in zip(frs, names):
        d.text((x, y), f'{label} — {n}', fill='white', font=font)
        pv.alpha_composite(im.resize((im.width * S, im.height * S), Image.NEAREST), (x, y + 20)); x += im.width * S + 10
    # 1:1 і ×1.5 (приблизно як на телефоні) поруч
    pv.alpha_composite(frs[0], (x + 10, y + 20)); big = frs[0].resize((int(frs[0].width * 1.5),) * 1 + (int(frs[0].height * 1.5),), Image.NEAREST)
    pv.alpha_composite(big, (x + 20 + frs[0].width, y + 20)); d.text((x + 10, y), '1:1   ×1,5', fill=(180, 180, 180), font=font)
    y += frs[0].height * S + 30
pv.save(out)
