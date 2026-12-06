# The video's photo cut-outs (Why Berkshire Didn't Crash When Warren Buffett Died): a real photo cut from its ground,
# printed as a halftone dot screen, with a white die-cut edge, on a transparent PNG (the reference sheets' cut-outs).
#
#   ~/.local/vtracer/.venv/bin/python scripts/buffett/cutouts.py <mask dir> <out dir>
#
# The masks come from macOS Vision (tools/motion/subject_mask.swift <photo> <mask-<id>.png>). The mill's is tightened
# by the sky (everything blue above the roofline goes, the power lines across it too), cut off above the parked cars
# and inside the trees and the pole at the sides.
#   cut-mill        the mill in its own brick colour under the dots
#   cut-mill-grey   the same mill in grey dots (dead: the only meaning of grey in this video)
#   cut-buffett     Buffett, 2015, black dots on paper
#   cut-graham      Benjamin Graham, 1950, black dots on paper
import sys
import numpy as np
from PIL import Image, ImageFilter

ROOT = '/Users/osalivonenko/Desktop/ai-motion-studio/scenes/assets/why-berkshire-didnt-crash/'
masks, out = sys.argv[1], sys.argv[2]
PAPER, INK = np.array([244, 241, 234], float), np.array([28, 28, 30], float)


def load(name):
    return np.asarray(Image.open(ROOT + name).convert('RGB'), float)


def mask(name, shape):
    m = Image.open(f'{masks}/mask-{name}.png').convert('L').resize((shape[1], shape[0]), Image.BILINEAR)
    return np.asarray(m, float) / 255


def screen(h, w, cell, ang=np.pi / 4):
    """For each pixel: its distance from the middle of its cell of a dot screen at angle ang, as a share of the cell."""
    y, x = np.mgrid[0:h, 0:w].astype(float)
    u, v = (x * np.cos(ang) + y * np.sin(ang)) / cell, (-x * np.sin(ang) + y * np.cos(ang)) / cell
    return np.hypot(u - np.floor(u) - .5, v - np.floor(v) - .5)


def dots(dark, cell):
    """Coverage 0…1 of a dot screen whose dots grow with darkness (a dot of area `dark`), softened by a pixel."""
    d = screen(*dark.shape, cell)
    r = np.sqrt(np.clip(dark, 0, 1) / np.pi)          # a round dot of that area in a unit cell (they touch at 0.785)
    return np.clip((r - d) * cell + .5, 0, 1)


def edge(alpha, px):
    """The die-cut: the subject's outline grown by px, a little uneven, as a white border."""
    a = Image.fromarray((alpha * 255).astype(np.uint8))
    g = a.filter(ImageFilter.MaxFilter(2 * (px // 2) + 1)).filter(ImageFilter.GaussianBlur(px * .25))
    return np.clip((np.asarray(g, float) / 255 - .5) * 6 + .5, 0, 1)


def save(rgb, alpha, name, edge_px):
    e = edge(alpha, edge_px)
    a = np.clip((alpha - .5) * 8 + .5, 0, 1)[..., None]
    col = rgb * a + np.array([252, 251, 248], float) * (1 - a)
    img = np.dstack([col, e * 255]).clip(0, 255).astype(np.uint8)
    ys, xs = np.nonzero(e > .02)
    img = img[max(0, ys.min() - 4):ys.max() + 5, max(0, xs.min() - 4):xs.max() + 5]
    Image.fromarray(img, 'RGBA').save(f'{out}/{name}.png', optimize=True)
    print(name, img.shape[1], 'x', img.shape[0])


def person(src, mname, name, width, cell):
    p = load(src); m = mask(mname, p.shape)
    k = width / p.shape[1]
    P = np.asarray(Image.fromarray(p.astype(np.uint8)).resize((width, round(p.shape[0] * k)), Image.LANCZOS), float)
    M = np.asarray(Image.fromarray((m * 255).astype(np.uint8)).resize((width, round(p.shape[0] * k)), Image.LANCZOS), float) / 255
    lum = (P @ [.299, .587, .114]) / 255
    lum = np.clip((lum - .08) / .84, 0, 1) ** 1.1                   # a little contrast: the face reads at small sizes
    cov = dots(1 - lum, cell)
    rgb = PAPER * (1 - cov[..., None]) + INK * cov[..., None]
    pad = 40
    rgb = np.pad(rgb, ((pad, pad), (pad, pad), (0, 0)), constant_values=250); M = np.pad(M, pad)
    M[-pad - 1:, :] = M[-pad - 2, :]                                # the photo's foot is cut straight, not rounded
    M[-pad:, :] = 0
    save(rgb, M, name, 22)


def mill():
    p = load('berkshire-hathaway-mill-mx7nryhe.jpg'); m = mask('berkshire-hathaway-mill', p.shape)
    r, g, b = p[..., 0], p[..., 1], p[..., 2]
    sky = (b > r + 35) & (b > g + 10)
    keep = Image.fromarray(((~sky) * 255).astype(np.uint8)).filter(ImageFilter.MinFilter(9)).filter(ImageFilter.MaxFilter(9))   # (the power lines over the sky go)
    keep = np.asarray(keep, float) / 255
    grown = np.asarray(Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(31)), float) / 255
    a = keep * grown
    a[:150, :] = 0; a[1032:, :] = 0; a[:, :205] = 0; a[:, 1323:] = 0   # (the mast; the cars; the tree; the pole and the next building)
    box = (150, 1040, 195, 1333)
    p, a = p[box[0]:box[1], box[2]:box[3]], a[box[0]:box[1], box[2]:box[3]]
    W = 1400; k = W / p.shape[1]; H = round(p.shape[0] * k)
    P = np.asarray(Image.fromarray(p.astype(np.uint8)).resize((W, H), Image.LANCZOS), float)
    A = np.asarray(Image.fromarray((a * 255).astype(np.uint8)).resize((W, H), Image.LANCZOS), float) / 255
    lum = (P @ [.299, .587, .114]) / 255
    cov = dots(np.clip((1 - lum - .12) * 1.25, 0, 1), 9)
    # in colour: the brick's own colour, light between the dots and deep in them (sheet 2)
    light = P * .7 + 255 * .3; deep = P * .56
    rgb = light * (1 - cov[..., None]) + deep * cov[..., None]
    pad = 40
    def padded(x): return np.pad(x, ((pad, pad), (pad, pad), (0, 0)), constant_values=250)
    A = np.pad(A, pad)
    save(padded(rgb), A, 'cut-mill', 26)
    grey = lum[..., None] * np.array([1, 1, 1.03]) * 255
    lightg, deepg = grey * .5 + 255 * .5, grey * .55 + np.array([20, 20, 24])
    save(padded(lightg * (1 - cov[..., None]) + deepg * cov[..., None]), A, 'cut-mill-grey', 26)


mill()
person('warren-buffett-2010s-mx7np6pw.jpg', 'warren-buffett-2010s', 'cut-buffett', 760, 8.5)
person('benjamin-graham-mx7na5rc.jpg', 'benjamin-graham', 'cut-graham', 700, 8.5)
