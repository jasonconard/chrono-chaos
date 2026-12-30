"""Le talisman de papier de Karaoké-chō : python3 ofuda.py -> src/assets/karaoke/ofuda.png (64 x 128)."""
import glob
import random
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

random.seed(7)
W, H = 64, 128
FONT = next(f for f in glob.glob('/System/Library/Fonts/*.ttc') if f.endswith('ProN.ttc') and '明朝' in f)
im = Image.new('RGB', (W, H), '#f1e3bd')
px = im.load()
# le papier : des fibres, et des bords brunis
for y in range(H):
    for x in range(W):
        edge = min(x, y, W - 1 - x, H - 1 - y)
        k = 1 - max(0, 4 - edge) * .07 - random.random() * .05
        px[x, y] = tuple(int(c * k) for c in px[x, y])
d = ImageDraw.Draw(im)
d.fontmode = '1'
INK, RED = '#1a1216', '#b3261e'


def glyph(c, cx, cy, size, col, heavy=0):
    font = ImageFont.truetype(FONT, size, index=2)
    d.text((cx, cy), c, font=font, fill=col, anchor='mm', stroke_width=heavy, stroke_fill=col)


# un liseré, le sceau rond, le grand signe « sceller », puis « arrière, mauvais esprits »
d.rectangle((3, 3, W - 4, H - 4), outline=RED)
d.ellipse((23, 7, 41, 25), fill=RED)
glyph('鎮', 32.5, 16.5, 13, '#f1e3bd')
glyph('封', 32, 47, 42, INK, 1)
for i, c in enumerate('悪霊退散'):
    glyph(c, 32, 76 + i * 12.3, 12, INK)
# deux coups de pinceau qui descendent de part et d'autre
for side in (-1, 1):
    for i in range(46):
        x = 32 + side * (15 + 4 * (i / 46) + (2 if i % 23 > 15 else 0))
        r = 1 if 6 < i < 40 else 0
        d.rectangle((x - r, 73 + i, x + r, 74 + i), fill=RED)
out = Path(__file__).resolve().parents[2] / 'src/assets/karaoke/ofuda.png'
im.quantize(48).save(out, optimize=True)
im.resize((256, 512), 0).save(__import__('sys').argv[1]) if len(__import__('sys').argv) > 1 else None
