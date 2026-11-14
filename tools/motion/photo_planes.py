# A photo sliced into 2 or 3 flat planes (back street, middle cart, front medics) for pic()'s parallax inside a print:
# each plane a PNG the photo's size, back to front, the back one whole and the others see-through around what they hold.
#
# Where things are comes from Apple's Core ML build of Depth Anything V2 (small, F16; huggingface.co/apple/
# coreml-depth-anything-v2-small, in ~/.local/vtracer/depth) and macOS Vision's lifted subjects (subject_instances.swift,
# compiled on first use): each subject is a flat card at its own depth with Vision's clean edge, one Vision took as one
# but that stands at two depths is split, and the ground between the cuts is shared softly by the planes either side, so
# a street running into the distance has no seam. Without the depth model the subjects alone are the front plane.
# Picks (points on a thing, and off it, as fractions of the photo; SAM 2.1, sam_mask.py) say outright what goes where.
# Behind each nearer plane, the plane under it is filled in from around it (OpenCV inpainting), so a plane that slides
# a little shows ground, not a copy of what slid.
#   photo_planes.py '<json: {image, out, stem, planes?: 2|3, picks?: [{on: [[x, y]], off?: [[x, y]], plane?: "front"|"middle"}], sheet?}>'
# Prints {planes: [{file, depth, share}], how, subjects}; writes <out>/<stem>-plane-<k>.png (k = 0 at the back) and,
# with sheet, a picture of the planes and the depth map to look at.
import json, os, shutil, subprocess, sys, tempfile
import numpy as np
import cv2
from PIL import Image

HOME = os.environ.get('VTRACER_HOME') or os.path.expanduser('~/.local/vtracer')
DEPTH = os.path.join(HOME, 'depth', 'DepthAnythingV2SmallF16.mlpackage')
HERE = os.path.dirname(os.path.abspath(__file__))
# How far a plane can slide in a print, as a share of the photo's width: the fill behind nearer planes reaches this far.
REACH = .05


def depth_map(rgb):
    """Nearness per pixel, 0 far to 1 near (robust to a few extremes), or None without the model."""
    if not os.path.exists(DEPTH):
        return None
    import coremltools as ct
    h, w = rgb.shape[:2]
    model = ct.models.MLModel(DEPTH)
    out = model.predict({'image': Image.fromarray(rgb).resize((518, 392), Image.BICUBIC)})['depth']
    d = cv2.resize(np.asarray(out, np.float32), (w, h), interpolation=cv2.INTER_CUBIC)
    # a scanned print's own black border reads as near: the edge takes the depth just inside it
    my, mx = max(2, int(h * .035)), max(2, int(w * .035))
    d = cv2.copyMakeBorder(np.ascontiguousarray(d[my:h - my, mx:w - mx]), my, my, mx, mx, cv2.BORDER_REPLICATE)
    lo, hi = np.percentile(d, 1), np.percentile(d, 99)
    return np.clip((d - lo) / max(hi - lo, 1e-6), 0, 1)


def subjects(png, tmp):
    """Vision's lifted subjects, each a soft mask 0..1 the photo's size."""
    tool = os.path.join(HOME, 'bin', 'subject_instances')
    if not os.path.exists(tool) and shutil.which('swiftc') and sys.platform == 'darwin':
        os.makedirs(os.path.dirname(tool), exist_ok=True)
        subprocess.run(['swiftc', '-O', os.path.join(HERE, 'subject_instances.swift'), '-o', tool], capture_output=True)
    if not os.path.exists(tool):
        return []
    d = os.path.join(tmp, 'inst')
    os.makedirs(d, exist_ok=True)
    done = subprocess.run([tool, png, d], capture_output=True, text=True)
    if done.returncode != 0:
        return []
    n = json.loads(done.stdout)['instances']
    return [np.asarray(Image.open(os.path.join(d, f'instance-{k}.png')).convert('L'), np.float32) / 255 for k in range(1, n + 1)]


def otsu(values, k):
    """k - 1 cuts that split values (0..1) into k groups with the least spread inside each (multi-level Otsu, 64 bins)."""
    hist, edges = np.histogram(values, 64, (0, 1))
    p, mids = hist / max(hist.sum(), 1), (edges[:-1] + edges[1:]) / 2
    def within(a, b):
        w = p[a:b].sum()
        if w <= 0: return 0
        m = (p[a:b] * mids[a:b]).sum() / w
        return (p[a:b] * (mids[a:b] - m) ** 2).sum()
    if k == 2:
        best = min(range(1, 64), key=lambda i: within(0, i) + within(i, 64))
        return [edges[best]]
    best = min(((i, j) for i in range(1, 63) for j in range(i + 1, 64)), key=lambda ij: within(0, ij[0]) + within(*ij) + within(ij[1], 64))
    return [edges[best[0]], edges[best[1]]]


def split_by_depth(m, d):
    """One lifted subject that stands at two depths (a soldier and the woman behind him) as two; else as it is."""
    inside = m > .5
    if inside.sum() < 400:
        return [m]
    v = d[inside]
    t = otsu(v, 2)[0]
    near, far = v >= t, v < t
    if min(near.mean(), far.mean()) < .2 or np.median(v[near]) - np.median(v[far]) < .18:
        return [m]
    hard = (d >= t).astype(np.uint8)
    # the cut follows the depth, smoothed so it does not fray
    hard = cv2.morphologyEx(hard, cv2.MORPH_OPEN, np.ones((9, 9), np.uint8)).astype(np.float32)
    return [m * hard, m * (1 - hard)]


def smoothstep(a, b, x):
    t = np.clip((x - a) / max(b - a, 1e-6), 0, 1)
    return t * t * (3 - 2 * t)


def fill(rgb, hole):
    """The photo with `hole` (bool) painted over from around it, at half size for speed, the original kept elsewhere."""
    h, w = hole.shape
    if not hole.any():
        return rgb.copy()
    small = cv2.resize(rgb, (w // 2, h // 2), interpolation=cv2.INTER_AREA)
    sm = cv2.resize(hole.astype(np.uint8), (w // 2, h // 2), interpolation=cv2.INTER_NEAREST)
    sm = cv2.dilate(sm, np.ones((5, 5), np.uint8))
    painted = cv2.inpaint(cv2.cvtColor(small, cv2.COLOR_RGB2BGR), sm * 255, 6, cv2.INPAINT_TELEA)
    painted = cv2.cvtColor(cv2.resize(painted, (w, h), interpolation=cv2.INTER_CUBIC), cv2.COLOR_BGR2RGB)
    k = cv2.GaussianBlur(cv2.dilate(hole.astype(np.uint8), np.ones((7, 7), np.uint8)).astype(np.float32), (0, 0), 2)[..., None]
    return (painted * k + rgb * (1 - k)).astype(np.uint8)


def main():
    req = json.loads(sys.argv[1])
    n = int(req.get('planes') or 3)
    if n not in (2, 3):
        raise ValueError('planes is 2 or 3')
    rgb = np.asarray(Image.open(req['image']).convert('RGB'))
    h, w = rgb.shape[:2]
    reach = max(3, int(w * REACH))
    with tempfile.TemporaryDirectory() as tmp:
        png = os.path.join(tmp, 'in.png')
        Image.fromarray(rgb).save(png)
        d = depth_map(rgb)
        picks = req.get('picks') or []
        # near[k]: how much each pixel belongs to plane k or nearer (k = 1..n-1); plane 0 is everything
        if picks:
            # said outright: each pick's thing on its plane, everything else at the back
            from sam_mask import sam_mask, available
            if not available():
                raise ValueError('picks need SAM 2.1 in ~/.local/vtracer/sam2')
            near = [np.zeros((h, w), np.float32) for _ in range(n)]
            for p in picks:
                m = sam_mask(rgb, [(x * w, y * h) for x, y in p['on']], [(x * w, y * h) for x, y in p.get('off') or []]).astype(np.float32)
                m = cv2.GaussianBlur(m, (0, 0), 1.2)
                plane = n - 1 if p.get('plane', 'front') == 'front' else 1
                for k in range(1, plane + 1):
                    near[k] = np.maximum(near[k], m)
            how, found = 'picks', len(picks)
        else:
            subs = subjects(png, tmp)
            if d is not None:
                subs = [part for m in subs for part in split_by_depth(m, d)]
            found = len(subs)
            if d is None and not subs:
                raise ValueError('Nothing to slice: no depth model in ~/.local/vtracer/depth and no subject macOS can lift.')
            if d is None:
                # subjects only: they are the front, the rest the back (a middle plane has nothing to hold)
                n, near = 2, [None, np.clip(sum(subs), 0, 1)]
                how = 'subjects'
            else:
                # each subject a flat card at its own depth; the ground keeps its depth
                P, card = d.copy(), np.zeros((h, w), np.float32)
                for m in subs:
                    inside = m > .5
                    if inside.sum() >= 50:
                        P[inside] = np.median(d[inside])
                        card = np.maximum(card, m)
                cuts = otsu(P.ravel(), n)
                band = .06
                near = [None]
                for t in cuts:
                    soft = smoothstep(t - band, t + band, P)
                    # a card is on its plane whole, its edge Vision's
                    hard = np.zeros_like(P)
                    for m in subs:
                        inside = m > .5
                        if inside.sum() >= 50 and np.median(P[inside]) >= t:
                            hard = np.maximum(hard, m)
                    on_card = card > .5
                    near.append(np.where(on_card, hard, soft).astype(np.float32))
                how = 'depth+subjects' if subs else 'depth'
        # the layers, back to front: layer k shows what is on plane k, with the planes nearer filled in under them
        files, out = [], req['out']
        os.makedirs(out, exist_ok=True)
        layers = []
        for k in range(n):
            nearer = near[k + 1] if k + 1 < n else np.zeros((h, w), np.float32)
            colour = fill(rgb, nearer > .5)
            if k == 0:
                alpha = np.ones((h, w), np.float32)
            else:
                own = near[k] * (1 - nearer)
                # under a nearer plane only where this one's own things border it, as far as a plane can slide
                close = cv2.dilate((own > .5).astype(np.uint8), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * reach + 1, 2 * reach + 1))).astype(np.float32)
                close = cv2.GaussianBlur(close, (0, 0), 3)
                alpha = np.clip(np.maximum(own, nearer * close * near[k]), 0, 1)
            share = float(((near[k] if k else np.ones((h, w))) * (1 - nearer)).mean())
            rgba = np.dstack([colour, (alpha * 255).astype(np.uint8)])
            name = f"{req['stem']}-plane-{k}.png"
            Image.fromarray(rgba, 'RGBA').save(os.path.join(out, name), optimize=True)
            files.append({'file': name, 'depth': round(k / (n - 1), 3), 'share': round(share, 3)})
            layers.append(rgba)
        if req.get('sheet'):
            sheet(req['sheet'], rgb, layers, d)
    print(json.dumps({'planes': files, 'how': how, 'subjects': found}))


def sheet(path, rgb, layers, d):
    """The photo, the depth map, and each plane on a checker, in a row of tiles 480 wide."""
    tw = 480
    th = round(tw * rgb.shape[0] / rgb.shape[1])
    tiles = [Image.fromarray(rgb).resize((tw, th))]
    if d is not None:
        tiles.append(Image.fromarray((d * 255).astype(np.uint8)).convert('RGB').resize((tw, th)))
    yy, xx = np.mgrid[0:th, 0:tw]
    checker = np.where(((yy // 12 + xx // 12) % 2)[..., None] == 0, 200, 150).astype(np.uint8).repeat(3, 2)
    for L in layers:
        t = np.asarray(Image.fromarray(L, 'RGBA').resize((tw, th)), np.float32)
        a = t[..., 3:] / 255
        tiles.append(Image.fromarray((t[..., :3] * a + checker * (1 - a)).astype(np.uint8)))
    cols = 3
    rows = (len(tiles) + cols - 1) // cols
    out = Image.new('RGB', (tw * cols, th * rows), (40, 40, 40))
    for i, t in enumerate(tiles):
        out.paste(t, ((i % cols) * tw, (i // cols) * th))
    out.save(path, quality=85)


if __name__ == '__main__':
    sys.path.insert(0, HERE)
    try:
        main()
    except Exception as e:
        print(json.dumps({'error': str(e)}))
        sys.exit(1)
