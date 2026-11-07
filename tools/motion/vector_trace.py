# A thing in a picture traced into vector shapes (vtracer), for a part of a motion graph to draw (tools/motion/vectors.ts).
# The area is cut out of the picture at twice its size, the thing in it lifted from its ground by macOS's subject mask
# (subject_mask.swift, compiled on first use; with no mask, a shape that runs off the area's edge in a colour of that
# edge is taken for ground, and what stands apart from the rest is left out), traced into shapes of colour that meet
# edge to edge (vtracer's cutout: in its stacked layers a lower shape runs on under the parts above it, so a part turned
# about its joint left a ghost of itself behind; layers: "stacked" for a thing that never moves), and moved onto the
# thing's own box, (0, 0) at its top left.
#   vector_trace.py '<json: {image, area: [x0, y0, x1, y1] as fractions, out, detail: "fine" | "medium" | "smooth", layers?}>'
# Prints {size, paths, dropped}; writes out: {size: [w, h], scale, paths: [{d, fill, box: [x0, y0, x1, y1], area}]}.
import json, os, re, shutil, subprocess, sys, tempfile
import vtracer
from PIL import Image

DETAIL = {
    'fine': dict(filter_speckle=4, color_precision=6, layer_difference=16, corner_threshold=60, length_threshold=4.0, splice_threshold=45),
    'medium': dict(filter_speckle=6, color_precision=6, layer_difference=20, corner_threshold=70, length_threshold=5.0, splice_threshold=50),
    'smooth': dict(filter_speckle=10, color_precision=5, layer_difference=28, corner_threshold=80, length_threshold=6.0, splice_threshold=60),
}
NUM = re.compile(r'-?\d*\.?\d+(?:e-?\d+)?')
HOME = os.environ.get('VTRACER_HOME') or os.path.expanduser('~/.local/vtracer')


def subject_mask(png, out):
    """The subject's mask (white where it is) from macOS Vision, or None where there is none."""
    tool = os.path.join(HOME, 'bin', 'subject_mask')
    if not os.path.exists(tool) and shutil.which('swiftc') and sys.platform == 'darwin':
        os.makedirs(os.path.dirname(tool), exist_ok=True)
        subprocess.run(['swiftc', '-O', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'subject_mask.swift'), '-o', tool], capture_output=True)
    if not os.path.exists(tool):
        return None
    done = subprocess.run([tool, png, out], capture_output=True)
    return Image.open(out).convert('L') if done.returncode == 0 and os.path.exists(out) else None


def main():
    req = json.loads(sys.argv[1])
    im = Image.open(req['image']).convert('RGB')
    w0, h0 = im.size
    x0, y0, x1, y1 = req.get('area') or [0, 0, 1, 1]
    crop = im.crop((round(x0 * w0), round(y0 * h0), round(x1 * w0), round(y1 * h0)))
    # traced at twice its size (at most 1400 px high): smoother curves from a small area
    k = max(1.0, min(2.0, 1400 / max(1, crop.height)))
    crop = crop.resize((round(crop.width * k), round(crop.height * k)), Image.LANCZOS)
    cw, ch = crop.size
    with tempfile.TemporaryDirectory() as tmp:
        png, svg, cut = os.path.join(tmp, 'in.png'), os.path.join(tmp, 'out.svg'), os.path.join(tmp, 'cut.png')
        crop.save(png)
        # the subject lifted from its ground: transparent around it, which vtracer leaves out
        mask = subject_mask(png, os.path.join(tmp, 'mask.png'))
        if mask is not None:
            rgba = crop.convert('RGBA')
            rgba.putalpha(mask.resize(crop.size).point(lambda v: 255 if v > 127 else 0))
            rgba.save(cut)
        vtracer.convert_image_to_svg_py(cut if mask is not None else png, svg, colormode='color', hierarchical=req.get('layers', 'cutout'), mode='spline', max_iterations=10, path_precision=2, **DETAIL[req.get('detail', 'medium')])
        text = open(svg).read()
    # the ground's colours: those that cover a fair share of the area's edge
    px, ring = crop.load(), []
    for x in range(0, cw, 2): ring += [px[x, 0], px[x, ch - 1]]
    for y in range(0, ch, 2): ring += [px[0, y], px[cw - 1, y]]
    counts = {}
    for c in ring: q = (c[0] // 16, c[1] // 16, c[2] // 16); counts[q] = counts.get(q, 0) + 1
    ground = [tuple(v * 16 + 8 for v in q) for q, n in counts.items() if n >= len(ring) * .02]
    near_ground = lambda rgb: any(sum((a - b) ** 2 for a, b in zip(rgb, g)) ** .5 < 44 for g in ground)
    paths, dropped, edge = [], 0, max(2.0, 0.01 * max(cw, ch))
    for m in re.finditer(r'<path d="([^"]*)" fill="(#[0-9A-Fa-f]{6})" transform="translate\((-?[\d.]+),(-?[\d.]+)\)"', text):
        d, fill, tx, ty = m.group(1), m.group(2).lower(), float(m.group(3)), float(m.group(4))
        nums = [float(v) for v in NUM.findall(d)]
        xs, ys = [v + tx for v in nums[0::2]], [v + ty for v in nums[1::2]]
        if not xs:
            continue
        box = [min(xs), min(ys), max(xs), max(ys)]
        # the ground: what runs off the area's edge in a colour of that edge, or covers most of the area
        rgb, area = tuple(int(fill[i:i + 2], 16) for i in (1, 3, 5)), (box[2] - box[0]) * (box[3] - box[1])
        touches = box[0] <= edge or box[1] <= edge or box[2] >= cw - edge or box[3] >= ch - edge
        if mask is None and touches and (near_ground(rgb) or area > cw * ch * .6):
            dropped += 1
            continue
        paths.append({'d': d, 'fill': fill, 't': (tx, ty), 'box': box, 'area': area})
    # the thing: the largest group of shapes that touch or overlap one another; what stands apart is left out
    m = 0.01 * max(cw, ch)
    meet = lambda a, b: a[0] - m <= b[2] and b[0] - m <= a[2] and a[1] - m <= b[3] and b[1] - m <= a[3]
    group, groups = [-1] * len(paths), []
    for i in range(len(paths)):
        if group[i] >= 0: continue
        group[i], stack, members = len(groups), [i], []
        while stack:
            j = stack.pop(); members.append(j)
            for k2 in range(len(paths)):
                if group[k2] < 0 and meet(paths[j]['box'], paths[k2]['box']): group[k2] = group[i]; stack.append(k2)
        groups.append(members)
    keep = set(max(groups, key=lambda g: sum(paths[j]['area'] for j in g))) if groups and mask is None else set(range(len(paths)))
    dropped += len(paths) - len(keep)
    paths = [p for j, p in enumerate(paths) if j in keep]
    if not paths:
        print(json.dumps({'error': 'Nothing was left once the ground was taken out: give an area with a margin round the thing.'}))
        sys.exit(2)
    # onto the thing's own box: every point moved by the path's translate, less the box's top left
    bx, by = min(p['box'][0] for p in paths), min(p['box'][1] for p in paths)
    bw, bh = max(p['box'][2] for p in paths) - bx, max(p['box'][3] for p in paths) - by
    out = []
    for p in paths:
        dx, dy = p['t'][0] - bx, p['t'][1] - by
        it = iter(range(10 ** 9))
        d = NUM.sub(lambda v: f"{round(float(v.group(0)) + (dx if next(it) % 2 == 0 else dy), 1):g}", p['d'])
        out.append({'d': d.strip(), 'fill': p['fill'], 'box': [round(p['box'][0] - bx, 1), round(p['box'][1] - by, 1), round(p['box'][2] - bx, 1), round(p['box'][3] - by, 1)], 'area': round(p['area'])})
    json.dump({'size': [round(bw, 1), round(bh, 1)], 'scale': k, 'paths': out}, open(req['out'], 'w'), separators=(',', ':'))
    print(json.dumps({'size': [round(bw, 1), round(bh, 1)], 'paths': len(out), 'dropped': dropped, 'cut': 'subject mask' if mask is not None else 'edge colours'}))


if __name__ == '__main__':
    main()
