# Version 4's pictures made ready for the stage (showcases/english/lesson-plan.md "Version 4"): the picks from
# .scratch/airport-v4/out (gen.sh: Higgsfield Nano Banana) into scenes/assets/check-in-at-the-airport/art/.
# - Backgrounds: drawn twice as large (Lanczos, a light sharpen), JPEG.
# - Sprites: generated on a flat magenta ground, which is keyed out (by how far a pixel's colour is from the ground's,
#   measured on the border), its tint taken off the edges; WebP with alpha.
# - Amy: every state in the same 864 × 1184 frame (so one plane holds them all); a blink is a patch of the eyes alone,
#   taken from the state's eyes-closed picture where it differs from the open one, placed over the open one.
#   ~/.local/vtracer/.venv/bin/python -I showcases/english/v4/prep.py
import json, os, sys
import cv2
import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))
SRC = os.path.join(ROOT, '.scratch', 'airport-v4', 'out')
OUT = os.path.join(ROOT, 'scenes', 'assets', 'check-in-at-the-airport', 'art')
os.makedirs(OUT, exist_ok=True)
meta = {}


def load(name):
    return np.asarray(Image.open(os.path.join(SRC, name + '.png')).convert('RGB'))


def background(name, src):
    im = Image.open(os.path.join(SRC, src + '.png')).convert('RGB')
    big = im.resize((im.width * 2, im.height * 2), Image.LANCZOS)
    a = np.asarray(big).astype(np.float32)
    blur = cv2.GaussianBlur(a, (0, 0), 1.6)
    sharp = np.clip(a + (a - blur) * .55, 0, 255).astype(np.uint8)
    Image.fromarray(sharp).save(os.path.join(OUT, name + '.jpg'), quality=88, optimize=True, progressive=True)
    meta[name] = {'w': big.width, 'h': big.height}


def key(rgb, drop=None):
    """Alpha (0-1) of what is not the magenta ground, and the colour with the ground's tint taken off the edges."""
    h, w = rgb.shape[:2]
    lab = cv2.cvtColor(rgb, cv2.COLOR_RGB2LAB).astype(np.float32)
    lab[..., 0] *= 100 / 255
    lab[..., 1:] -= 128
    r = max(4, round(min(w, h) * .012))
    ring = np.concatenate([lab[:r].reshape(-1, 3), lab[:, :r].reshape(-1, 3), lab[:, -r:].reshape(-1, 3)])
    # the ground: the ring's magenta alone (a thing may reach the border)
    mag = ring[(ring[:, 1] > 35) & (ring[:, 2] < 12)]
    ground = np.median(mag if len(mag) > 50 else ring, axis=0)
    wgt = np.array([.3, 1, 1], np.float32)
    dist = np.sqrt((((lab - ground) * wgt) ** 2).sum(-1))
    alpha = np.clip((dist - 9) / 16, 0, 1)
    if drop is not None:
        alpha = alpha * (1 - drop)
    # specks off the thing: only pieces of some size stay
    n, lab_, stats, _ = cv2.connectedComponentsWithStats((alpha > .5).astype(np.uint8), 8)
    keep = np.zeros(n, bool)
    big = stats[1:, cv2.CC_STAT_AREA].max() if n > 1 else 0
    for i in range(1, n):
        keep[i] = stats[i, cv2.CC_STAT_AREA] >= max(60, big * .004)
    solid = keep[lab_]
    alpha = alpha * cv2.dilate(solid.astype(np.uint8), np.ones((5, 5), np.uint8)).astype(np.float32)
    # the edge a pixel in: the ground's antialiased rim goes
    alpha = np.minimum(alpha, cv2.erode(alpha, np.ones((3, 3), np.uint8)) * .5 + alpha * .5)
    # colour: edge pixels take the colour of the solid thing next to them (no pink rim)
    inner = (alpha > .97).astype(np.uint8)
    col = rgb.astype(np.float32)
    acc = col * inner[..., None]
    cnt = inner.astype(np.float32)
    for _ in range(4):
        acc = cv2.blur(acc, (5, 5)); cnt = cv2.blur(cnt, (5, 5))
    spread = acc / np.maximum(cnt[..., None], 1e-4)
    edge = (alpha < .97)[..., None] & (cnt[..., None] > 1e-3)
    col = np.where(edge, spread, col)
    return alpha, np.clip(col, 0, 255).astype(np.uint8)


def save(name, rgb, alpha, box=None, pad=6):
    h, w = alpha.shape
    if box is None:
        ys, xs = np.where(alpha > .02)
        box = [max(0, xs.min() - pad), max(0, ys.min() - pad), min(w, xs.max() + 1 + pad), min(h, ys.max() + 1 + pad)]
    x0, y0, x1, y1 = box
    rgba = np.dstack([rgb, np.round(alpha * 255).astype(np.uint8)])[y0:y1, x0:x1]
    Image.fromarray(rgba, 'RGBA').save(os.path.join(OUT, name + '.webp'), quality=92, method=6)
    meta[name] = {'w': x1 - x0, 'h': y1 - y0, 'x': int(x0), 'y': int(y0), 'of': [w, h]}
    return box


def sprite(name, src, drop=None):
    rgb = load(src)
    alpha, col = key(rgb, drop(rgb) if drop else None)
    save(name, col, alpha)


# ---- the backgrounds ----
background('desk', 'desk-bg-people')
# the scales: the outpainted picture's unfinished side strips cut off, its right side continued by its own mirror (that
# side lies under the pass's card); then what stands in front of Amy (the counter and its screen) and in front of the
# things in the case (its near wall, the holdall) as a second picture with the rest see-through
def scale_scene():
    im = Image.open(os.path.join(SRC, 'scale-wide-a.png')).convert('RGB')
    L, R = 40, 1304
    core = im.crop((L, 0, R, im.height))
    ext = 220
    wide = Image.new('RGB', (core.width + ext, core.height))
    wide.paste(core, (0, 0)); wide.paste(core.crop((core.width - ext, 0, core.width, core.height)).transpose(Image.FLIP_LEFT_RIGHT), (core.width, 0))
    wide.save(os.path.join(SRC, 'scale-full.png'))
    big = wide.resize((wide.width * 2, wide.height * 2), Image.LANCZOS)
    a = np.asarray(big).astype(np.float32)
    sharp = np.clip(a + (a - cv2.GaussianBlur(a, (0, 0), 1.6)) * .55, 0, 255).astype(np.uint8)
    Image.fromarray(sharp).save(os.path.join(OUT, 'scale.jpg'), quality=88, optimize=True, progressive=True)
    meta['scale'] = {'w': big.width, 'h': big.height, 'cut': L}
    # the front: polygons in the uncut picture's px
    m = np.zeros((im.height, im.width), np.uint8)
    for poly in [
        [(612, 274), (1050, 279), (1052, 296), (1098, 368), (1100, 404), (1030, 412), (1030, 436), (1344, 452), (1344, 768), (612, 768)],  # the counter
        [(757, 238), (893, 238), (901, 276), (764, 276)],  # its screen
    ]:
        cv2.fillPoly(m, [np.array(poly, np.int32)], 255)
    m = np.asarray(Image.fromarray(m).crop((L, 0, R, im.height)))
    mw = np.zeros((im.height, wide.width), np.uint8); mw[:, :m.shape[1]] = m; mw[:, m.shape[1]:] = 255
    mb = cv2.GaussianBlur(cv2.resize(mw, (big.width, big.height), interpolation=cv2.INTER_LINEAR), (0, 0), 1.2)
    Image.fromarray(np.dstack([sharp, mb]), 'RGBA').save(os.path.join(OUT, 'scale-front.webp'), quality=90, method=6)
    n = np.zeros((im.height, im.width), np.uint8)
    cv2.fillPoly(n, [np.array([(486, 612), (492, 611), (720, 649), (848, 606), (852, 606), (852, 668), (712, 716), (486, 670)], np.int32)], 255)
    # and the holdall's near side, in front of what is dropped in it
    cv2.fillPoly(n, [np.array([(893, 606), (915, 618), (960, 634), (1000, 639), (1050, 634), (1100, 618), (1130, 596), (1150, 640), (1150, 768), (872, 768), (880, 680)], np.int32)], 255)
    nw = np.zeros((im.height, wide.width), np.uint8); nc = np.asarray(Image.fromarray(n).crop((L, 0, R, im.height))); nw[:, :nc.shape[1]] = nc
    nb = cv2.GaussianBlur(cv2.resize(nw, (big.width, big.height), interpolation=cv2.INTER_LINEAR), (0, 0), 1)
    Image.fromarray(np.dstack([sharp, nb]), 'RGBA').save(os.path.join(OUT, 'scale-near.webp'), quality=90, method=6)
    meta['scale-front'] = {'w': big.width, 'h': big.height}


scale_scene()
background('concourse', 'concourse-bg-b')
background('gate', 'gate-bg')

# ---- the things ----
for name, src in [('passenger', 'passenger'), ('stanchion', 'stanchion'), ('passport', 'passport'), ('traveller', 'traveller-back')]:
    sprite(name, src)

# the counter: the first desk alone (a second one the model drew in front of it painted out, the first's dark side
# carried down where it stood; its front carried to the picture's bottom)
def counter():
    rgb = load('counter2-a').copy()
    h, w = rgb.shape[:2]
    mag, side, front = tuple(int(v) for v in rgb[320, 760]), (8, 15, 38), (28, 45, 75)
    desk = np.array([(680, 486), (804, 465), (804, h), (690, h), (690, 560), (680, 552)], np.int32)
    rgb[:, 806:] = mag
    cv2.fillPoly(rgb, [np.array([(676, 534), (806, 512), (806, h), (676, h)], np.int32)], side)
    cv2.fillPoly(rgb, [desk], side)
    cv2.fillPoly(rgb, [np.array([(264, 712), (583, 760), (583, h), (264, h)], np.int32)], front)
    cv2.fillPoly(rgb, [np.array([(582, 740), (690, 740), (690, h), (582, h)], np.int32)], side)
    rgb[:, 805:] = mag
    alpha, col = key(rgb)
    save('counter', col, alpha)


counter()

# the suitcase: its telescopic handle slid most of the way in (two straight runs of its tubes taken out), as the mockups show it
rgb = load('suitcase')
rgb = np.concatenate([rgb[:190], rgb[295:320], rgb[425:]])
alpha, col = key(rgb)
save('suitcase', col, alpha)

# the repack step's four things: one picture, each its own piece (left to right)
rgb = load('items')
alpha, col = key(rgb)
n, lab_, stats, _ = cv2.connectedComponentsWithStats((cv2.dilate((alpha > .3).astype(np.uint8), np.ones((25, 25), np.uint8))), 8)
pieces = sorted([i for i in range(1, n) if stats[i, cv2.CC_STAT_AREA] > 4000], key=lambda i: stats[i, cv2.CC_STAT_LEFT])
for i, nm in zip(pieces, ['item-shoes', 'item-book', 'item-jacket', 'item-bottle']):
    x, y, w, h = stats[i, :4]
    save(nm, col, alpha * (lab_ == i), [x, y, x + w, y + h])

# ---- Amy ----
STATES = ['welcome', 'wave', 'listen', 'check', 'skeptic', 'nod', 'explain']
SOURCE = {'welcome': 'amy-base-a', 'listen': 'amy-listen2', 'check': 'amy-check2'}
BLINK = {'welcome': 'amy-blink', 'wave': 'amy-wave-blink', 'listen': 'amy-listen2-blink', 'skeptic': 'amy-skeptic-blink', 'explain': 'amy-explain-blink'}


frame = None
amy = {}
for st in STATES:
    rgb = load(SOURCE.get(st, 'amy-' + st))
    alpha, col = key(rgb)
    amy[st] = (rgb, alpha, col)
    ys, xs = np.where(alpha > .02)
    b = [xs.min(), ys.min(), xs.max() + 1, ys.max() + 1]
    frame = b if frame is None else [min(frame[0], b[0]), min(frame[1], b[1]), max(frame[2], b[2]), max(frame[3], b[3])]
frame = [max(0, frame[0] - 6), max(0, frame[1] - 6), min(864, frame[2] + 6), 1184]
for st in STATES:
    rgb, alpha, col = amy[st]
    save('amy-' + st, col, alpha, frame)

# a blink: the closed-eyes picture moved onto the open one (the head matched), kept only where the eyes are
blinks = {}
for st, src in BLINK.items():
    rgb, alpha, col = amy[st]
    closed = load(src)
    g0 = cv2.cvtColor(rgb, cv2.COLOR_RGB2GRAY).astype(np.float32)
    g1 = cv2.cvtColor(closed, cv2.COLOR_RGB2GRAY).astype(np.float32)
    # the head: the top 45% of what is drawn
    ys, xs = np.where(alpha > .5)
    top, bot = ys.min(), ys.min() + int((ys.max() - ys.min()) * .42)
    hx = xs[(ys >= top) & (ys <= bot)]
    x0, x1 = hx.min(), hx.max()
    tpl = g0[top:bot, x0:x1]
    res = cv2.matchTemplate(g1, tpl, cv2.TM_CCOEFF_NORMED)
    _, score, _, loc = cv2.minMaxLoc(res)
    dx, dy = x0 - loc[0], top - loc[1]
    M = np.float32([[1, 0, dx], [0, 1, dy]])
    moved = cv2.warpAffine(closed, M, (closed.shape[1], closed.shape[0]), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    # the eyes: the open picture's whites (bright, colourless) in the face's middle band, each with its lashes and
    # iris round it; the brows above stay the open picture's
    hsv = cv2.cvtColor(rgb, cv2.COLOR_RGB2HSV)
    hh = bot - top
    fx = xs[(ys >= top + int(hh * .35)) & (ys <= top + int(hh * .7))]
    band = np.zeros(g0.shape, np.uint8)
    band[top + int(hh * .36):top + int(hh * .66), :] = 1
    white = ((hsv[..., 1] < 70) & (hsv[..., 2] > 195)).astype(np.uint8) * band * (alpha > .9).astype(np.uint8)
    n, lab_, stats, cent = cv2.connectedComponentsWithStats(white, 8)
    cand = sorted([i for i in range(1, n) if 25 < stats[i, cv2.CC_STAT_AREA] < 2500], key=lambda i: -stats[i, cv2.CC_STAT_AREA])
    # the whites of one eye are two pieces (either side of the iris): pieces close together are one eye
    eyes = []
    for i in cand:
        x, y, w, h = [int(v) for v in stats[i, :4]]
        for e in eyes:
            if abs((y + h / 2) - (e[1] + e[3] / 2)) < 16 and x < e[0] + e[2] + 34 and x + w > e[0] - 34:
                x1_, y1_ = max(e[0] + e[2], x + w), max(e[1] + e[3], y + h); e[0], e[1] = min(e[0], x), min(e[1], y); e[2], e[3] = x1_ - e[0], y1_ - e[1]; break
        else:
            if len(eyes) < 2: eyes.append([x, y, w, h])
    mask = np.zeros(g0.shape, np.float32)
    boxes = []
    for x, y, w, h in eyes:
        cv2.ellipse(mask, (int(x + w / 2), int(y + h / 2 + 2)), (int(w / 2 + 13), int(h / 2 + 10)), 0, 0, 360, 1, -1)
        boxes.append([x, y, w, h])
    mask = cv2.GaussianBlur(mask, (0, 0), 2)
    save('amy-' + st + '-blink', moved, mask * (alpha > .5), frame)
    blinks[st] = {'shift': [int(dx), int(dy)], 'score': round(float(score), 3), 'eyes': boxes}
meta['amy'] = {'frame': [int(v) for v in frame], 'blinks': blinks}

with open(os.path.join(OUT, 'art.json'), 'w') as f:
    json.dump(meta, f, indent=1, default=int)
print(json.dumps(meta, default=int))
