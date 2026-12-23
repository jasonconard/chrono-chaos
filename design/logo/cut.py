"""Détoure le logo (fond noir) : uv run --no-project --with pillow --with scipy python design/logo/cut.py"""
import os
import numpy as np
from PIL import Image
from scipy import ndimage as nd

HERE = os.path.dirname(os.path.abspath(__file__))
rgb = np.asarray(Image.open(f"{HERE}/logo-source.png").convert("RGB")).astype(float) / 255
light = rgb.max(2)
# les lettres, leur contour noir et le cadran restent pleins : on bouche entre les traits vifs
bright = nd.binary_opening(light > 0.45, iterations=2)
solid = nd.binary_fill_holes(nd.binary_closing(np.pad(bright, 60), nd.generate_binary_structure(2, 1), 16)[60:-60, 60:-60])
# (l'intérieur des deux boucles de lumière, lui, est du vide)
void, _ = nd.label(nd.binary_erosion(light < 0.13, iterations=2))
for x, y in ((1450, 180), (1300, 160), (110, 690), (150, 720)):
    if void[y, x]:
        hole = nd.binary_dilation(void == void[y, x], iterations=5)
        print("boucle", x, y, hole.sum())
        solid &= ~hole
soft = nd.gaussian_filter(nd.binary_erosion(solid, iterations=1).astype(float), 1.2)
# ailleurs, la lueur : plus c'est sombre, plus c'est transparent
glow = np.clip((light - 0.02) / 0.98, 0, 1)
alpha = np.maximum(soft, glow)
color = np.clip(rgb / np.maximum(alpha, 1e-3)[..., None], 0, 1)
out = Image.fromarray((np.dstack([color, alpha]) * 255).round().astype("uint8"), "RGBA")
out = out.crop(out.getchannel("A").point(lambda a: 255 * (a > 8)).getbbox())
out = out.resize((1000, round(1000 * out.height / out.width)), Image.LANCZOS)
out.save(f"{HERE}/../../src/assets/menu/logo.webp", quality=86, method=6)
back = Image.new("RGBA", out.size, "#7a4a38"); back.alpha_composite(out); back.convert("RGB").save(os.environ.get("PREVIEW", "/dev/null"), "PNG") if os.environ.get("PREVIEW") else None
print(out.size)
