"""Fabrique les icônes (Android et PWA) : l'horloge et les deux « C » du logo.
  npm run icons      (il faut uv)
"""
import os
import sys
import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter
from scipy import ndimage as nd

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = f"{HERE}/../.."
N = 1296  # l'icône adaptative : 108 dp, dont seuls les 66 du milieu sont toujours visibles
C = N / 2
CYAN, WHITE, INK = (53, 224, 255), (225, 250, 255), (4, 16, 28)


def letter(rgb, mask, seed):
    """Une lettre du logo, détourée, avec ses propres couleurs jusqu'au bord"""
    parts, _ = nd.label(nd.binary_erosion(mask))
    one = nd.binary_fill_holes(nd.binary_closing(nd.binary_dilation(parts == parts[seed[1], seed[0]]), iterations=3))
    inner = nd.binary_erosion(one, iterations=2)
    near = nd.distance_transform_edt(~inner, return_distances=False, return_indices=True)
    alpha = np.clip((nd.gaussian_filter(one.astype(float), 1.1) - 0.3) / 0.4, 0, 1)
    return Image.fromarray((np.dstack([rgb[tuple(near)], alpha]) * 255).round().astype("uint8"), "RGBA")


def letters():
    rgb = np.asarray(Image.open(f"{HERE}/logo-source.png").convert("RGB")).astype(float) / 255
    high, low = rgb.max(2), rgb.min(2)
    silver = (high > 0.42) & (high - low < 0.2)
    fire = (rgb[..., 0] > 0.55) & (rgb[..., 2] < 0.45) & (rgb[..., 0] - rgb[..., 2] > 0.35)
    both = letter(rgb, silver, (300, 380))
    both.alpha_composite(letter(rgb, fire, (320, 680)))
    return both.crop(both.getchannel("A").point(lambda a: 255 * (a > 20)).getbbox())


def glow(layer, size, times=1):
    soft = layer.filter(ImageFilter.GaussianBlur(size))
    for _ in range(times):
        layer = Image.alpha_composite(soft, layer)
    return layer


def back():
    """Le fond : la nuit bleue des menus"""
    y, x = np.mgrid[0:N, 0:N] / N - 0.5
    r = np.clip(np.hypot(x, y) / 0.62, 0, 1)[..., None]
    a, b = np.array([12, 70, 104.0]), np.array([3, 10, 22.0])
    return Image.fromarray((a * (1 - r) + b * r).round().astype("uint8"), "RGB").convert("RGBA")


def clock(radius):
    layer = Image.new("RGBA", (N, N))
    draw = ImageDraw.Draw(layer)
    ring = lambda r, w, color, a=0, b=360: draw.arc((C - r, C - r, C + r, C + r), a, b, color, round(w))
    # le tourbillon bleu et violet du portail
    y, x = np.mgrid[0:N, 0:N] - C
    r, turn = np.hypot(x, y) / radius, np.arctan2(y, x)
    swirl = 0.5 + 0.5 * np.sin(turn * 2 + r * 7)
    color = np.array([20, 120, 235.0]) * swirl[..., None] + np.array([120, 50, 240.0]) * (1 - swirl[..., None])
    light = np.clip(1.15 - r, 0, 1) ** 0.7 * (r < 1) * 235
    layer.paste(Image.fromarray(np.dstack([color, light]).astype("uint8"), "RGBA"))
    for i in range(12):
        s, c = np.sin(i * np.pi / 6), -np.cos(i * np.pi / 6)
        long = 0.76 if i % 3 == 0 else 0.83
        draw.line([(C + s * radius * k, C + c * radius * k) for k in (long, 0.92)], WHITE, round(radius * (0.05 if i % 3 == 0 else 0.03)))
    ring(radius, radius * 0.055, CYAN)
    ring(radius * 0.985, radius * 0.02, WHITE)
    return glow(layer, radius * 0.06)


def front():
    layer = clock(N * 0.295)
    art = letters()
    high = N * 0.47
    art = art.resize((round(art.width * high / art.height), round(high)), Image.LANCZOS)
    place = Image.new("RGBA", (N, N))
    place.paste(art, (round(C - art.width / 2), round(C - art.height / 2)))
    # (un contour sombre, comme dans le logo : les lettres restent nettes en petit)
    edge = place.getchannel("A")
    for _ in range(4):
        edge = edge.filter(ImageFilter.MaxFilter(9))
    edge = edge.filter(ImageFilter.GaussianBlur(1.5))
    dark = Image.new("RGBA", (N, N), INK)
    dark.putalpha(edge)
    layer.alpha_composite(dark)
    layer.alpha_composite(place)
    return layer


def shaped(image, size, visible, shape=None):
    """Le milieu de l'icône (`visible` : part gardée), en carré arrondi ou en rond"""
    cut = N * (1 - visible) / 2
    out = image.resize((size, size), Image.LANCZOS, (cut, cut, N - cut, N - cut))
    if shape is None:
        return out.convert("RGB")
    mask = Image.new("L", (size * 4, size * 4))
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, size * 4 - 1, size * 4 - 1), size * 4 * shape, 255)
    out.putalpha(ImageChops.multiply(out.getchannel("A"), mask.resize((size, size), Image.LANCZOS)))
    return out


ground, art = back(), front()
full = Image.alpha_composite(ground, art)
if len(sys.argv) > 1:
    # (un essai : rien n'est remplacé)
    sheet = Image.new("RGB", (1000, 420), "#8b9aa5")
    for x, size, shape in ((20, 380, 0.5), (420, 192, 0.24), (420, 96, 0.5), (640, 96, 0.24), (640, 48, 0.5)):
        icon = shaped(full, size, 2 / 3, shape)
        sheet.paste(icon, (x, 20 if size != 96 or x > 420 else 240) if size > 48 else (x, 140), icon)
    sheet.paste(shaped(full, 220, 1), (760, 20))
    sheet.save(sys.argv[1])
    sys.exit()

pwa = f"{ROOT}/src/assets/icons"
for size in (192, 512):
    shaped(full, size, 0.68).save(f"{pwa}/icon-{size}.png", optimize=True)
    # (masquable : tout le dessin dans le cercle sûr, 80 % de l'image)
    shaped(full, size, 0.8).save(f"{pwa}/maskable-{size}.png", optimize=True)
shaped(full, 180, 0.7).save(f"{pwa}/apple-touch-icon.png", optimize=True)
for name, k in {"mdpi": 1, "hdpi": 1.5, "xhdpi": 2, "xxhdpi": 3, "xxxhdpi": 4}.items():
    folder = f"{ROOT}/android/app/src/main/res/mipmap-{name}"
    shaped(full, round(48 * k), 2 / 3, 0.2).save(f"{folder}/ic_launcher.png", optimize=True)
    shaped(full, round(48 * k), 2 / 3, 0.5).save(f"{folder}/ic_launcher_round.png", optimize=True)
    shaped(ground, round(108 * k), 1).save(f"{folder}/ic_launcher_background.png", optimize=True)
    art.resize((round(108 * k),) * 2, Image.LANCZOS).save(f"{folder}/ic_launcher_foreground.png", optimize=True)
