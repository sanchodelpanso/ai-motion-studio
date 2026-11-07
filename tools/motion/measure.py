# A thing in a picture measured for a part to be drawn from it by hand (tools/motion/measures.ts): instead of tracing it
# into shapes nobody wrote, its regions of colour are found and their outlines given as points in the part's own units,
# for the writer to draw curves through, part by part, whole shapes it names and moves. Then a drawing of it is held up
# to the same regions: how much of each one it covers in that region's colour, and where it differs.
#   measure.py '<json: {mode: "measure", image, area: [x0, y0, x1, y1] as fractions, out (a folder), box: [w, h], colours?, detail?, mask?, points?}>'
#     Writes out/{crop.png, labels.png, map.png, measure.json}; prints {regions, size, units}.
#     The thing is lifted from its ground by macOS's subject mask (the largest piece of it; mask "all" keeps every piece),
#     points {on: [[x, y], …], off?: [[x, y], …]} in fractions of the area cut it out instead with SAM 2.1 (sam_mask.py):
#     points on the thing and off it, for when the subject mask leaves a piece out or takes in what is not the thing.
#     its colours flattened and grouped into `colours` (k-means in Lab), each group split into its connected pieces,
#     pieces smaller than a speck merged into their neighbours. A region's points are its outline simplified
#     (Ramer–Douglas–Peucker) to at most 48, in the part's units: the thing's box fitted into the part's box [w, h],
#     centred on (0, 0).
#   measure.py '<json: {mode: "check", out, part, sheet?}>'
#     part: the part drawn at rest onto the crop's px (a PNG the crop's size, clear round it), laid on the area's ground;
#     its silhouette is what it covers at least half opaque. Writes the sheet (out/check.png when not given);
#     prints {silhouette, colour, regions: [{n, match, hex}], worst}.
import json, os, sys, tempfile
import cv2
import numpy as np
from vector_trace import subject_mask
import sam_mask

DETAIL = {'fine': .0025, 'medium': .004, 'smooth': .007}
MAX_POINTS = 48


def lab(rgb):
    return cv2.cvtColor(rgb.reshape(-1, 1, 3).astype(np.uint8), cv2.COLOR_RGB2LAB).reshape(-1, 3).astype(np.float32)


def hexof(rgb):
    return '#%02x%02x%02x' % tuple(int(round(v)) for v in rgb)


def measure(req):
    im = cv2.cvtColor(cv2.imread(req['image'], cv2.IMREAD_COLOR), cv2.COLOR_BGR2RGB)
    h0, w0 = im.shape[:2]
    x0, y0, x1, y1 = req.get('area') or [0, 0, 1, 1]
    crop = im[round(y0 * h0):round(y1 * h0), round(x0 * w0):round(x1 * w0)]
    # measured at up to twice its size (about 900 px high): smoother outlines from a small area
    k = max(1.0, min(2.0, 900 / max(1, crop.shape[0])))
    crop = cv2.resize(crop, (round(crop.shape[1] * k), round(crop.shape[0] * k)), interpolation=cv2.INTER_CUBIC)
    ch, cw = crop.shape[:2]
    out = req['out']
    os.makedirs(out, exist_ok=True)
    cv2.imwrite(os.path.join(out, 'crop.png'), cv2.cvtColor(crop, cv2.COLOR_RGB2BGR))
    pts = req.get('points')
    if pts:
        if not sam_mask.available():
            return {'error': 'SAM 2.1 is not installed: its Core ML models go in ~/.local/vtracer/sam2 (huggingface.co/apple/coreml-sam2.1-tiny), coremltools in the vtracer venv.'}
        at = lambda q: [(x * cw, y * ch) for x, y in q]
        mask = sam_mask.sam_mask(crop, at(pts.get('on') or []), at(pts.get('off') or []))
        # its speckles closed and its holes filled: the thing is one solid piece
        mask = cv2.morphologyEx(mask, cv2.MORPH_CLOSE, np.ones((7, 7), np.uint8))
        contours, _ = cv2.findContours(mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
        mask = cv2.drawContours(np.zeros_like(mask), contours, -1, 1, -1)
    else:
        with tempfile.TemporaryDirectory() as tmp:
            m = subject_mask(os.path.join(out, 'crop.png'), os.path.join(tmp, 'mask.png'))
        if m is None:
            return {'error': 'No subject was found in that area: give a box round the thing with a little margin, or points on it.'}
        mask = (np.array(m.resize((cw, ch))) > 127).astype(np.uint8)
    if req.get('mask') != 'all':
        n, lab_, stats, _ = cv2.connectedComponentsWithStats(mask, 8)
        if n > 2:
            mask = (lab_ == 1 + int(np.argmax(stats[1:, cv2.CC_STAT_AREA]))).astype(np.uint8)
    mask = cv2.morphologyEx(mask, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
    total = int(mask.sum())
    if total < 200:
        return {'error': 'The subject found there is a speck: give a box round the thing with a little margin.'}
    # its colours flattened (soft shading kept as bands, noise gone), then grouped
    flat = cv2.pyrMeanShiftFiltering(np.ascontiguousarray(crop), 6, 14)
    on = mask.astype(bool)
    pts = lab(flat[on])
    K = int(req.get('colours') or 14)
    _, groups, centres = cv2.kmeans(pts, K, None, (cv2.TERM_CRITERIA_EPS + cv2.TERM_CRITERIA_MAX_ITER, 30, .5), 3, cv2.KMEANS_PP_CENTERS)
    group = np.full((ch, cw), -1, np.int32)
    group[on] = groups.ravel()
    # each group split into its connected pieces; specks merged into the nearest piece kept
    speck = max(12, int(total * float(req.get('speck', .0012))))
    label = np.zeros((ch, cw), np.int32)
    nxt = 1
    for g in range(K):
        n, pieces, stats, _ = cv2.connectedComponentsWithStats((group == g).astype(np.uint8), 8)
        for p in range(1, n):
            if stats[p, cv2.CC_STAT_AREA] >= speck:
                label[pieces == p] = nxt
                nxt += 1
    kept = label > 0
    if not kept.any():
        return {'error': 'No region was larger than a speck.'}
    lost = on & ~kept
    if lost.any():
        _, near = cv2.distanceTransformWithLabels((~kept).astype(np.uint8), cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL)
        ys, xs = np.nonzero(kept)
        idx = np.zeros(near.max() + 1, np.int32)
        idx[near[ys, xs]] = label[ys, xs]
        label[lost] = idx[near[lost]]
    # the thing's box fitted into the part's box, centred on (0, 0)
    ys, xs = np.nonzero(on)
    bx0, by0, bx1, by1 = xs.min(), ys.min(), xs.max() + 1, ys.max() + 1
    bw, bh = req.get('box') or [bx1 - bx0, by1 - by0]
    s = min(bw / (bx1 - bx0), bh / (by1 - by0))
    cx, cy = (bx0 + bx1) / 2, (by0 + by1) / 2
    own = lambda x, y: [round((x - cx) * s, 1), round((y - cy) * s, 1)]
    eps0 = DETAIL.get(req.get('detail', 'medium'), .004) * float(np.hypot(bx1 - bx0, by1 - by0))
    regions = []
    for r in range(1, label.max() + 1):
        rm = (label == r).astype(np.uint8)
        area = int(rm.sum())
        if not area:
            continue
        contours, tree = cv2.findContours(rm, cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE)
        outer = max((c for i, c in enumerate(contours) if tree[0][i][3] < 0), key=cv2.contourArea)
        eps = eps0
        poly = cv2.approxPolyDP(outer, eps, True)
        while len(poly) > MAX_POINTS:
            eps *= 1.3
            poly = cv2.approxPolyDP(outer, eps, True)
        holes = sum(1 for i, c in enumerate(contours) if tree[0][i][3] >= 0 and cv2.contourArea(c) > speck)
        colour = crop[rm.astype(bool)].mean(axis=0)
        # where to write its number: the point deepest inside it
        dist = cv2.distanceTransform(rm, cv2.DIST_L2, 3)
        iy, ix = np.unravel_index(int(np.argmax(dist)), dist.shape)
        x, y, w, h = cv2.boundingRect(outer)
        regions.append({'hex': hexof(colour), 'share': round(area / total * 100, 1), 'area': area,
                        'box': own(x, y) + own(x + w, y + h), 'points': [own(float(p[0][0]), float(p[0][1])) for p in poly],
                        'holes': holes, 'at': [int(ix), int(iy)], 'depth': float(dist[iy, ix]), 'r': r})
    # biggest first: a writer draws them in this order, each smaller one over the ones before
    regions.sort(key=lambda q: -q['area'])
    relabel = np.zeros(label.max() + 1, np.uint16)
    for i, q in enumerate(regions):
        q['n'] = i + 1
        relabel[q['r']] = i + 1
    label = relabel[label]
    cv2.imwrite(os.path.join(out, 'labels.png'), label)
    units = {'scale': s, 'centre': [float(cx), float(cy)], 'crop': [cw, ch], 'box': [float(bw), float(bh)]}
    sheet(crop, label, regions, units, os.path.join(out, 'map.png'))
    for q in regions:
        del q['r'], q['area']
    data = {'units': units, 'size': [round((bx1 - bx0) * s, 1), round((by1 - by0) * s, 1)], 'regions': regions}
    json.dump(data, open(os.path.join(out, 'measure.json'), 'w'), separators=(',', ':'))
    return {'regions': len(regions), 'size': data['size'], 'units': units}


def grid(img, units, x_off):
    """Lines every 50 of the part's units (labelled every 100) over a panel at x_off."""
    s, (cx, cy), (cw, ch) = units['scale'], units['centre'], units['crop']
    z = img.shape[0] / ch
    for axis in (0, 1):
        lo = int(np.floor(-(cx if axis == 0 else cy) * s / 50)) * 50
        hi = int(np.ceil(((cw if axis == 0 else ch) - (cx if axis == 0 else cy)) * s / 50)) * 50
        for u in range(lo, hi + 1, 50):
            p = ((u / s + (cx if axis == 0 else cy)) * z)
            col = (255, 255, 255) if u == 0 else (190, 190, 190) if u % 100 == 0 else (120, 120, 120)
            if axis == 0:
                cv2.line(img, (x_off + int(p), 0), (x_off + int(p), img.shape[0]), col, 1)
                if u % 100 == 0: cv2.putText(img, str(u), (x_off + int(p) + 2, 12), cv2.FONT_HERSHEY_SIMPLEX, .38, col, 1, cv2.LINE_AA)
            else:
                cv2.line(img, (x_off, int(p)), (x_off + int(cw * z), int(p)), col, 1)
                if u % 100 == 0: cv2.putText(img, str(u), (x_off + 2, int(p) - 2), cv2.FONT_HERSHEY_SIMPLEX, .38, col, 1, cv2.LINE_AA)


def sheet(crop, label, regions, units, path):
    """The area as it is, then its regions in their colours, outlined and numbered, both under the part's units."""
    ch, cw = crop.shape[:2]
    z = min(1.0, 900 / ch)
    W, H = int(cw * z), int(ch * z)
    fill = np.full((label.max() + 1, 3), 34, np.uint8)
    for q in regions:
        fill[q['n']] = [int(q['hex'][i:i + 2], 16) for i in (1, 3, 5)]
    flat = cv2.resize(fill[label], (W, H), interpolation=cv2.INTER_NEAREST)
    edges = cv2.resize(label, (W, H), interpolation=cv2.INTER_NEAREST)
    edge = (np.abs(np.diff(edges.astype(np.int32), axis=0, prepend=edges[:1])) + np.abs(np.diff(edges.astype(np.int32), axis=1, prepend=edges[:, :1]))) > 0
    flat[edge] = (20, 20, 20)
    out = np.full((H, W * 2 + 12, 3), 22, np.uint8)
    out[:, :W] = cv2.resize(crop, (W, H), interpolation=cv2.INTER_AREA)
    out[:, W + 12:] = flat
    grid(out, units, 0)
    grid(out, units, W + 12)
    for q in regions:
        x, y = W + 12 + int(q['at'][0] * z), int(q['at'][1] * z)
        size = .32 if q['depth'] * z < 7 else .42
        for col, th in (((0, 0, 0), 3), ((255, 255, 255), 1)):
            cv2.putText(out, str(q['n']), (x - 5, y + 4), cv2.FONT_HERSHEY_SIMPLEX, size, col, th, cv2.LINE_AA)
    cv2.imwrite(path, cv2.cvtColor(out, cv2.COLOR_RGB2BGR))


def check(req):
    out = req['out']
    crop = cv2.cvtColor(cv2.imread(os.path.join(out, 'crop.png')), cv2.COLOR_BGR2RGB)
    label = cv2.imread(os.path.join(out, 'labels.png'), cv2.IMREAD_UNCHANGED).astype(np.int32)
    data = json.load(open(os.path.join(out, 'measure.json')))
    part = cv2.imread(req['part'], cv2.IMREAD_UNCHANGED)
    if part is None or part.shape[:2] != crop.shape[:2]:
        return {'error': 'The part was not drawn at the crop\'s size.'}
    # what the part covers: its mostly opaque pixels (a soft shadow or glow round it is not the thing), laid on the ground
    a = part[:, :, 3:4].astype(np.float32) / 255
    alpha = a[:, :, 0] > .5
    thing = label > 0
    ground = crop[~thing].mean(axis=0) if (~thing).any() else np.array([200, 200, 200])
    prgb = (cv2.cvtColor(part[:, :, :3], cv2.COLOR_BGR2RGB) * a + ground * (1 - a)).astype(np.uint8)
    both, either = int((thing & alpha).sum()), int((thing | alpha).sum())
    # a pixel matches when the drawing there is near the region's own colour (in Lab)
    want = np.zeros((label.max() + 1, 3), np.float32)
    for q in data['regions']:
        want[q['n']] = lab(np.array([[int(q['hex'][i:i + 2], 16) for i in (1, 3, 5)]], np.uint8))[0]
    got = lab(prgb).reshape(crop.shape)
    near = np.linalg.norm(got - want[label], axis=2) < 16
    ok = thing & alpha & near
    regions = []
    for q in data['regions']:
        rm = label == q['n']
        regions.append({'n': q['n'], 'hex': q['hex'], 'share': q['share'], 'match': round(float(ok[rm].mean()) * 100)})
    colour = round(float(ok.sum()) / max(1, int(thing.sum())) * 100)
    # where it differs: red where the drawing misses a region or has the wrong colour there, blue where it draws off the thing
    grey = cv2.cvtColor(cv2.cvtColor(crop, cv2.COLOR_RGB2GRAY), cv2.COLOR_GRAY2RGB) // 2 + 60
    diff = grey.copy()
    diff[thing & ~ok] = (225, 60, 60)
    diff[alpha & ~thing] = (70, 120, 235)
    drawn = prgb
    ch, cw = crop.shape[:2]
    z = min(1.0, 640 / ch)
    W, H = int(cw * z), int(ch * z)
    panels = [cv2.resize(p, (W, H), interpolation=cv2.INTER_AREA) for p in (crop, drawn, diff)]
    sheetimg = np.full((H, W * 3 + 24, 3), 22, np.uint8)
    for i, p in enumerate(panels):
        sheetimg[:, i * (W + 12):i * (W + 12) + W] = p
        grid(sheetimg, data['units'], i * (W + 12))
    # the worst regions' numbers on the difference
    by = {q['n']: q for q in data['regions']}
    worst = sorted((r for r in regions if r['match'] < 70), key=lambda r: -(100 - r['match']) * r['share'])[:12]
    for r in worst:
        x, y = 2 * (W + 12) + int(by[r['n']]['at'][0] * z), int(by[r['n']]['at'][1] * z)
        for col, th in (((0, 0, 0), 3), ((255, 255, 255), 1)):
            cv2.putText(sheetimg, str(r['n']), (x - 5, y + 4), cv2.FONT_HERSHEY_SIMPLEX, .42, col, th, cv2.LINE_AA)
    cv2.imwrite(req.get('sheet') or os.path.join(out, 'check.png'), cv2.cvtColor(sheetimg, cv2.COLOR_RGB2BGR))
    return {'silhouette': round(both / max(1, either) * 100), 'colour': colour, 'regions': regions, 'worst': [r['n'] for r in worst]}


def main():
    req = json.loads(sys.argv[1])
    got = check(req) if req.get('mode') == 'check' else measure(req)
    print(json.dumps(got))
    if 'error' in got:
        sys.exit(2)


if __name__ == '__main__':
    main()
