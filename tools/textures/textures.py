"""
Surfaces for 3D parts, kept in the interior material library (tools/interior/paths.py: materials/<id>/, colour, normal,
roughness maps and material.json, the format fetch.py writes), so Blender (lookdev, the model trip) and the app read
them alike.

  material  a surface that repeats (desk wood, cardboard, paper): a real CC0 scan first (Poly Haven, ambientCG), its
            normal and roughness measured; only when none fits, a tileable one generated on this Mac (Qwen-Image 2.1
            Turbo through mflux), made seamless, its normal and roughness derived from its picture.
  print     one surface that does not repeat (a letter, an envelope, a label, a stamp): generated whole at its own
            proportions, laid on a base material whose normal and roughness it borrows (paper under ink).
  search    the CC0 scans that answer a want, best first, for picking one by hand.
A want names the stuff, not the thing made of it: "worn cardboard", not "archive box" (a rare word like box finds a
metal sheet called box profile).

  python textures.py '<json: {kind: "search", want, limit?}>'
  python textures.py '<json: {kind: "material", id, want, from?: "acg:Cardboard004" | "ph:wood_table_001", generate?, res?, tile_mm?, rough?: [lo, hi]}>'
  python textures.py '<json: {kind: "print", id, prompt, size_mm: [w, h], base?, seed?}>'
Prints one JSON line: what was made (or found), and where.
"""
import json, os, re, subprocess, sys, tempfile, urllib.parse
import numpy as np
import cv2
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(os.path.dirname(HERE), 'interior'))
from paths import MATERIALS  # noqa: E402
import fetch  # noqa: E402

MFLUX = os.environ.get('MFLUX_QWEN', os.path.expanduser('~/.local/imagegen/.venv/bin/mflux-generate-qwen-2.1'))
MODEL = os.environ.get('TEXTURE_MODEL', 'Qwen/Qwen-Image-2.1-Turbo')
ID = re.compile(r'^[a-z0-9][a-z0-9_-]{0,63}$')
STOP = {'a', 'an', 'the', 'of', 'old', 'with', 'and', 'for', 'surface', 'texture', 'material'}


def words(s):
    return [w for w in re.findall(r'[a-z]+', s.lower()) if w not in STOP and len(w) > 2]


def hits(w, tokens):
    """A want's word among an asset's words: the same, or the same with an ending (box, boxes; wood, wooden)."""
    return any(t == w or (t.startswith(w) and len(t) - len(w) <= 3) for t in tokens)


def search(want, limit=8):
    """
    CC0 scans for a want, best first: each of its words counts by how rare it is among the scans (cardboard far more
    than worn), and `fits` says the best one holds most of what the want names.
    """
    want_w = list(dict.fromkeys(words(want)))
    pool = {}
    try:
        ph = json.loads(fetch.get('https://api.polyhaven.com/assets?t=textures'))
        for k, v in ph.items():
            pool[f'ph:{k}'] = {'name': v.get('name', k), 'tags': v.get('tags', [])[:8], 'preview': f'https://cdn.polyhaven.com/asset_img/thumbs/{k}.png?width=256',
                               'tokens': set(re.findall(r'[a-z]+', ' '.join([k, v.get('name', ''), *v.get('tags', []), *v.get('categories', [])]).lower()))}
    except Exception as e:  # a site down leaves the other
        print(f'polyhaven: {e}', file=sys.stderr)
    try:
        for q in want_w or [want]:
            acg = json.loads(fetch.get('https://ambientcg.com/api/v2/full_json?' + urllib.parse.urlencode({'type': 'Material', 'q': q, 'limit': 30, 'sort': 'Popular', 'include': 'tagData,imageData'})))
            for a in acg.get('foundAssets', []):
                pool.setdefault(f"acg:{a['assetId']}", {'name': a.get('displayName', a['assetId']), 'tags': a.get('tags', [])[:8], 'preview': (a.get('previewImage') or {}).get('256-PNG', ''),
                                                       'tokens': set(re.findall(r'[a-z]+', ' '.join([a['assetId'], a.get('displayName', ''), *a.get('tags', [])]).lower()))})
    except Exception as e:
        print(f'ambientcg: {e}', file=sys.stderr)
    import math
    count = {w: sum(1 for p in pool.values() if hits(w, p['tokens'])) for w in want_w}
    weight = {w: 1 / math.log(2 + c) for w, c in count.items() if c}
    total = sum(weight.values()) or 1
    found = []
    for k, p in pool.items():
        s = sum(weight[w] for w in weight if hits(w, p['tokens']))
        if s:
            found.append({'from': k, 'name': p['name'], 'tags': p['tags'], 'score': round(s / total, 3), 'preview': p['preview']})
    found.sort(key=lambda f: -f['score'])
    return found[:limit]


def generate(prompt, w, h, seed, out):
    """One picture from the model on this Mac, w × h (multiples of 16)."""
    w, h = max(256, round(w / 16) * 16), max(256, round(h / 16) * 16)
    env = {**os.environ, 'HF_HUB_OFFLINE': '1'}
    done = subprocess.run([MFLUX, '--model', MODEL, '--quantize', '8', '--steps', '8', '--width', str(w), '--height', str(h),
                           '--seed', str(seed), '--prompt', prompt, '--output', out], capture_output=True, text=True, env=env, timeout=900)
    if done.returncode != 0 or not os.path.exists(out):
        raise RuntimeError(f'the image model failed: {(done.stderr or done.stdout).strip().splitlines()[-1:]}')
    return np.asarray(Image.open(out).convert('RGB'))


def seamless(img):
    """Tiling without a seam: each axis crossfaded with itself shifted half a tile, the seams kept where the other is whole."""
    out = img.astype(np.float32)
    for axis in (1, 0):
        n = out.shape[axis]
        t = np.arange(n, dtype=np.float32)
        m = np.clip(np.minimum(t, n - 1 - t) / (n * .25), 0, 1)
        m = m * m * (3 - 2 * m)
        m = m[None, :, None] if axis == 1 else m[:, None, None]
        out = out * m + np.roll(out, n // 2, axis=axis) * (1 - m)
    return np.clip(out, 0, 255).astype(np.uint8)


def derive(rgb, rough=(.55, .9), strength=2.5):
    """Normal (OpenGL) and roughness read off a picture: its fine light and dark taken as height."""
    lum = cv2.cvtColor(rgb, cv2.COLOR_RGB2GRAY).astype(np.float32) / 255
    s = max(2, rgb.shape[1] / 96)
    # filtered on the picture wrapped round itself (OpenCV's filters take no wrapping border), so the maps tile too
    pad = int(3 * s) + 4
    big = np.pad(lum, pad, mode='wrap')
    height = big - cv2.GaussianBlur(big, (0, 0), s)
    height = cv2.GaussianBlur(height, (0, 0), .8)
    gx = cv2.Sobel(height, cv2.CV_32F, 1, 0, ksize=3)[pad:-pad, pad:-pad] * strength
    gy = cv2.Sobel(height, cv2.CV_32F, 0, 1, ksize=3)[pad:-pad, pad:-pad] * strength
    height = height[pad:-pad, pad:-pad]
    n = np.dstack([-gx, gy, np.ones_like(gx)])
    n /= np.linalg.norm(n, axis=2, keepdims=True)
    normal = ((n * .5 + .5) * 255).astype(np.uint8)
    d = (height - height.min()) / max(float(np.ptp(height)), 1e-6)
    roughness = ((rough[0] + (rough[1] - rough[0]) * (1 - d)) * 255).astype(np.uint8)
    return normal, roughness


def material(r):
    out = os.path.join(MATERIALS, r['id'])
    picked = r.get('from')
    if not picked and not r.get('generate'):
        best = search(r['want'], 6)
        if best and best[0]['score'] >= .6:
            picked = best[0]['from']
    if picked:
        site, asset = picked.split(':', 1)
        res = r.get('res', '2k')
        got, meta = (fetch.polyhaven if site == 'ph' else fetch.ambientcg)(asset, res)
        # fetch writes materials/<asset>/: kept there, and the id given points at it
        json.dump({**meta, 'made': 'scan', 'want': r['want']}, open(os.path.join(got, 'material.json'), 'w'), indent=2)
        if r['id'] != asset:
            os.makedirs(out, exist_ok=True)
            json.dump({'alias': asset, 'want': r['want']}, open(os.path.join(out, 'material.json'), 'w'), indent=2)
        return {'id': r['id'], 'made': 'scan', 'from': picked, 'dir': got, 'maps': sorted(meta['maps'])}
    os.makedirs(out, exist_ok=True)
    prompt = (f"seamless tileable texture, {r['want']}, flat top-down scan of the surface filling the entire frame edge to "
              "edge, even soft diffuse light, no shadows, no perspective, no border, no objects, photographic detail")
    raw = os.path.join(out, 'generated.png')
    rgb = generate(prompt, 1024, 1024, int(r.get('seed', 7)), raw)
    rgb = seamless(rgb)
    normal, roughness = derive(rgb, tuple(r.get('rough', (.55, .9))))
    Image.fromarray(rgb).save(os.path.join(out, 'color.png'))
    Image.fromarray(normal).save(os.path.join(out, 'normal.png'))
    Image.fromarray(roughness).save(os.path.join(out, 'roughness.png'))
    meta = {'source': f'generated on this Mac ({MODEL})', 'license': 'own', 'name': r['want'], 'made': 'generated', 'prompt': prompt,
            'tile_mm': r.get('tile_mm', [300, 300]), 'res': '1k', 'maps': {'color': 'color.png', 'normal': 'normal.png', 'roughness': 'roughness.png'}}
    json.dump(meta, open(os.path.join(out, 'material.json'), 'w'), indent=2)
    return {'id': r['id'], 'made': 'generated', 'dir': out, 'maps': sorted(meta['maps'])}


def print_surface(r):
    """One surface at its own proportions (the long side 1024 px), on a base material's relief."""
    w_mm, h_mm = r['size_mm']
    k = 1024 / max(w_mm, h_mm)
    out = os.path.join(MATERIALS, r['id'])
    os.makedirs(out, exist_ok=True)
    prompt = (f"{r['prompt']}. Flat top-down scan of the whole object filling the entire frame edge to edge, even soft light, "
              "no shadows, no perspective, no background, no border around it")
    with tempfile.TemporaryDirectory() as tmp:
        rgb = generate(prompt, w_mm * k, h_mm * k, int(r.get('seed', 3)), os.path.join(tmp, 'g.png'))
    Image.fromarray(rgb).save(os.path.join(out, 'color.png'))
    meta = {'source': f'generated on this Mac ({MODEL})', 'license': 'own', 'name': r['prompt'][:80], 'made': 'print', 'prompt': prompt,
            'size_mm': [w_mm, h_mm], 'maps': {'color': 'color.png'}, **({'base': r['base']} if r.get('base') else {})}
    json.dump(meta, open(os.path.join(out, 'material.json'), 'w'), indent=2)
    return {'id': r['id'], 'made': 'print', 'dir': out, 'size': [int(rgb.shape[1]), int(rgb.shape[0])], **({'base': r['base']} if r.get('base') else {})}


def main():
    r = json.loads(sys.argv[1])
    kind = r.get('kind')
    if kind == 'search':
        return {'found': search(r['want'], int(r.get('limit', 8)))}
    if not ID.match(r.get('id', '')):
        raise ValueError('id: lowercase letters, digits, - and _ ("berlin-envelope")')
    if kind == 'material':
        return material(r)
    if kind == 'print':
        return print_surface(r)
    raise ValueError('kind is search, material or print')


if __name__ == '__main__':
    try:
        print(json.dumps(main()))
    except Exception as e:
        print(json.dumps({'error': str(e)}))
        sys.exit(1)
