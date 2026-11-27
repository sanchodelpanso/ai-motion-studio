"""
The Varden Freight map's terrain (showcases/logistics/PLAN-v2.md, phase 1): NOAA's ETOPO 2022-era 1 arc-minute grid of
land heights and sea depths (public domain, through NOAA's ERDDAP), shaded once into the textures the network part
drapes over its relief mesh, in the colours measured on the creator's concept (concepts-v2/1-network.png).

  ~/.local/vtracer/.venv/bin/python showcases/logistics/v2/terrain.py      (numpy and Pillow)

Writes to scenes/assets/varden-freight/terrain/:
- land.jpg    the land as it is lit: soft relief light from the north-west, valleys a little darker, contour lines
              every 150 m, state lines; the sea's pixels filled with the nearest land so nothing dark bleeds in
- sea.jpg     the sea: navy, lighter over the shelf, depth contours every 500 m
- height.png  the relief for the mesh, 640 across: R and G a 16-bit height (0 to HMAX m), B the land (255)
- mask.png    the land at 4096 px across (the US coast from the Census outlines), for a crisp shore (the land's alpha and the shore's wall)
- terrain.json where it all lies in the world (km, x east, z south), for the part

The projection: x = (lon - LON0) cos(LAT0) km per degree, z = -(lat - LAT0) km per degree (north is -z); 1 unit = 1 km.
"""
import json
import math
import os
import urllib.request

import numpy as np
from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..', '..', '..'))
OUT = os.path.join(ROOT, 'scenes', 'assets', 'varden-freight', 'terrain')
DATA = os.path.join(HERE, 'data')
LAT = (26.0, 47.5)
LON = (-95.0, -59.0)
LAT0, LON0 = 37.0, -76.0
KM = 111.32                      # km a degree of latitude
HMAX = 2000.0                    # m: the top of the height encoding

# colours measured on the concept (median land #D0D9DE, its lights to #E2E8EB, its shade #BFC8CE; open sea #000D22,
# over the shelf #081E3D)
LAND_LIGHT = np.array([0xE2, 0xE8, 0xEB], np.float32)
LAND_SHADE = np.array([0xA9, 0xB4, 0xBC], np.float32)
CONTOUR = np.array([0xA9, 0xB2, 0xBA], np.float32)
INDEX = np.array([0x96, 0x9E, 0xA4], np.float32)
RIM = np.array([0xDD, 0xE8, 0xEE], np.float32)
BORDER = np.array([0x7A, 0x86, 0x93], np.float32)
SHELF = np.array([0x0E, 0x21, 0x3F], np.float32)
DEEP = np.array([0x00, 0x0D, 0x22], np.float32)
SEA_LINE = np.array([0x24, 0x40, 0x6A], np.float32)


def fetch(url, path):
    if not os.path.exists(path):
        os.makedirs(os.path.dirname(path), exist_ok=True)
        print('fetching', url)
        urllib.request.urlretrieve(url, path)
    return path


def grid():
    q = f'altitude%5B({LAT[0]}):1:({LAT[1]})%5D%5B({LON[0]}):1:({LON[1]})%5D'
    path = fetch(f'https://coastwatch.pfeg.noaa.gov/erddap/griddap/etopo180.esriAscii?{q}', os.path.join(DATA, f'etopo1_{LAT[0]}_{LAT[1]}_{LON[0]}_{LON[1]}.asc'))
    lines = open(path).read().split('\n')
    return np.array([[float(v) for v in l.split()] for l in lines[6:] if l.strip()], dtype=np.float32)   # north row first


def _box(a, r, axis):
    r = max(1, int(r))
    c = np.cumsum(np.pad(a, [(r + 1, r) if i == axis else (0, 0) for i in range(2)], mode='edge'), axis=axis, dtype=np.float64)
    n = a.shape[axis]
    return ((np.take(c, np.arange(2 * r + 1, 2 * r + 1 + n), axis=axis) - np.take(c, np.arange(0, n), axis=axis)) / (2 * r + 1)).astype(np.float32)


def blur(a, r):
    for _ in range(3):
        a = _box(_box(a, r, 0), r, 1)
    return a


def open_(mask, r):
    """A mask opened: shrunk by r px and grown back (box blurs as the min and max), so specks and spits under 2r go."""
    m = mask.astype(np.float32)
    shrunk = (blur(m, r) > .995).astype(np.float32)
    return blur(shrunk, r) > .005


def resize(a, w, h, mode=Image.BICUBIC):
    return np.array(Image.fromarray(a).resize((w, h), mode), dtype=np.float32)


def lines_mask(a, step, width):
    """Anti-aliased contour lines of a field every `step`, about `width` px wide."""
    f = a / step
    d = np.abs(f - np.round(f))
    gy, gx = np.gradient(f)
    g = np.sqrt(gx * gx + gy * gy) + 1e-6
    return np.clip(1 - d / (g * width), 0, 1)


def borders(w, h, extent):
    """State lines (Natural Earth, public domain) drawn 2x and halved, as a 0-1 mask."""
    url = 'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_50m_admin_1_states_provinces_lines.geojson'
    path = fetch(url, os.path.join(DATA, 'states.geojson'))
    gj = json.load(open(path))
    s = 2
    img = Image.new('L', (w * s, h * s), 0)
    d = ImageDraw.Draw(img)
    x0, x1, z0, z1 = extent
    for f in gj['features']:
        if (f['properties'].get('ADM0_A3') or f['properties'].get('adm0_a3')) not in ('USA', 'CAN'):
            continue
        g = f['geometry']
        parts = g['coordinates'] if g['type'] == 'MultiLineString' else [g['coordinates']]
        for part in parts:
            pts = []
            for lon, lat in part:
                x, z = project(lat, lon)
                pts.append(((x - x0) / (x1 - x0) * w * s, (z - z0) / (z1 - z0) * h * s))
            if len(pts) > 1:
                d.line(pts, fill=255, width=3 * s)
    return np.array(img.resize((w, h), Image.LANCZOS), dtype=np.float32) / 255


def us_land(w, h, extent, s=2):
    """The US's land from the Census Bureau's 1:500k state outlines (public domain; data/census/, fetched by hand from
    www2.census.gov/geo/tiger/GENZ2023/kml/cb_2023_us_state_500k.zip): the coast to about 100 m, where the 1 arc-minute
    grid gives about 2 km. 0-1 at w x h, drawn s times larger and filtered down. None when the file is not there."""
    path = os.path.join(DATA, 'census', 'cb_2023_us_state_500k.kml')
    if not os.path.exists(path):
        return None
    import xml.etree.ElementTree as ET
    ns = '{http://www.opengis.net/kml/2.2}'
    img = Image.new('L', (w * s, h * s), 0)
    d = ImageDraw.Draw(img)
    x0, x1, z0, z1 = extent

    def ring(el):
        pts = []
        for t in el.text.split():
            lon, lat = (float(v) for v in t.split(',')[:2])
            x, z = project(lat, lon)
            pts.append(((x - x0) / (x1 - x0) * w * s, (z - z0) / (z1 - z0) * h * s))
        return pts
    for pg in ET.parse(path).iter(ns + 'Polygon'):
        outer = pg.find(f'{ns}outerBoundaryIs/{ns}LinearRing/{ns}coordinates')
        pts = ring(outer)
        if len(pts) < 3 or max(p[0] for p in pts) < 0 or min(p[0] for p in pts) > w * s or max(p[1] for p in pts) < 0 or min(p[1] for p in pts) > h * s:
            continue
        d.polygon(pts, fill=255)
        for inner in pg.findall(f'{ns}innerBoundaryIs/{ns}LinearRing/{ns}coordinates'):
            d.polygon(ring(inner), fill=0)
    return np.array(img.resize((w, h), Image.LANCZOS), dtype=np.float32) / 255


def with_us_coast(land, w, h, extent):
    """The land with the US's Atlantic coast drawn from the Census outlines, where the grid's 2 km cells lose harbours
    and bays (New York's Upper Bay, Boston's, the Chesapeake's rivers): within about 8 km of the grid's shore, south of
    Maine's border with Canada and away from the Great Lakes (whose Canadian shore the outlines do not have)."""
    us = us_land(w, h, extent)
    if us is None:
        print('no Census outlines in data/census: the coast stays the grid\'s')
        return land
    x0, x1, z0, z1 = extent
    zs = z0 + (np.arange(h) + .5) / h * (z1 - z0)
    xs = x0 + (np.arange(w) + .5) / w * (x1 - x0)
    lat = (LAT0 - zs / KM)[:, None]
    lon = (LON0 + xs / (math.cos(math.radians(LAT0)) * KM))[None, :]
    zone = (lat < 44.6) & ~((lon < -76.0) & (lat > 41.4))
    near = blur(land.astype(np.float32), max(2, round(8.0 / ((x1 - x0) / w))))
    coastal = (near > .002) & (near < .998)
    return np.where(zone & coastal, us > .5, land)


def project(lat, lon):
    return (lon - LON0) * math.cos(math.radians(LAT0)) * KM, -(lat - LAT0) * KM


def main():
    os.makedirs(OUT, exist_ok=True)
    h = grid()
    rows, cols = h.shape
    xa, za = project(LAT[1], LON[0])
    xb, zb = project(LAT[0], LON[1])
    extent = (xa, xb, za, zb)               # x from west to east, z from north (negative) to south
    km_px = (xb - xa) / cols
    print('grid', rows, cols, 'extent km', [round(v, 1) for v in extent], 'km a cell', round(km_px, 3))

    # ---- land.jpg: 4096 across ----
    W = 6144
    H = round(W * (zb - za) / (xb - xa))
    hh = resize(h, W, H)
    # the shore: the land smoothed a little before it is cut at 0 m, then opened (shrunk and grown back) so islets and
    # one-pixel spits go and the coast reads as one smooth line
    land = with_us_coast(open_(blur(hh, 2) > 0, 3), W, H, extent)
    cell = (xb - xa) / W * 1000           # m a pixel
    ex = 26.0
    hs_ = blur(hh, 5)                      # the relief smoothed over about two of the grid's cells: no foil grain
    gy, gx = np.gradient(hs_ * ex / cell)
    nx, ny, nz = -gx, gy, np.ones_like(gx)
    n = np.sqrt(nx * nx + ny * ny + nz * nz)
    L = np.array([-0.55, 0.55, 0.63])
    L /= np.linalg.norm(L)
    shade = np.clip((nx * L[0] + ny * L[1] + nz * L[2]) / n, 0, 1)
    sv = np.clip((hs_ - blur(hh, 9)) / 240.0, -1, 1)
    # at about 40% of its full strength: nothing darker than about #C4CCD3 (the concept's relief is that quiet)
    k = np.clip(0.66 + ((shade - L[2]) * 1.8 + sv * 0.26) * 0.42, 0, 1)[..., None]
    col = LAND_SHADE + (LAND_LIGHT - LAND_SHADE) * k
    cl = lines_mask(np.where(land, hs_, 0), 100.0, 1.8) * land
    col = col * (1 - cl[..., None] * 0.55) + CONTOUR * (cl[..., None] * 0.55)
    ci = lines_mask(np.where(land, hs_, 0), 500.0, 2.4) * land
    col = col * (1 - ci[..., None] * 0.7) + INDEX * (ci[..., None] * 0.7)
    bm = borders(W, H, extent) * land
    col = col * (1 - bm[..., None] * 0.75) + BORDER * (bm[..., None] * 0.75)
    # a light rim along the land's edge (the slab's top edge catching the light)
    rim = land & ~(blur(land.astype(np.float32), 2) > .99)
    col = np.where(rim[..., None], RIM, col)
    # the sea's pixels take the nearest land's colour (a few rounds of growing), so filtering never pulls navy in
    fill = col.copy()
    have = land.astype(np.float32)
    for r in (2, 4, 8, 16):
        b = blur(have, r)[..., None] + 1e-6
        grown = np.stack([blur(fill[..., c] * have, r) for c in range(3)], -1) / b
        fill = np.where(have[..., None] > 0, fill, grown)
        have = np.maximum(have, (b[..., 0] > 0.02).astype(np.float32))
    col = np.where(land[..., None], col, np.where(have[..., None] > 0, fill, LAND_LIGHT))
    Image.fromarray(np.clip(col, 0, 255).astype(np.uint8)).save(os.path.join(OUT, 'land.jpg'), quality=88)

    # ---- sea.jpg: 4096 across ----
    Ws, Hs = 4096, round(4096 * H / W)
    hs = resize(h, Ws, Hs)
    land_s = resize(land.astype(np.float32) * 255, Ws, Hs, Image.BILINEAR) > 127.5
    depth = np.clip(-blur(hs, 2), 0, 6000)
    t = np.clip(depth / 3000.0, 0, 1) ** 0.55
    sea = SHELF + (DEEP - SHELF) * t[..., None]
    # fewer, smoother depth contours: every 1000 m on the sea floor smoothed over several cells
    cs = lines_mask(-np.where(~land_s, blur(hs, 6), 0), 1000.0, 1.0) * (~land_s)
    sea = sea * (1 - cs[..., None] * 0.6) + SEA_LINE * (cs[..., None] * 0.6)
    # the raised coast's shadow on the water, to the south-east (the light is from the north-west), fading over ~10 px
    sh = blur(np.roll(np.roll(land_s.astype(np.float32), 3, 0), 3, 1), 4)
    sea = sea * (1 - np.clip(sh, 0, 1)[..., None] * 0.55)
    Image.fromarray(np.clip(sea, 0, 255).astype(np.uint8)).save(os.path.join(OUT, 'sea.jpg'), quality=90)

    # ---- mask.png: the land as a smooth field (its 0.5 line the shore), so the land's edge (an alpha test on the
    # filtered field) and the shore's wall (traced through it) stay smooth curves however close the camera comes ----
    m = (np.clip(blur(land_s.astype(np.float32), 1.5), 0, 1) * 255 + .5).astype(np.uint8)
    Image.fromarray(m).save(os.path.join(OUT, 'mask.png'), optimize=True)

    # ---- height.png: the relief for the mesh, 840 across ----
    Wh, Hh = 640, round(640 * H / W)
    hg = resize(h, Wh, Hh, Image.BILINEAR)
    v = np.clip(hg / HMAX, 0, 1) * 65535
    v = v.astype(np.uint32)
    rgb = np.stack([(v >> 8).astype(np.uint8), (v & 255).astype(np.uint8), ((hg > 0) * 255).astype(np.uint8)], -1)
    Image.fromarray(rgb).save(os.path.join(OUT, 'height.png'), optimize=True)

    json.dump({'extent': [round(v, 3) for v in extent], 'lat': LAT, 'lon': LON, 'lat0': LAT0, 'lon0': LON0, 'km': KM,
               'hmax': HMAX, 'land': [W, H], 'sea': [Ws, Hs], 'height': [Wh, Hh]},
              open(os.path.join(OUT, 'terrain.json'), 'w'), indent=1)
    print('wrote', OUT, 'land', W, H, 'height', Wh, Hh)


if __name__ == '__main__':
    main()
