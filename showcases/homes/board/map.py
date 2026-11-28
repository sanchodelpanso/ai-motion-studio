"""
Fieldhouse Homes, 03 Move: the region round the factory as a paper map (showcases/homes/PLAN.md), from data already on
this Mac for the Varden board: NOAA's ETOPO 1 arc-minute grid (public domain), the Census Bureau's 1:500k state outlines
(public domain) for the shore, Natural Earth's state lines (public domain). The look's paper and pencil: contours every
100 m (heavier every 500 m), the land lifted a little where it faces the light, water a pale grey-blue under a fine
hatch, state lines dashed, interstates cased in ink, the cities lettered, the factory and the four sites marked, a
north arrow and a scale in miles. The page draws the routes, the convoy and the conflicts over it.

  ~/.local/vtracer/.venv/bin/python showcases/homes/board/map.py      (numpy and Pillow)

Writes scenes/assets/fieldhouse-homes/map/map.jpg and map.json (where the map lies: its latitudes, longitudes, size).
"""
import json
import math
import os
import xml.etree.ElementTree as ET

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..', '..', '..'))
DATA = os.path.join(ROOT, 'showcases', 'logistics', 'v2', 'data')
OUT = os.path.join(ROOT, 'scenes', 'assets', 'fieldhouse-homes', 'map')
LAT = (38.25, 42.55)
LON = (-80.7, -73.45)
LAT0 = 40.4
W = 2800
K = W / ((LON[1] - LON[0]) * math.cos(math.radians(LAT0)))   # px a degree of latitude
H = int(round((LAT[1] - LAT[0]) * K))
SS = 2                                                         # drawn twice as large, filtered down

PAPER = (244, 241, 232)
INK = (58, 53, 48)
PENCIL = (143, 137, 126)
WATER = (232, 233, 228)
HATCH = (196, 199, 194)
TERRA = (155, 74, 51)


def px(lat, lon, s=1):
    return ((lon - LON[0]) * math.cos(math.radians(LAT0)) * K * s, (LAT[1] - lat) * K * s)


def heights():
    path = os.path.join(DATA, 'etopo1_26.0_47.5_-95.0_-59.0.asc')
    with open(path) as f:
        head = [f.readline().split() for _ in range(6)]
        hd = {k.lower(): float(v) for k, v in head}
        grid = np.loadtxt(f, dtype=np.float32)
    n, cs = int(hd['nrows']), hd['cellsize']
    lat_top = hd['yllcenter'] + (n - 1) * cs
    r0, r1 = int((lat_top - LAT[1]) / cs) - 2, int((lat_top - LAT[0]) / cs) + 3
    c0, c1 = int((LON[0] - hd['xllcenter']) / cs) - 2, int((LON[1] - hd['xllcenter']) / cs) + 3
    a = grid[r0:r1, c0:c1]
    # the crop's own extent, so it can be stretched over the map exactly
    la1, la0 = lat_top - r0 * cs, lat_top - (r1 - 1) * cs
    lo0, lo1 = hd['xllcenter'] + c0 * cs, hd['xllcenter'] + (c1 - 1) * cs
    img = Image.fromarray(a, mode='F')
    x0, y0 = px(la1, lo0); x1, y1 = px(la0, lo1)
    big = img.resize((int(round(x1 - x0)), int(round(y1 - y0))), Image.BICUBIC)
    out = np.zeros((H, W), np.float32)
    ox, oy = int(round(-x0)), int(round(-y0))
    b = np.array(big)
    out[:, :] = b[oy:oy + H, ox:ox + W][:H, :W]
    return out


def land_mask():
    path = os.path.join(DATA, 'census', 'cb_2023_us_state_500k.kml')
    ns = '{http://www.opengis.net/kml/2.2}'
    img = Image.new('L', (W * SS, H * SS), 0)
    d = ImageDraw.Draw(img)

    def ring(el):
        return [px(float(t.split(',')[1]), float(t.split(',')[0]), SS) for t in el.text.split()]
    for pg in ET.parse(path).iter(ns + 'Polygon'):
        outer = ring(pg.find(f'{ns}outerBoundaryIs/{ns}LinearRing/{ns}coordinates'))
        if len(outer) < 3 or max(p[0] for p in outer) < 0 or min(p[0] for p in outer) > W * SS or max(p[1] for p in outer) < 0 or min(p[1] for p in outer) > H * SS:
            continue
        d.polygon(outer, fill=255)
        for inner in pg.findall(f'{ns}innerBoundaryIs/{ns}LinearRing/{ns}coordinates'):
            d.polygon(ring(inner), fill=0)
    # Canada's shore of Lake Erie is not in the US outlines: the grid's own land there (north of the lake)
    return img


def box(a, r, axis):
    c = np.cumsum(np.pad(a, [(r + 1, r) if i == axis else (0, 0) for i in range(2)], mode='edge'), axis=axis, dtype=np.float64)
    hi = np.take(c, range(2 * r + 1, c.shape[axis]), axis=axis); lo = np.take(c, range(0, c.shape[axis] - 2 * r - 1), axis=axis)
    return ((hi - lo) / (2 * r + 1)).astype(np.float32)


def blur(a, r):
    """About a gaussian of radius r: three box passes each way."""
    for _ in range(3):
        a = box(box(a, r, 0), r, 1)
    return a


def lines_from(h, step, width):
    """Contour lines as a 0-1 mask: how near each pixel is to a level, in pixels, by the height's own slope."""
    v = h / step
    gy, gx = np.gradient(v)
    g = np.hypot(gx, gy) + 1e-6
    dist = np.abs(v - np.round(v)) / g
    return np.clip(1 - dist / width, 0, 1)


# the roads (approximate, as a drawing needs them): interstates cased in ink, other routes in pencil
ROADS = {
    'I-80': [(41.02, -80.52), (41.13, -79.68), (41.21, -79.38), (41.12, -78.76), (41.05, -78.03), (40.98, -77.78), (41.03, -77.50), (41.08, -77.20), (41.01, -76.85), (41.00, -76.45), (41.00, -75.98), (41.06, -75.78), (41.00, -75.45), (40.99, -75.19), (40.97, -75.13), (40.92, -74.85), (40.89, -74.55), (40.88, -74.17), (40.87, -73.95)],
    'I-81': [(38.25, -79.02), (38.45, -78.87), (38.65, -78.67), (38.99, -78.36), (39.19, -78.16), (39.46, -77.96), (39.64, -77.72), (39.94, -77.66), (40.20, -77.19), (40.32, -76.84), (40.42, -76.50), (40.55, -76.38), (40.96, -75.97), (41.24, -75.85), (41.41, -75.66), (41.97, -75.74), (42.10, -75.91), (42.33, -75.97), (42.55, -76.05)],
    'I-76': [(40.84, -80.52), (40.68, -80.10), (40.43, -79.79), (40.02, -79.08), (40.03, -78.50), (40.00, -78.24), (40.10, -77.72), (40.20, -77.19), (40.20, -76.78), (40.22, -76.30), (40.21, -75.98), (40.10, -75.42), (39.97, -75.20)],
    'I-78': [(40.42, -76.50), (40.55, -76.05), (40.58, -75.50), (40.68, -75.21), (40.65, -74.90), (40.71, -74.20)],
    'I-83': [(40.27, -76.88), (39.96, -76.73), (39.72, -76.68), (39.30, -76.61)],
    'I-95': [(38.25, -77.50), (38.79, -77.15), (39.04, -76.90), (39.28, -76.62), (39.53, -76.18), (39.74, -75.55), (39.95, -75.17), (40.22, -74.76), (40.48, -74.36), (40.73, -74.15), (40.85, -73.94)],
    'I-70': [(40.07, -80.52), (40.17, -80.25), (40.22, -79.61), (40.03, -78.50), (39.70, -78.18), (39.64, -77.72), (39.41, -77.41), (39.30, -76.70)],
    'I-84': [(41.41, -75.66), (41.32, -74.80), (41.38, -74.69), (41.45, -74.42), (41.50, -74.03), (41.48, -73.50)],
    'I-87': [(40.88, -73.90), (41.11, -74.15), (41.52, -74.05), (41.75, -74.09), (41.93, -74.00), (42.08, -73.95), (42.55, -73.80)],
    'I-66': [(38.89, -77.05), (38.80, -77.50), (38.93, -78.19), (39.00, -78.30)],
    'I-88': [(42.10, -75.91), (42.45, -75.06), (42.55, -74.80)],
}
MINOR = {
    'US-15': [(41.30, -77.07), (40.96, -76.88), (40.80, -76.86), (40.29, -76.88), (39.83, -77.23), (39.41, -77.41), (39.12, -77.56)],
    'US-50': [(39.00, -76.70), (38.98, -76.49), (38.99, -76.38), (38.95, -76.25), (38.77, -76.08)],
    'US-522': [(40.60, -77.57), (40.25, -77.75), (39.70, -78.18), (39.19, -78.16)],
    'US-340': [(38.92, -78.19), (38.67, -78.46)],
    'NY-28': [(41.93, -74.00), (42.00, -74.15), (42.08, -74.31), (42.20, -74.60)],
    'PA-940': [(41.06, -75.78), (41.05, -75.60), (41.08, -75.40)],
    'NY-97': [(41.38, -74.69), (41.42, -74.78), (41.61, -75.06), (41.80, -75.20)],
    'US-6': [(41.41, -75.66), (41.58, -75.26), (41.61, -75.06), (41.80, -74.75), (41.98, -74.55)],
    'PA-93': [(40.96, -76.88), (40.85, -76.45), (40.82, -75.98), (40.87, -75.73), (41.00, -75.65)],
    'US-211': [(38.65, -78.67), (38.67, -78.46), (38.68, -78.20)],
    'MD-33': [(38.77, -76.08), (38.785, -76.22)],
}
CITIES = [('Pittsburgh', 40.44, -79.99), ('Harrisburg', 40.27, -76.88), ('Philadelphia', 39.95, -75.16), ('New York', 40.71, -74.01), ('Baltimore', 39.29, -76.61),
          ('Washington', 38.90, -77.04), ('Scranton', 41.41, -75.66), ('Allentown', 40.60, -75.47), ('Binghamton', 42.10, -75.91), ('Williamsport', 41.24, -77.00),
          ('State College', 40.79, -77.86), ('Hagerstown', 39.64, -77.72), ('Winchester', 39.19, -78.16), ('Wilmington', 39.74, -75.55), ('Trenton', 40.22, -74.76),
          ('Kingston', 41.93, -74.00), ('Annapolis', 38.98, -76.49), ('Altoona', 40.52, -78.40), ('Morgantown', 39.63, -79.96), ('Newburgh', 41.50, -74.02)]
STATES = [('PENNSYLVANIA', 40.95, -78.6), ('NEW YORK', 42.32, -76.9), ('MARYLAND', 39.42, -76.95), ('VIRGINIA', 38.62, -77.75), ('WEST VIRGINIA', 39.0, -79.7),
          ('NEW JERSEY', 40.15, -74.55), ('DELAWARE', 39.05, -75.5), ('OHIO', 40.4, -80.55)]
FACTORY = (40.92, -77.05)
SITES = [('Lake Harmony, PA', 41.05, -75.60), ('Phoenicia, NY', 42.08, -74.31), ('Luray, VA', 38.67, -78.46), ('St. Michaels, MD', 38.785, -76.22)]


def font(size, bold=False):
    for p in (('/System/Library/Fonts/Supplemental/Arial Bold.ttf' if bold else '/System/Library/Fonts/Supplemental/Arial.ttf'), '/System/Library/Fonts/Helvetica.ttc'):
        if os.path.exists(p):
            return ImageFont.truetype(p, size)
    return ImageFont.load_default()


def text(d, xy, s, size, fill, bold=False, track=0.12, anchor='l'):
    f = font(size, bold)
    w = sum(d.textlength(ch, font=f) for ch in s) + track * size * max(0, len(s) - 1)
    x, y = xy
    if anchor == 'c':
        x -= w / 2
    elif anchor == 'r':
        x -= w
    for ch in s:
        d.text((x, y), ch, font=f, fill=fill, stroke_width=max(3, size // 9), stroke_fill=PAPER)
        x += d.textlength(ch, font=f) + track * size


def main():
    os.makedirs(OUT, exist_ok=True)
    h = heights()
    land = np.array(land_mask().resize((W, H), Image.LANCZOS), np.float32) / 255
    # the grid's own land where the outlines have none (Ontario's shore of Lake Erie, at the map's top left)
    lat = LAT[1] - (np.arange(H) + .5)[:, None] / K
    land = np.where((lat > 42.25) & (h > 175), 1.0, land)
    hs = blur(h, 5)
    # the land, lifted where it faces the light from the north-west and a shade under where it turns away
    gy, gx = np.gradient(hs)
    shade = np.clip((-gx * .7 + gy * .7) / 18, -1, 1)
    base = np.array(PAPER, np.float32)[None, None, :] * (1 + .035 * shade[..., None])
    rgb = base.copy()
    # contours on the land: every 120 m (light), every 600 m (heavier)
    minor = lines_from(hs, 120, 1.2) * land
    index = lines_from(hs, 600, 1.6) * land
    for m, col, a in ((minor, PENCIL, .32), (index, INK, .36)):
        rgb = rgb * (1 - a * m[..., None]) + np.array(col, np.float32) * (a * m[..., None])
    # water: pale, hatched
    water = 1 - land
    yy, xx = np.mgrid[0:H, 0:W]
    hatch = (((xx + yy) % 9) < 1.4).astype(np.float32)
    wc = np.array(WATER, np.float32) * (1 - hatch[..., None] * .55) + np.array(HATCH, np.float32) * (hatch[..., None] * .55)
    rgb = rgb * (1 - water[..., None]) + wc * water[..., None]
    img = Image.fromarray(np.clip(rgb, 0, 255).astype(np.uint8)).resize((W * SS, H * SS), Image.BICUBIC)
    d = ImageDraw.Draw(img)
    # the shore in ink
    edge = np.array(Image.fromarray((land * 255).astype(np.uint8)).filter(ImageFilter.FIND_EDGES), np.float32) / 255
    shore = Image.fromarray((np.clip(edge * 2.2, 0, 1) * 255).astype(np.uint8)).resize((W * SS, H * SS), Image.BILINEAR)
    img = Image.composite(Image.new('RGB', img.size, (107, 101, 92)), img, shore.point(lambda v: int(v * .8)))
    d = ImageDraw.Draw(img)
    # state lines, dashed in pencil
    gj = json.load(open(os.path.join(DATA, 'states.geojson')))
    for f in gj['features']:
        g = f['geometry']
        for part in (g['coordinates'] if g['type'] == 'MultiLineString' else [g['coordinates']]):
            pts = [px(lat_, lon_, SS) for lon_, lat_ in part]
            acc = 0.0
            for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
                L = math.hypot(x1 - x0, y1 - y0)
                n = max(1, int(L / 4))
                for i in range(n):
                    t0, t1 = i / n, (i + 1) / n
                    if (acc + t0 * L) % 44 < 26:
                        d.line([(x0 + (x1 - x0) * t0, y0 + (y1 - y0) * t0), (x0 + (x1 - x0) * t1, y0 + (y1 - y0) * t1)], fill=PENCIL, width=5)
                acc += L
    for name, la, lo in STATES:
        x, y = px(la, lo, SS); text(d, (x, y), name, 64, (178, 171, 159), track=.42, anchor='c')
    # roads: the routes in pencil, the interstates cased
    for pts in MINOR.values():
        d.line([px(la, lo, SS) for la, lo in pts], fill=PENCIL, width=6, joint='curve')
    for pts in ROADS.values():
        p = [px(la, lo, SS) for la, lo in pts]
        d.line(p, fill=(107, 101, 92), width=16, joint='curve')
        d.line(p, fill=(246, 244, 239), width=7, joint='curve')
    for name, pts in ROADS.items():
        i = len(pts) // 2
        x, y = px(*pts[i], SS)
        # the road's number as a drawing letters it: small, in pencil, on a paper knock-out
        f = font(34, True); w = d.textlength(name, font=f)
        d.rectangle([x - w / 2 - 6, y - 20, x + w / 2 + 6, y + 20], fill=PAPER)
        d.text((x - w / 2, y - 18), name, font=f, fill=(107, 101, 92))
    # cities
    for name, la, lo in CITIES:
        x, y = px(la, lo, SS)
        d.ellipse([x - 10, y - 10, x + 10, y + 10], fill=INK)
        text(d, (x + 20, y - 26), name.upper(), 46, (74, 69, 63), track=.12)
    # the factory and the sites
    x, y = px(*FACTORY, SS)
    d.rectangle([x - 22, y - 22, x + 22, y + 22], fill=TERRA)
    text(d, (x - 40, y - 96), 'FIELDHOUSE WORKS', 54, TERRA, bold=True, track=.16, anchor='r')
    text(d, (x - 40, y - 38), 'MIFFLINBURG, PA', 44, (74, 69, 63), track=.12, anchor='r')
    for name, la, lo in SITES:
        x, y = px(la, lo, SS)
        d.ellipse([x - 20, y - 20, x + 20, y + 20], outline=INK, width=6)
        text(d, (x + 84, y - 26), name.upper(), 48, INK, bold=True, track=.12)
    # a north arrow and a scale in miles, bottom left
    bx, by = 80 * SS, H * SS - 110 * SS
    mi = 50 * 1.609 / 111.32 * K * SS
    d.line([(bx, by), (bx + mi, by)], fill=INK, width=6)
    for i in range(6):
        xx_ = bx + mi * i / 5; d.line([(xx_, by - (22 if i % 5 == 0 else 12)), (xx_, by)], fill=INK, width=5)
    text(d, (bx, by + 16), '0', 40, INK, track=0); text(d, (bx + mi - 70, by + 16), '50 MI', 40, INK, track=.1)
    nx, ny = bx + mi + 110, by - 10
    d.polygon([(nx, ny - 110), (nx - 28, ny), (nx, ny - 24), (nx + 28, ny)], fill=INK)
    text(d, (nx - 14, ny + 10), 'N', 42, INK, bold=True, track=0)
    # the frame
    d.rectangle([2, 2, W * SS - 3, H * SS - 3], outline=(107, 101, 92), width=3)
    img = img.resize((W, H), Image.LANCZOS)
    img.save(os.path.join(OUT, 'map.jpg'), quality=90)
    json.dump({'lat': LAT, 'lon': LON, 'lat0': LAT0, 'size': [W, H], 'k': K}, open(os.path.join(OUT, 'map.json'), 'w'))
    print('map', W, 'x', H, os.path.getsize(os.path.join(OUT, 'map.jpg')) // 1024, 'KB')


main()
