# A setting traced from a frame of a video into vector shapes (vtracer), for a motion graph's background part to draw
# with the kit's vec() (tools/motion/vectors.ts keeps vectors; vector_trace.py traces a thing lifted from its ground):
# what moves or is drawn as a part of its own (the characters, flying props, a title) is taken out first — the
# characters by macOS's subject mask, anything else cut by SAM from a point on it or given as a box — and the hole
# filled from round it (its middle from a coarse fill, its edge from OpenCV's inpainting at full size), then the whole
# frame traced as stacked shapes (a setting never moves, so a lower shape may run on under the ones above it). Where a
# prop flies over the setting during the shot, the setting behind it is taken from the shot's other frames instead.
#   background_trace.py '<json: {image, out, subject?, remove?: [{on: [[x, y]…], off?: […]} | {box: [x0, y0, x1, y1]}…],
#    keep?: [{box}…], frames?, plate?: [{box}…], grow?, detail?, preview?}>'
#     subject: true takes out what the subject mask finds (the characters). Points and boxes are fractions of the frame;
#     keep: boxes the subject mask must leave alone (a prop it takes for a subject). grow: px every cut is widened by
#     (default 7), so outlines and soft edges go with it. frames: a glob of the shot's frames steadied onto image (the
#     camera taken out: video_motion.py shots), and plate: boxes where the setting is taken from them in place of image,
#     at each pixel the frame nearest a smooth fill of the box from round it (the setting showing between passing props).
#     scale: the filled frame traced at this many times its size, smoothed first, its shapes brought back to the frame's
#     px (default 1: larger rounds off the video's compression steps, but merges thin pale edges such as a shelf's into
#     what is round them). detail: fine (default), medium or smooth. preview: a PNG of the frame as filled, to look at.
# Prints {size, paths, removed}; writes out as vector_trace.py does: {size: [w, h], scale: 1, paths: [{d, fill, box, area}]}.
import json, os, re, sys, tempfile
import cv2
import numpy as np
import vtracer

DETAIL = {
    'fine': dict(filter_speckle=4, color_precision=7, layer_difference=12, corner_threshold=60, length_threshold=4.0, splice_threshold=45),
    'medium': dict(filter_speckle=8, color_precision=6, layer_difference=16, corner_threshold=70, length_threshold=5.0, splice_threshold=50),
    'smooth': dict(filter_speckle=14, color_precision=5, layer_difference=24, corner_threshold=80, length_threshold=6.0, splice_threshold=60),
}
NUM = re.compile(r'-?\d*\.?\d+(?:e-?\d+)?')


def removal(img, req, tmp):
    """The mask (uint8, 1 where it goes) of all that is taken out of the frame."""
    h, w = img.shape[:2]
    cut = np.zeros((h, w), np.uint8)
    if req.get('subject'):
        sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
        from vector_trace import subject_mask
        png = os.path.join(tmp, 'frame.png'); cv2.imwrite(png, img)
        m = subject_mask(png, os.path.join(tmp, 'mask.png'))
        if m is not None:
            sub = (np.array(m.resize((w, h))) > 127).astype(np.uint8)
            for k in req.get('keep', []):
                x0, y0, x1, y1 = k['box']; sub[round(y0 * h):round(y1 * h), round(x0 * w):round(x1 * w)] = 0
            cut |= sub
    for r in req.get('remove', []):
        if 'box' in r:
            x0, y0, x1, y1 = r['box']; cut[round(y0 * h):round(y1 * h), round(x0 * w):round(x1 * w)] = 1
        else:
            from sam_mask import sam_mask
            on = [[x * w, y * h] for x, y in r['on']]; off = [[x * w, y * h] for x, y in r.get('off', [])]
            cut |= sam_mask(cv2.cvtColor(img, cv2.COLOR_BGR2RGB), on, off)
    g = int(req.get('grow', 7))
    return cv2.dilate(cut, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * g + 1, 2 * g + 1))) if g > 0 else cut


def plate(img, req):
    """The frame with the plate's boxes taken from what most of the shot's frames show there."""
    import glob
    fs = sorted(glob.glob(req['frames']))
    if not fs or not req.get('plate'): return img
    st = np.stack([cv2.imread(f) for f in fs]).astype(np.int16)
    n, h, w, _ = st.shape
    boxes = np.zeros((h, w), np.uint8)
    for r in req['plate']:
        x0, y0, x1, y1 = r['box']; boxes[round(y0 * h):round(y1 * h), round(x0 * w):round(x1 * w)] = 1
    # what the setting there is likely to be: the frame's surroundings filled in smoothly; at each pixel the frame
    # nearest that (the setting showing between props) is taken, a prop's colour or a passing glow being far from it
    guess = fill(img, boxes).astype(np.int16)
    # (how far each frame is, summed over a neighbourhood, so neighbouring pixels come from the same frame: no confetti)
    near = np.stack([cv2.blur(np.abs(st[i] - guess).sum(-1).astype(np.float32), (11, 11)) for i in range(n)]).argmin(0)
    picked = np.take_along_axis(st, near[None, ..., None].repeat(3, -1), 0)[0].astype(np.uint8)
    out = img.copy(); out[boxes > 0] = picked[boxes > 0]
    return out


def fill(img, mask):
    """The frame with the hole filled from round it: its middle from a fill at a quarter size (smooth over a wide hole),
    its edge band inpainted at full size so the fill meets the picture without a seam."""
    h, w = mask.shape
    if not mask.any(): return img
    small = cv2.resize(img, (w // 4, h // 4), interpolation=cv2.INTER_AREA)
    ms = cv2.dilate(cv2.resize(mask, (w // 4, h // 4), interpolation=cv2.INTER_NEAREST), np.ones((3, 3), np.uint8))
    coarse = cv2.resize(cv2.inpaint(small, ms * 255, 6, cv2.INPAINT_TELEA), (w, h), interpolation=cv2.INTER_CUBIC)
    out = img.copy(); out[mask > 0] = coarse[mask > 0]
    k = np.ones((9, 9), np.uint8)
    band = ((cv2.dilate(mask, k) - cv2.erode(mask, k)) > 0).astype(np.uint8)
    return cv2.inpaint(out, band * 255, 5, cv2.INPAINT_TELEA)


def main():
    req = json.loads(sys.argv[1])
    img = cv2.imread(req['image'])
    if img is None:
        print(json.dumps({'error': f"No picture at {req['image']}."})); sys.exit(2)
    h, w = img.shape[:2]
    with tempfile.TemporaryDirectory() as tmp:
        mask = removal(img, req, tmp)
        clean = fill(plate(img, req) if req.get('frames') else img, mask)
        if req.get('preview'): cv2.imwrite(req['preview'], clean)
        png, svg = os.path.join(tmp, 'clean.png'), os.path.join(tmp, 'out.svg')
        k = float(req.get('scale', 1))
        big = cv2.resize(clean, (round(w * k), round(h * k)), interpolation=cv2.INTER_LANCZOS4) if k != 1 else clean
        # (an edge-keeping blur takes out the compression's blocks and grain, which vtracer would trace as steps and specks)
        cv2.imwrite(png, cv2.bilateralFilter(big, 5, 12, 3) if k != 1 else big)
        vtracer.convert_image_to_svg_py(png, svg, colormode='color', hierarchical='stacked', mode='spline', max_iterations=10, path_precision=1, **DETAIL[req.get('detail', 'fine')])
        text = open(svg).read()
    out = []
    for m in re.finditer(r'<path d="([^"]*)" fill="(#[0-9A-Fa-f]{6})" transform="translate\((-?[\d.]+),(-?[\d.]+)\)"', text):
        d, fill_, tx, ty = m.group(1), m.group(2).lower(), float(m.group(3)), float(m.group(4))
        nums = [float(v) for v in NUM.findall(d)]
        if not nums: continue
        xs, ys = [v + tx for v in nums[0::2]], [v + ty for v in nums[1::2]]
        # every point moved by the path's translate and brought back to the frame's own px
        it = iter(range(10 ** 9))
        d = NUM.sub(lambda v: f"{round((float(v.group(0)) + (tx if next(it) % 2 == 0 else ty)) / k, 1):g}", d)
        box = [round(min(xs) / k, 1), round(min(ys) / k, 1), round(max(xs) / k, 1), round(max(ys) / k, 1)]
        out.append({'d': d.strip(), 'fill': fill_, 'box': box, 'area': round((box[2] - box[0]) * (box[3] - box[1]))})
    json.dump({'size': [w, h], 'scale': 1, 'paths': out}, open(req['out'], 'w'), separators=(',', ':'))
    print(json.dumps({'size': [w, h], 'paths': len(out), 'removed': round(float(mask.mean()), 3), 'bytes': os.path.getsize(req['out'])}))


if __name__ == '__main__':
    main()
