# The recut's people as halftone cut-outs (docs/buffett2/rollout.md, shared piece 4): a real photo cut from its ground,
# printed as a black dot screen on paper, with a white die-cut edge, like Buffett's and Graham's (scripts/buffett/cutouts.py).
# Then put on the board as assets cut-<name> (folder Collage), replacing the files of ones already there.
#
#   ~/.local/vtracer/.venv/bin/python scripts/buffett2/cutouts2.py <mask dir> [name …]
#
# The masks come from macOS Vision: swift tools/motion/subject_mask.swift <photo> <mask dir>/mask-<name>.png
# (Munger's from his crop, <mask dir>/munger-crop.jpg; Stanton's from his print blurred, the dot screen hides him).
#   cut-munger    Charlie Munger at the 2010s meeting table, the table cut off
#   cut-abel      Greg Abel
#   cut-howard    Howard G. Buffett
#   cut-stanton   Seabury Stanton, 1957: his print is already a halftone, so it keeps its own dots
import json
import os
import sys
import urllib.request

import numpy as np
from PIL import Image, ImageFilter

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '../..'))
BOARD = 'buffett-legal-loophole'
ASSETS = os.path.join(ROOT, 'scenes/assets', BOARD)
OUT = os.path.join(ROOT, 'renders/buffett2/cutouts')
API = os.environ.get('API', 'http://127.0.0.1:5845') + '/api/storyboards/' + BOARD + '/assets'
PAPER, INK = np.array([244, 241, 234], float), np.array([28, 28, 30], float)
masks = sys.argv[1]
only = sys.argv[2:]


def screen(h, w, cell, ang=np.pi / 4):
    y, x = np.mgrid[0:h, 0:w].astype(float)
    u, v = (x * np.cos(ang) + y * np.sin(ang)) / cell, (-x * np.sin(ang) + y * np.cos(ang)) / cell
    return np.hypot(u - np.floor(u) - .5, v - np.floor(v) - .5)


def dots(dark, cell):
    d = screen(*dark.shape, cell)
    r = np.sqrt(np.clip(dark, 0, 1) / np.pi)
    return np.clip((r - d) * cell + .5, 0, 1)


def edge(alpha, px):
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
    path = os.path.join(OUT, name + '.png')
    Image.fromarray(img, 'RGBA').save(path, optimize=True)
    print(name, img.shape[1], 'x', img.shape[0])
    return path


def asset_file(prefix):
    for f in sorted(os.listdir(ASSETS)):
        if f.startswith(prefix + '-') and f.rsplit('.', 1)[-1] in ('jpg', 'png', 'jpeg'):
            return os.path.join(ASSETS, f)
    raise SystemExit('no picture for ' + prefix)


def person(src, mname, name, width, cell, crop=None, keep_dots=False, gamma=1.1):
    img = Image.open(src).convert('RGB')
    m = Image.open(os.path.join(masks, 'mask-' + mname + '.png')).convert('L').resize(img.size, Image.BILINEAR)
    if crop:
        img, m = img.crop(crop), m.crop(crop)
    k = width / img.width
    size = (width, round(img.height * k))
    P = np.asarray(img.resize(size, Image.LANCZOS), float)
    M = np.asarray(m.resize(size, Image.LANCZOS), float) / 255
    if keep_dots:
        rgb = P                                                            # (already a halftone print)
    else:
        lum = (P @ [.299, .587, .114]) / 255
        lum = np.clip((lum - .08) / .84, 0, 1) ** gamma
        cov = dots(1 - lum, cell)
        rgb = PAPER * (1 - cov[..., None]) + INK * cov[..., None]
    pad = 40
    rgb = np.pad(rgb, ((pad, pad), (pad, pad), (0, 0)), constant_values=250); M = np.pad(M, pad)
    M[-pad - 1:, :] = M[-pad - 2, :]                                      # the photo's foot cut straight
    M[-pad:, :] = 0
    return save(rgb, M, name, 22)


def upload(name, path, about):
    def call(url, body, ctype):
        req = urllib.request.Request(url, data=body, method='POST', headers={'content-type': ctype})
        with urllib.request.urlopen(req) as r:
            return r.status, r.read()
    with urllib.request.urlopen(API.rsplit('/assets', 1)[0]) as r:
        doc = json.loads(r.read())
    a = next((x for x in doc['assets'] if x['id'] == name), None)
    if not a:
        st, body = call(API + '/change', json.dumps({'folders': {'add': ['Collage']}, 'add': {'name': name, 'kind': 'photo', 'format': 'png', 'subject': name, 'scenes': [], 'query': name, 'folder': 'Collage', 'description': about}}).encode(), 'application/json')
        doc = json.loads(body)
        a = next((x for x in doc['assets'] if x['id'] == name), None)
        if not a:
            raise SystemExit('no asset ' + name + ' after adding it')
    with open(path, 'rb') as f:
        st, _ = call(API + '/file?asset=' + a['id'] + '&how=upload', f.read(), 'image/png')
    print(name, 'uploaded', st)


def product(src, mname, name, width, cell=6, crop=None):
    """A real product in its own colours, a fine print screen over it (the references' circuit stickers), die-cut."""
    img = Image.open(src).convert('RGB')
    m = Image.open(os.path.join(masks, 'mask-' + mname + '.png')).convert('L').resize(img.size, Image.BILINEAR)
    if crop:
        img, m = img.crop(crop), m.crop(crop)
    k = width / img.width
    size = (width, round(img.height * k))
    P = np.asarray(img.resize(size, Image.LANCZOS), float)
    M = np.asarray(m.resize(size, Image.LANCZOS), float) / 255
    lum = (P @ [.299, .587, .114]) / 255
    cov = dots(np.clip(1 - lum, 0, 1) * .9, cell)
    rgb = np.clip((P - 128) * 1.08 + 128, 0, 255) * (1 - .22 * cov[..., None]) + 18 * .22 * cov[..., None]
    pad = 40
    rgb = np.pad(rgb, ((pad, pad), (pad, pad), (0, 0)), constant_values=250); M = np.pad(M, pad)
    return save(rgb, M, name, 20)


def tone(src, name, width, cell, gamma=1.0, lift=.0):
    """A generated prop with its own alpha (no mask), printed as a black halftone, die-cut (style-1's cigar butt)."""
    img = Image.open(src).convert('RGBA')
    k = width / img.width
    img = img.resize((width, round(img.height * k)), Image.LANCZOS)
    P = np.asarray(img, float)
    M = P[..., 3] / 255
    lum = (P[..., :3] @ [.299, .587, .114]) / 255
    # its own tones equalised (a brown leaf has almost no range), then the roll's form: light along the top, dark under
    inside = M > .5
    rank = np.zeros_like(lum); order = np.argsort(lum[inside]); r = np.empty_like(order); r[order] = np.arange(order.size); rank[inside] = r / max(1, order.size - 1)
    ys = np.arange(M.shape[0])[:, None].repeat(M.shape[1], 1).astype(float)
    top = np.where(inside.any(0), inside.argmax(0), 0)[None, :]; bot = np.where(inside.any(0), M.shape[0] - 1 - inside[::-1].argmax(0), 1)[None, :]
    v = np.clip((ys - top) / np.maximum(1, bot - top), 0, 1)
    cyl = np.clip(.95 - 1.3 * np.abs(v - .28) - .35 * np.clip(v - .55, 0, 1) * 2, .05, 1)
    lum = np.clip(.62 * rank + .5 * cyl - .1 + lift, 0, 1) ** gamma
    cov = dots(1 - lum, cell)
    rgb = PAPER * (1 - cov[..., None]) + INK * cov[..., None]
    pad = 40
    rgb = np.pad(rgb, ((pad, pad), (pad, pad), (0, 0)), constant_values=250); M = np.pad(M, pad)
    return save(rgb, M, name, 20)


def cigar(src, name, width, cell):
    """The cigar butt in style-1's print (the creator, 2026-12-06, "a bit higher fidelity"): a dark wrapper, lit along its
    top and falling off below, the band a pale ring with its gold lines, the ash a grey crust, the char black; coarse dots."""
    img = Image.open(src).convert('RGBA')
    k = width / img.width
    img = img.resize((width, round(img.height * k)), Image.LANCZOS)
    P = np.asarray(img, float)
    M = P[..., 3] / 255
    rgb = P[..., :3] / 255
    val = rgb.max(-1)                                   # (the band's red and gold read light, the brown leaf dark)
    sat = val - rgb.min(-1)
    inside = M > .5
    ys = np.arange(M.shape[0])[:, None].repeat(M.shape[1], 1).astype(float)
    top = np.where(inside.any(0), inside.argmax(0), 0)[None, :]; bot = np.where(inside.any(0), M.shape[0] - 1 - inside[::-1].argmax(0), 1)[None, :]
    v = np.clip((ys - top) / np.maximum(1, bot - top), 0, 1)
    light = np.clip(1 - 2.4 * np.abs(v - .24), 0, 1) ** 1.6 * .42 - np.clip(v - .6, 0, 1) * .55   # (a sheen along the top, dark underneath)
    band = np.clip((sat - .35) * 4, 0, 1) * np.clip((val - .55) * 4, 0, 1)                   # (the red and gold of the band)
    gold = np.clip((rgb[..., 1] / np.maximum(rgb[..., 0], .05) - .45) * 3, 0, 1)             # (its gold lines, lighter than its red)
    ash = np.clip((.16 - sat) * 9, 0, 1) * np.clip((val - .18) * 5, 0, 1)                    # (the grey crust at the burnt end)
    lum = np.clip((val - .2) / .62, 0, 1) ** 1.5 * .7 + light
    lum = lum * (1 - ash) + np.clip((val - .15) * 1.45, 0, 1) * ash
    lum = lum * (1 - band) + np.clip(.6 + .38 * gold + light * .4, 0, 1) * band
    # (the mask's corners rounded: the cut's straight steps go)
    M = np.asarray(Image.fromarray((M * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(5)), float) / 255
    M = np.clip((M - .5) * 6 + .5, 0, 1)
    lum = np.clip(lum, 0, 1)
    cov = dots(1 - lum, cell)
    out = PAPER * (1 - cov[..., None]) + INK * cov[..., None]
    pad = 40
    out = np.pad(out, ((pad, pad), (pad, pad), (0, 0)), constant_values=250); M = np.pad(M, pad)
    return save(out, M, name, 20)


os.makedirs(OUT, exist_ok=True)
PEOPLE = {
    'cut-cigar': lambda: cigar(os.path.join(ROOT, 'scenes/assets', BOARD, 'cigar-butt-gen-mx83d69j-357843.png'), 'cut-cigar', 1200, 8),
    'cut-bottle': lambda: product(os.path.join(masks, 'bottle-half.jpg'), 'bottle', 'cut-bottle', 380),
    'cut-train': lambda: product(os.path.join(masks, 'train-crop.jpg'), 'train', 'cut-train', 1100),
    'cut-seesbox': lambda: product(os.path.join(masks, 'sees-box-crop.jpg'), 'seesbox', 'cut-seesbox', 520),
    'cut-munger': lambda: person(os.path.join(masks, 'munger-crop.jpg'), 'munger', 'cut-munger', 900, 7.5, crop=(150, 0, 970, 800), gamma=1.45),
    'cut-abel': lambda: person(asset_file('greg-abel'), 'abel', 'cut-abel', 700, 8.5),
    'cut-howard': lambda: person(asset_file('howard-buffett'), 'howard', 'cut-howard', 700, 8.5),
    'cut-stanton': lambda: person(asset_file('print-stanton'), 'stanton', 'cut-stanton', 760, 8.5, keep_dots=True),
}
ABOUT = {
    'cut-cigar': "The cigar butt (asset cigar-butt, generated) printed as a black halftone with a white die-cut edge, like style-1's (scripts/buffett2/cutouts2.py).",
    'cut-bottle': "A Coca-Cola bottle (asset coca-cola-bottle) cut from its ground, in its own colours under a fine print screen, with a white die-cut edge (scripts/buffett2/cutouts2.py).",
    'cut-train': "A BNSF freight train (asset bnsf-freight-train) cut from its ground, in its own colours under a fine print screen, with a white die-cut edge (scripts/buffett2/cutouts2.py).",
    'cut-seesbox': "A See's Candies display box (from asset see-s-candies-box, the shop's shelves) cut out, in its own colours under a fine print screen, with a white die-cut edge (scripts/buffett2/cutouts2.py).",
    'cut-munger': "Charlie Munger (asset charlie-munger: Wikimedia Commons) cut from his ground and printed as a black halftone with a white die-cut edge (scripts/buffett2/cutouts2.py).",
    'cut-abel': "Greg Abel (asset greg-abel) cut from his ground and printed as a black halftone with a white die-cut edge (scripts/buffett2/cutouts2.py).",
    'cut-howard': "Howard G. Buffett (asset howard-buffett) cut from his ground and printed as a black halftone with a white die-cut edge (scripts/buffett2/cutouts2.py).",
    'cut-stanton': "Seabury Stanton, 1957 (asset print-stanton, already a halftone print) cut from its ground with a white die-cut edge (scripts/buffett2/cutouts2.py).",
}
for name, make in PEOPLE.items():
    if only and name not in only:
        continue
    path = make()
    if not os.environ.get('DRY'):   # (DRY=1: make the file only, to look at it first)
        upload(name, path, ABOUT[name])
