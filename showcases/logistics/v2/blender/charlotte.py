"""
The Charlotte cross-dock (CLT-04), Varden Freight v2's first diorama (showcases/logistics/PLAN-v2.md, phase 2; the
creator's concepts-v2/2-charlotte.png): a 300 x 110 m building in white precast, its west quarter offices and storage
under a flat roof, the rest under a glass roof on steel trusses, so the floor shows through (sortation conveyors,
racks of pallets, forklifts); 64 dock doors on its long sides, trailers backed in; the truck courts, a ring road, the
gate, trailer rows, two car parks, pallets staged in the north-west yard. Metres, x east, y north, z up; the site's top
at z 0, the building's centre at the origin.

  Blender -b -P charlotte.py -- <out dir> [preview.png] [--bake]

Writes <out>/charlotte.glb (the static diorama with its light map's UVs, the glass as its own mesh, the hotspots as
empties: docks, sort, gate), <out>/charlotte_light.png and <out>/charlotte.json (the light map's intensity).
"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import kit  # noqa: E402
from kit import Acc  # noqa: E402

args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
OUT = args[0] if args else "/tmp/charlotte"
PREVIEW = next((a for a in args[1:] if a.endswith(".png")), None)
BAKE = "--bake" in args
os.makedirs(OUT, exist_ok=True)
random.seed(4)

kit.reset()
K = kit.palette()
A = Acc("charlotte_vc")          # the many small things: light baked per face corner
L = Acc("charlotte_lm")          # the big surfaces (yard, roads, walls, roofs, floor): a light map
G = Acc("glass")                 # the glass roof: drawn as glass by the page

BX0, BX1, BY0, BY1, WH = -150.0, 150.0, -55.0, 55.0, 16.0   # the building and its wall height
GX0 = -75.0                                                 # where the glass roof starts (east of it)
DOORS = [-58.0 + 6.5 * i for i in range(32)]               # dock doors along each long side (x)

# ---------------------------------------------------------------- the site


def rounded(x0, y0, x1, y1, r, n=8):
    pts = []
    for cx, cy, a0 in ((x1 - r, y0 + r, -90), (x1 - r, y1 - r, 0), (x0 + r, y1 - r, 90), (x0 + r, y0 + r, 180)):
        for k in range(n + 1):
            a = math.radians(a0 + 90 * k / n)
            pts.append((cx + r * math.cos(a), cy + r * math.sin(a)))
    return pts


L.poly(rounded(-248, -184, 248, 156, 24), 1.66, K["site"], z0=-1.6)      # the site: a slab, its top the yard (z 0.06)


def strip(pts, w, m, z=0.06, h=0.04):
    """A band of width w along a polyline (a road, a painted line); each piece a hair higher than the one before, so no
    two tops lie at one height (Cycles shades coplanar faces black)."""
    for i, ((x0, y0), (x1, y1)) in enumerate(zip(pts, pts[1:])):
        n = math.hypot(x1 - x0, y1 - y0)
        L.box((n + w * (1 if i % 2 == 0 else -1) * 0.999, w, h + 0.025 * (i % 2)), ((x0 + x1) / 2, (y0 + y1) / 2, z + 0.0), m, rz=math.atan2(y1 - y0, x1 - x0))


def arc(cx, cy, r, a0, a1, n=12):
    return [(cx + r * math.cos(math.radians(a0 + (a1 - a0) * k / n)), cy + r * math.sin(math.radians(a0 + (a1 - a0) * k / n))) for k in range(n + 1)]


# the truck courts in front of each dock face, a shade darker than the yard
L.box((222, 39, 0.05), (45, -75, 0.06), K["court"])
L.box((222, 39, 0.05), (45, 75, 0.06), K["court"])
for x in DOORS:                                             # the lines between the docks' trailer bays
    for s in (-1, 1):
        A.box((0.25, 17, 0.03), (x + 3.25, s * (BY1 + 8.5), 0.11), K["line"])

# the ring road round the building, and the gate road curving in from the south-east corner
ring = [(-176, -101), (174, -101), (174, 101), (-176, 101), (-176, -101)]
strip(ring, 12, K["road"], z=0.06, h=0.045)
gate = [(206, -182), (206, -158), (196, -132), (174, -112)]
strip(gate, 12, K["road"], z=0.03, h=0.045)
for (x0, y0), (x1, y1) in zip(ring, ring[1:]):              # a dashed centre line
    n = math.hypot(x1 - x0, y1 - y0)
    for k in range(int(n // 9)):
        t = (k * 9 + 2) / n
        A.box((4.5, 0.22, 0.03), (x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, 0.11), K["line"], rz=math.atan2(y1 - y0, x1 - x0))

# the gatehouse: a booth, a canopy over the lanes, barrier arms
A.box((4.5, 3.2, 3.0), (206, -150, 0.06), K["wall"], bevel=0.15)
A.box((4.6, 3.3, 0.9), (206, -150, 1.6), K["window"])
A.box((18, 9, 0.5), (206, -150, 5.2), K["wall"], bevel=0.2)
for s in (-1, 1):
    A.beam((206 + s * 8, -154, 0.1), (206 + s * 8, -154, 5.2), 0.35, K["steel"])
    A.beam((206 + s * 8, -146, 0.1), (206 + s * 8, -146, 5.2), 0.35, K["steel"])
    A.box((0.15, 7.5, 0.15), (206 + s * 3.5, -150 + s * 4.5, 1.1), K["amber"])

# ---------------------------------------------------------------- the building

L.box((BX1 - BX0 - 0.6, BY1 - BY0 - 0.6, 0.1), (0, 0, 0.0), K["floor"])
T = 0.45
for (sx, sy, cx, cy) in ((BX1 - BX0, T, 0, BY0 + T / 2), (BX1 - BX0, T, 0, BY1 - T / 2), (T, BY1 - BY0, BX0 + T / 2, 0), (T, BY1 - BY0, BX1 - T / 2, 0)):
    L.box((sx, sy, WH), (cx, cy, 0.0), K["wall"])
# a reveal near the top, the parapet over it
for (sx, sy, cx, cy) in ((BX1 - BX0 + 0.1, T + 0.12, 0, BY0 + T / 2), (BX1 - BX0 + 0.1, T + 0.12, 0, BY1 - T / 2), (T + 0.12, BY1 - BY0, BX0 + T / 2, 0), (T + 0.12, BY1 - BY0, BX1 - T / 2, 0)):
    L.box((sx, sy, 0.35), (cx, cy, WH - 2.2), K["joint"])
    L.box((sx, sy, 1.0), (cx, cy, WH), K["wall"])
# panel joints down the long walls, every 9 m
for x in range(int(BX0) + 9, int(BX1), 9):
    for y in (BY0 - 0.02, BY1 + 0.02):
        A.box((0.12, 0.1, WH - 2.4), (x, y, 0.2), K["joint"])
# the offices: two ribbons of windows on the west end and the south side's west part, an entrance canopy
for z in (2.2, 6.4):
    A.box((0.12, BY1 - BY0 - 14, 2.3), (BX0 - 0.08, 0, z), K["window"])
    A.box((GX0 - BX0 - 16, 0.12, 2.3), ((BX0 + GX0) / 2 - 2, BY0 - 0.08, z), K["window"])
    for k in range(13):
        A.box((0.16, 0.18, 2.3), (BX0 - 0.1, BY0 + 7 + k * (BY1 - BY0 - 14) / 12, z), K["doorframe"])
A.box((14, 6, 0.4), (BX0 + 22, BY0 - 3.2, 4.6), K["wall"], bevel=0.15)
A.box((7, 0.14, 3.6), (BX0 + 22, BY0 - 0.1, 0.1), K["window"])
# the offices' flat roof, its plant
L.box((GX0 - BX0, BY1 - BY0, 0.4), ((BX0 + GX0) / 2, 0, WH - 0.4), K["roof"])
for i, (x, y) in enumerate(((-135, -30), (-120, -30), (-105, -30), (-135, 25), (-118, 25), (-98, 10))):
    A.box((9, 5.5, 2.2), (x, y, WH), K["hvac"], bevel=0.25, seg=2)
    A.cyl(1.4, 0.5, (x - 2, y, WH + 2.45), K["steeldk"], verts=16)
    A.cyl(1.4, 0.5, (x + 2.2, y, WH + 2.45), K["steeldk"], verts=16)

# the dock doors: a dark door in a white frame, a black seal, a small canopy; bumpers
for x in DOORS:
    for s in (-1, 1):
        y = s * (BY1 + 0.02)
        A.box((3.8, 0.16, 4.1), (x, y, 0.9), K["rubber"])
        A.box((3.0, 0.24, 3.2), (x, y, 1.3), K["door"])
        for k in range(1, 6):
            A.box((3.0, 0.26, 0.04), (x, y, 1.3 + k * 0.53), K["steeldk"])
        A.box((4.3, 1.5, 0.22), (x, s * (BY1 + 0.75), 5.15), K["doorframe"], bevel=0.05)
        for d in (-1, 1):
            A.box((0.35, 0.3, 0.5), (x + d * 1.3, s * (BY1 + 0.15), 0.75), K["rubber"])

# ---------------------------------------------------------------- the glass roof and its trusses

RZ0, RZ1 = WH + 0.35, WH + 4.6          # the glass at the eaves and the ridge
def roof_z(y):
    return RZ1 - (RZ1 - RZ0) * abs(y) / BY1


for side in (-1, 1):
    G.quad([(GX0, 0, RZ1), (BX1, 0, RZ1), (BX1, side * BY1, RZ0), (GX0, side * BY1, RZ0)][::side], K["glass"])
G.quad([(BX1, BY0, RZ0), (BX1, BY1, RZ0), (BX1, 0, RZ1)], K["glass"])
G.quad([(GX0, BY1, RZ0), (GX0, BY0, RZ0), (GX0, 0, RZ1)], K["glass"])

TX = [GX0 + 15 * k for k in range(16)]   # trusses across the building
YS = [-55, -44, -33, -22, -11, 0, 11, 22, 33, 44, 55]
ZB = WH - 0.5
for x in TX:
    for a, b in zip(YS, YS[1:]):
        A.beam((x, a, roof_z(a) - 0.3), (x, b, roof_z(b) - 0.3), 0.32, K["steel"])     # top chord
        A.beam((x, a, ZB), (x, b, ZB), 0.28, K["steel"])                               # bottom chord
        lo, hi = (a, b) if abs(a) > abs(b) else (b, a)
        A.beam((x, lo, ZB), (x, hi, roof_z(hi) - 0.3), 0.18, K["steel"])               # diagonals
    for y in YS[1:-1]:
        A.beam((x, y, ZB), (x, y, roof_z(y) - 0.3), 0.18, K["steel"])                  # verticals
for y in YS:                                                                             # purlins along the roof
    A.beam((GX0, y, roof_z(y) - 0.1), (BX1, y, roof_z(y) - 0.1), 0.22, K["steel"])
for x0, x1 in zip(TX, TX[1:]):                                                           # glazing bars and X braces
    for y in YS[:-1]:
        y2 = y + 11
        A.beam((x0, y + 5.5, roof_z(y + 5.5) - 0.05), (x1, y + 5.5, roof_z(y + 5.5) - 0.05), 0.08, K["steel"])
    if x0 in (TX[0], TX[7], TX[-2]):
        for s in (-1, 1):
            A.beam((x0, s * 2, roof_z(2) - 0.4), (x1, s * 53, roof_z(53) - 0.4), 0.16, K["steel"])
            A.beam((x1, s * 2, roof_z(2) - 0.4), (x0, s * 53, roof_z(53) - 0.4), 0.16, K["steel"])
for x in range(int(GX0) + 5, int(BX1), 5):                                               # glazing bars across
    for s in (-1, 1):
        A.beam((x, 0, RZ1 + 0.02), (x, s * BY1, RZ0 + 0.02), 0.07, K["steel"])

# ---------------------------------------------------------------- the floor under the glass

for y in (-17.5, 17.5, -38, 38):                    # walkway lines
    A.box((BX1 - GX0 - 4, 0.3, 0.03), ((GX0 + BX1) / 2, y, 0.06), K["lane"])
for x in (GX0 + 3, 44):
    A.box((0.3, 76, 0.03), (x, 0, 0.06), K["lane"])

# sortation: a loop of belts on legs, spurs to the doors, boxes riding them
def conveyor(a, b, z=1.1, w=1.1):
    (x0, y0), (x1, y1) = a, b
    L, rz = math.hypot(x1 - x0, y1 - y0), math.atan2(y1 - y0, x1 - x0)
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    A.box((L, w + 0.3, 0.35), (cx, cy, z - 0.35), K["frame"], rz=rz)
    A.box((L, w, 0.06), (cx, cy, z), K["belt"], rz=rz)
    for k in range(int(L // 6) + 1):
        t = k / max(1, int(L // 6))
        A.box((0.15, w + 0.3, z - 0.35), (x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, 0.06), K["frame"], rz=rz)
    for k in range(int(L // 2.4)):
        if random.random() < 0.55:
            t = (k + 0.5) * 2.4 / L
            s = random.uniform(0.45, 0.8)
            A.box((s, s * random.uniform(.7, 1), s * .7), (x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, z + 0.06), K["box"], rz=rz + random.uniform(-.2, .2))


loop = [(-66, -12), (34, -12), (34, 12), (-66, 12), (-66, -12)]
for a, b in zip(loop, loop[1:]):
    conveyor(a, b)
conveyor((-66, -4), (34, -4), z=2.3)
conveyor((-66, 4), (34, 4), z=2.3)
for x in range(-60, 34, 13):                        # spurs out to the doors on both sides
    conveyor((x, -12), (x - 6, -44))
    conveyor((x + 6, 12), (x + 12, 44))
# staging lanes of pallets inside the doors
for x in DOORS[:26]:
    for s in (-1, 1):
        for k in range(random.randint(0, 4)):
            kit.pallet(A, (x + random.uniform(-.4, .4), s * (BY1 - 3.5 - k * 1.5), 0.06), 0, K, h=random.uniform(.8, 1.5), wrap=random.random() < .45)

# racks: rows of blue uprights and orange beams holding pallets, east of the sortation
for r in range(10):
    y = -29 + r * 6.4
    x0, x1 = 50.0, 144.0
    nb = int((x1 - x0) // 2.8)
    for k in range(nb + 1):
        x = x0 + k * 2.8
        for d in (-0.55, 0.55):
            A.box((0.12, 0.12, 8.4), (x, y + d, 0.06), K["rack"])
    for lv in range(4):
        z = 0.06 + lv * 2.05
        for d in (-0.55, 0.55):
            A.box((x1 - x0, 0.1, 0.16), ((x0 + x1) / 2, y + d, z + 1.75 if lv else z + 0.12), K["beamor"])
        for k in range(nb):
            if random.random() < 0.82:
                h = random.uniform(1.0, 1.55)
                A.box((2.45, 1.0, 0.13), (x0 + 1.4 + k * 2.8, y, z + (1.9 if lv else 0.15)), K["wood"])
                A.box((2.35, 0.95, h * 0.95), (x0 + 1.4 + k * 2.8, y, z + (2.03 if lv else 0.28)), K["wrap"] if random.random() < .72 else K["box"], bevel=0.03)
# forklifts about the floor
for (x, y, rz) in ((-40, -26, 0.2), (-10, 27, 3.0), (20, -30, 1.4), (48, -33, 0), (60, 34, 3.1), (100, -34.5, 3.2), (125, 33, 0.1), (-60, 30, 1.6), (85, 0.2, 0)):
    kit.forklift(A, (x, y, 0.06), rz, K)

# ---------------------------------------------------------------- trailers, tractors, cars, pallets, trees

def body():
    r = random.random()
    return K["navy"] if r < 0.42 else K["white"] if r < 0.8 else K["amber"]


# backed in at the docks (rear doors to the wall): about two in three doors, a few still on their tractors
for x in DOORS:
    for s in (-1, 1):
        if random.random() < 0.66:
            b = body()
            kit.rig(A, b, K["navy"] if b is not K["navy"] else K["white"], (x, s * (BY1 + 8.6), 0.06), s * math.pi / 2, K, cab=random.random() < 0.32, stripe=K["amber"] if b is K["white"] and random.random() < .3 else None)
# rows in the yards: the west yard angled, the east yard, the north edge
for col, x in enumerate((-230, -209, -188)):
    for k in range(15):
        if random.random() < 0.88:
            kit.trailer(A, body(), (x, -86 + k * 11.2, 0.06), math.pi - 0.62, K)
for col, x in enumerate((198, 221)):
    for k in range(13):
        if random.random() < 0.82:
            kit.trailer(A, body(), (x, -84 + k * 13.5, 0.06), 0.55, K)
for k in range(20):
    if random.random() < 0.84:
        kit.trailer(A, body(), (-118 + k * 13.0, 128, 0.06), math.pi / 2 + 0.5, K)
# two rigs on the ring road, one backing toward the docks
kit.rig(A, K["white"], K["navy"], (118, -103, 0.06), 0, K)
kit.rig(A, K["amber"], K["navy"], (-40, 103, 0.06), math.pi, K)
kit.rig(A, K["navy"], K["white"], (174, -42, 0.06), -math.pi / 2, K)
kit.rig(A, K["amber"], K["navy"], (40, -88, 0.06), 0.4, K)

# car parks: bays painted, cars in most
def lot(x0, x1, y0, rows, flip=False):
    for r in range(rows):
        y = y0 + r * 15.5
        for side in (-1, 1):
            yy = y + side * 2.9
            n = int((x1 - x0) // 2.8)
            for k in range(n + 1):
                A.box((0.14, 5.2, 0.03), (x0 + k * 2.8, yy, 0.11), K["bay"])
            for k in range(n):
                if random.random() < 0.42:
                    paint = random.choice([K["carw"], K["carw"], K["cars"], K["cars"], K["carg"], K["card"], K["carn"]])
                    kit.car(A, paint, (x0 + 1.4 + k * 2.8, yy, 0.06), math.pi / 2 + (math.pi if side > 0 else 0) + random.uniform(-.04, .04), K, s=1.25)


lot(-226, -60, -168, 4)
lot(28, 176, -168, 4)
# pallets staged in the north-west yard
for i in range(9):
    for j in range(5):
        if random.random() < 0.85:
            for lv in range(random.randint(1, 2)):
                kit.pallet(A, (-232 + i * 7.0 + random.uniform(-.5, .5), 112 + j * 7.5 + random.uniform(-.5, .5), 0.06 + lv * 1.45), random.uniform(-.1, .1), K, h=1.25, wrap=random.random() < .3)
# a few trees at the edges
for (x, y, s) in ((-30, -176, 1.0), (-14, -177, 0.9), (2, -176, 1.1)):
    kit.tree(A, (x, y, 0.06), s, K)

# ---------------------------------------------------------------- finish

import bmesh  # noqa: E402


def no_undersides(o):
    """Faces that look straight down are never seen from above: left out (less to bake, a lighter file)."""
    bm = bmesh.new()
    bm.from_mesh(o.data)
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.normal.z < -0.98], context="FACES")
    bm.to_mesh(o.data)
    bm.free()


small, big, glass = A.done(), L.done(), G.done()
no_undersides(small)
no_undersides(big)
anchors = [kit.anchor("docks", (101.0, BY0 - 1.0, 4.2)), kit.anchor("sort", (-16.0, 0.0, 3.0)), kit.anchor("gate", (206.0, -150.0, 5.6)), kit.anchor("centre", (0.0, 0.0, 0.0))]
kit.daylight(sun_az=148, sun_el=47, strength=4.2, sky=1.1)
print("FACES small", len(small.data.polygons), "big", len(big.data.polygons), "glass", len(glass.data.polygons))

if PREVIEW:
    if "--plan" in args:
        kit.preview(PREVIEW, (0.0, -15.0, 900.0), (0.0, -14.99, 0.0), ortho=520, res=(1200, 800), samples=6)
    else:
        kit.preview(PREVIEW, (-330.0, -380.0, 330.0), (20.0, -20.0, 0.0), lens=42, samples=10)
if BAKE:
    info = kit.bake_lightmap([big], OUT, "charlotte", size=4096, samples=128, blur=1)
    info_v = kit.bake_vertex([small], info["scale"], samples=256)
    kit.export([big, small, glass], os.path.join(OUT, "charlotte.glb"), anchors, extra={"light": info, "vertex": info_v, "units": "metres"}, normals=False)
