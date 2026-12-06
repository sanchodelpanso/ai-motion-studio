# The recut's collage stickers (docs/buffett2/plan.md, "The look"): a cut-out (scripts/buffett2/props-gen.mjs, or a real
# photo's cut) printed as a halftone dot screen with a white die-cut edge, on a transparent PNG, like the reference
# sheets (docs/buffett2/refs/style-*.webp): black dots on off-white for things and people, yellow coins with olive dots
# and an ink rim, papers kept in their own colour (no dots, no die-cut).
#
#   ~/.local/vtracer/.venv/bin/python scripts/buffett2/halftone.py <cut.png> <out.png> <style> <width> [flip] [tone=1.8] [cell=6] [edge=10] [keep]
#   keep: no crop, the picture's own canvas padded evenly (pieces drawn together stay aligned: the balance)
#   style: ink | yellow | green | paper | map (a paper ground levelled to mid grey: its folds and fibre, for an overlay)
import sys
import numpy as np
from PIL import Image, ImageFilter

PAPER = np.array([247, 244, 236], float)          # the sticker's white (the die-cut edge and the light between the dots)
INK = np.array([50, 47, 32], float)               # the references' warm olive black (their darks measure #3C3C24)
YELLOW, OLIVE = np.array([242, 239, 25], float), np.array([92, 84, 22], float)
GREEN_L, GREEN_D = np.array([196, 214, 190], float), np.array([40, 92, 62], float)


def screen(h, w, cell, ang=np.pi / 4):
    """Each pixel's distance from the middle of its cell of a dot screen at angle ang, as a share of the cell."""
    y, x = np.mgrid[0:h, 0:w].astype(float)
    u, v = (x * np.cos(ang) + y * np.sin(ang)) / cell, (-x * np.sin(ang) + y * np.cos(ang)) / cell
    return np.hypot(u - np.floor(u) - .5, v - np.floor(v) - .5)


def dots(dark, cell):
    """Coverage 0…1 of a dot screen whose dots grow with darkness, softened by a pixel; past 0.78 the dots merge."""
    d = screen(*dark.shape, cell)
    r = np.sqrt(np.clip(dark, 0, 1) / np.pi)
    cov = np.clip((r - d) * cell + .5, 0, 1)
    return np.maximum(cov, np.clip((dark - .78) / .12, 0, 1))


def grow(alpha, px):
    a = Image.fromarray((alpha * 255).astype(np.uint8))
    g = a.filter(ImageFilter.MaxFilter(2 * (px // 2) + 1)).filter(ImageFilter.GaussianBlur(px * .22))
    return np.clip((np.asarray(g, float) / 255 - .5) * 6 + .5, 0, 1)


def main():
    src, out, style, width = sys.argv[1], sys.argv[2], sys.argv[3], int(sys.argv[4])
    im = Image.open(src).convert('RGBA')
    extra = sys.argv[5:]
    if 'flip' in extra:
        im = im.transpose(Image.FLIP_LEFT_RIGHT)
    tone = next((float(e[5:]) for e in extra if e.startswith('tone=')), 1.0)   # >1 prints a dark thing darker
    k = width / im.width
    im = im.resize((width, round(im.height * k)), Image.LANCZOS)
    a = np.asarray(im, float)
    rgb, al = a[..., :3], a[..., 3] / 255
    lum = ((rgb @ [.299, .587, .114]) / 255) ** tone
    cell = next((float(e[5:]) for e in extra if e.startswith('cell=')), max(4.0, width / 135))
    edge = next((int(e[5:]) for e in extra if e.startswith('edge=')), max(8, round(width * .034)))
    if style == 'map':
        med = np.median(lum)
        v = np.clip(128 + (lum - med) * 255 * 1.6, 0, 255)
        Image.fromarray(v.astype(np.uint8), 'L').convert('RGB').save(out, quality=92)
        print(out, v.shape[1], 'x', v.shape[0]); return
    if style == 'paper':
        # a paper keeps its colour, a little flatter and warmer; its own torn edge, no die-cut
        g = lum[..., None] * 255
        col = rgb * .82 + g * .18
        col = col * np.array([1.0, .985, .955])
        A = np.clip((al - .5) * 6 + .5, 0, 1)
        img = np.dstack([col, A * 255])
    else:
        lo, hi = np.percentile(lum[al > .5], [4, 92]) if (al > .5).any() else (0, 1)
        lo, hi = min(lo, .06), max(hi, .75)          # (a fixed floor and ceiling: a black safe stays dark, a pale face stays light)
        t = np.clip((lum - lo) / max(.05, hi - lo), 0, 1)
        if style == 'ink':
            cov = dots(np.clip((1 - t) ** 1.25, 0, 1), cell)          # (darker than the photo: the references' things read as black)
            col = PAPER * (1 - cov[..., None]) + INK * cov[..., None]
        elif style == 'yellow':
            cov = dots(np.clip((1 - t) * 1.1 - .12, 0, 1), cell)
            col = YELLOW * (1 - cov[..., None]) + OLIVE * cov[..., None]
        elif style == 'green':
            cov = dots(np.clip((1 - t) * 1.05, 0, 1), cell)
            col = GREEN_L * (1 - cov[..., None]) + GREEN_D * cov[..., None]
        else:
            raise SystemExit('style: ink | yellow | green | paper')
        A = np.clip((al - .5) * 8 + .5, 0, 1)
        if style in ('yellow', 'green'):
            # an ink rim just inside the thing's outline (the references' coins are drawn round)
            inner = np.asarray(Image.fromarray((A * 255).astype(np.uint8)).filter(ImageFilter.MinFilter(5)), float) / 255
            rim = np.clip(A - inner, 0, 1)
            col = col * (1 - rim[..., None] * .85) + INK * rim[..., None] * .85
        pad = edge + 6
        col = np.pad(col, ((pad, pad), (pad, pad), (0, 0)), mode='edge')
        A = np.pad(A, pad)
        E = grow(A, edge)
        col = col * A[..., None] + PAPER * (1 - A[..., None])
        img = np.dstack([col, E * 255])
    img = img.clip(0, 255).astype(np.uint8)
    if 'keep' not in extra:
        ys, xs = np.nonzero(img[..., 3] > 4)
        img = img[max(0, ys.min() - 3):ys.max() + 4, max(0, xs.min() - 3):xs.max() + 4]
    Image.fromarray(img, 'RGBA').save(out, optimize=True)
    print(out, img.shape[1], 'x', img.shape[0])


main()
