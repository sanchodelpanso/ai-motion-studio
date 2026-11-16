# A generated picture lifted from its plain ground (tools/imagegen.ts): the thing on it kept, the ground made see-through.
# The generator is asked for a plain flat ground, so the ground's colour is measured on the picture's border ring and
# every pixel keyed by how far it is from it (CIE Lab, lightness weighted down so the thing's soft shadow on the ground
# goes with the ground). That keeps fine edges (a torn paper's fibres) that macOS Vision's subject mask smooths away;
# the mask, where there is one, fills what the key would hole (a stain the ground's colour) and drops specks off the
# thing. Only the largest pieces are kept. Edges are cleaned of the ground's tint.
#   cutout.py '<json: {image, out, mask?: "auto" | "key" | "vision"}>'
# Prints {ok, coverage, how}; writes out as an RGBA PNG cropped to the thing with a small margin.
import json, os, shutil, subprocess, sys, tempfile
import cv2
import numpy as np
from PIL import Image

HOME = os.environ.get('VTRACER_HOME') or os.path.expanduser('~/.local/vtracer')


def vision_mask(png, size):
    """The subject's mask (0–1) from macOS Vision, or None where there is none."""
    tool = os.path.join(HOME, 'bin', 'subject_mask')
    if not os.path.exists(tool) and shutil.which('swiftc') and sys.platform == 'darwin':
        os.makedirs(os.path.dirname(tool), exist_ok=True)
        src = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'motion', 'subject_mask.swift')
        subprocess.run(['swiftc', '-O', src, '-o', tool], capture_output=True)
    if not os.path.exists(tool):
        return None
    with tempfile.TemporaryDirectory() as tmp:
        out = os.path.join(tmp, 'mask.png')
        done = subprocess.run([tool, png, out], capture_output=True)
        if done.returncode != 0 or not os.path.exists(out):
            return None
        m = Image.open(out).convert('L').resize(size, Image.BILINEAR)
        return np.asarray(m, dtype=np.float32) / 255


def main():
    req = json.loads(sys.argv[1])
    im = Image.open(req['image']).convert('RGB')
    w, h = im.size
    rgb = np.asarray(im)
    lab = cv2.cvtColor(rgb, cv2.COLOR_RGB2LAB).astype(np.float32)
    lab[..., 0] *= 100 / 255
    lab[..., 1:] -= 128
    # the ground: the border ring's median colour, and how much it varies there
    r = max(4, round(min(w, h) * .015))
    ring = np.concatenate([lab[:r].reshape(-1, 3), lab[-r:].reshape(-1, 3), lab[:, :r].reshape(-1, 3), lab[:, -r:].reshape(-1, 3)])
    ground = np.median(ring, axis=0)
    wgt = np.array([.35, 1, 1], np.float32)
    dist = np.sqrt((((lab - ground) * wgt) ** 2).sum(-1))
    # a shadow the model cast on the ground anyway: darker than it and as grey, so measured by colour alone
    chroma = np.sqrt(((lab[..., 1:] - ground[1:]) ** 2).sum(-1))
    shade = (lab[..., 0] < ground[0] - 2) & (np.sqrt((lab[..., 1:] ** 2).sum(-1)) < 9)
    dist = np.where(shade, chroma, dist)
    spread = np.percentile(np.sqrt((((ring - ground) * wgt) ** 2).sum(-1)), 95)
    lo, hi = max(4.0, spread * 1.4), max(10.0, spread * 1.4 + 9)
    key = np.clip((dist - lo) / (hi - lo), 0, 1)
    how = 'key'
    mode = req.get('mask', 'auto')
    vis = vision_mask(req['image'], (w, h)) if mode != 'key' else None
    if vis is not None and vis.mean() > .01:
        if mode == 'vision':
            alpha, how = vis, 'vision'
        else:
            k = max(3, round(min(w, h) * .02)) | 1
            inner = cv2.erode((vis > .5).astype(np.uint8), np.ones((k, k), np.uint8))
            outer = cv2.dilate((vis > .2).astype(np.uint8), np.ones((k * 2 + 1, k * 2 + 1), np.uint8))
            alpha, how = np.where(inner > 0, 1.0, key * outer), 'key+vision'
    else:
        alpha = key
    # the thing's pieces: the big ones kept (a sheet and a scrap beside it), specks dropped, holes in each filled
    solid = (alpha > .5).astype(np.uint8)
    n, lbl, stats, _ = cv2.connectedComponentsWithStats(solid, 8)
    if n > 1:
        areas = stats[1:, cv2.CC_STAT_AREA]
        keep = [i + 1 for i, a in enumerate(areas) if a >= areas.max() * .08]
        mask = np.isin(lbl, keep).astype(np.uint8)
        ff = np.pad(mask, 1)
        cv2.floodFill(ff, np.zeros((h + 4, w + 4), np.uint8), (0, 0), 2)
        holes = (ff[1:-1, 1:-1] == 0)
        near = cv2.dilate(mask, np.ones((5, 5), np.uint8))
        alpha = np.where(holes, 1.0, alpha * near)
    coverage = float((alpha > .5).mean())
    if coverage < .01:
        print(json.dumps({'ok': False, 'coverage': coverage, 'how': how, 'error': 'nothing stands off the ground'}))
        return
    # the ground's tint taken off the half-see-through edge: colour = (pixel - ground·(1-a)) / a
    a3 = alpha[..., None]
    g_rgb = np.median(np.concatenate([rgb[:r].reshape(-1, 3), rgb[-r:].reshape(-1, 3)]), axis=0)
    fg = np.where(a3 > .05, (rgb.astype(np.float32) - g_rgb * (1 - a3)) / np.maximum(a3, .05), rgb)
    out = np.dstack([np.clip(fg, 0, 255), alpha * 255]).astype(np.uint8)
    ys, xs = np.nonzero(alpha > .02)
    m = max(2, round(min(w, h) * .01))
    x0, x1, y0, y1 = max(0, xs.min() - m), min(w, xs.max() + m + 1), max(0, ys.min() - m), min(h, ys.max() + m + 1)
    Image.fromarray(out[y0:y1, x0:x1], 'RGBA').save(req['out'], optimize=True)
    print(json.dumps({'ok': True, 'coverage': round(coverage, 4), 'how': how, 'box': [int(x0), int(y0), int(x1), int(y1)]}))


if __name__ == '__main__':
    main()
