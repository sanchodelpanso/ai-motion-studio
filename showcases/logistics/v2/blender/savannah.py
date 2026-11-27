"""
The Savannah port hub (SAV-02), Varden Freight v2's second diorama (showcases/logistics/PLAN-v2.md, phase 6), in the
Charlotte diorama's system (charlotte.py): the river along the north, the quay with four ship-to-shore cranes over a
berthed container ship, the container yard in blocks with rubber-tyred gantries, chassis rigs in its lanes, the truck
gate under its canopy, the rail spur with double-stack cars, the terminal office and its car park. Metres, x east,
y north, z up; the site's yard at z 0.06, its middle at the origin.

  Blender -b -P savannah.py -- <out dir> [preview.png] [--bake]
"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bmesh  # noqa: E402
import bpy  # noqa: E402
from mathutils import Matrix, Vector  # noqa: E402

import kit  # noqa: E402
from kit import Acc  # noqa: E402

args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
OUT = args[0] if args else "/tmp/savannah"
PREVIEW = next((a for a in args[1:] if a.endswith(".png")), None)
BAKE = "--bake" in args
os.makedirs(OUT, exist_ok=True)
random.seed(21)
kit.reset()
K = kit.palette()
P = kit.mat
K.update({
    "water": P("water", "#1A2A45", rough=0.2), "quay": P("quay", "#D9DEE3", rough=0.85), "rail": P("rail", "#5A6370", rough=0.5, metal=0.5),
    "crane": P("crane", "#E9EDF1", rough=0.45, metal=0.2), "craneaccent": P("craneaccent", "#2E3C55", rough=0.45), "hull": P("hull", "#27303D", rough=0.5),
    "hullw": P("hullw", "#E4E8EC", rough=0.5), "rtg": P("rtg", "#EEF0F2", rough=0.45), "canopy": P("canopy", "#F1F3F5", rough=0.5),
})
CONT = [K["cont_a"], K["cont_b"], K["cont_c"], K["cont_d"], K["cont_e"], K["cont_a"], K["cont_c"], K["navy"], K["amber"]]
A = Acc("savannah_vc")
L = Acc("savannah_lm")


def rounded(x0, y0, x1, y1, r, n=8):
    pts = []
    for cx, cy, a0 in ((x1 - r, y0 + r, -90), (x1 - r, y1 - r, 0), (x0 + r, y1 - r, 90), (x0 + r, y0 + r, 180)):
        for k in range(n + 1):
            a = math.radians(a0 + 90 * k / n)
            pts.append((cx + r * math.cos(a), cy + r * math.sin(a)))
    return pts


# the site, the quay apron, the river beside it
L.poly(rounded(-262, -196, 262, 152, 22), 1.66, K["site"], z0=-1.6)
L.box((524, 46, 0.06), (0, 128, 0.06), K["quay"])
L.box((560, 190, 0.4), (0, 248, -1.6), K["water"])
for y in (114, 141):                                             # the cranes' rails
    A.box((500, 0.5, 0.05), (0, y, 0.12), K["rail"])

# ---- the ship at the berth, its stacks; four cranes over it
def ship(cx, cy):
    Lh, B = 290.0, 42.0
    M = Matrix.Translation(Vector((cx, cy, -1.6)))
    prof = [(-Lh / 2, 2), (-Lh / 2 + 8, 0), (Lh / 2 - 26, 0), (Lh / 2, 4), (Lh / 2 + 2, 14), (-Lh / 2, 14)]
    A.prism(prof, B, K["hull"], bevel=1.2, M=M @ Matrix.Rotation(0, 4, "Z"))
    A.prism([(-Lh / 2, 11.6), (Lh / 2 + 2, 11.6), (Lh / 2 + 2, 14.2), (-Lh / 2, 14.2)], B + 0.3, K["hullw"], M=M)
    A.box((20, B - 6, 24), (cx - Lh / 2 + 22, cy, 12.4), K["white"], bevel=0.5)
    A.box((24, B + 4, 2.5), (cx - Lh / 2 + 22, cy, 36.4), K["white"])
    for bay in range(17):
        x = cx - Lh / 2 + 46 + bay * 13.2
        if x > cx + Lh / 2 - 22:
            break
        for row in range(7):
            h = random.randint(2, 6)
            A.box((12.2, 2.44 * 2.3, 2.6 * h), (x, cy - B / 2 + 5 + row * 5.6, 12.4), random.choice(CONT))


def sts_crane(x, y):
    """A ship-to-shore crane on the quay's rails, its boom out over the water (toward +y)."""
    for dx in (-8, 8):
        for yy in (y - 13.5, y + 13.5):
            A.box((2.0, 2.0, 44), (x + dx, yy, 0.06), K["crane"])
        A.beam((x + dx, y - 13.5, 30), (x + dx, y + 13.5, 30), 1.5, K["crane"])
        A.beam((x + dx, y - 13.5, 44), (x + dx, y + 13.5, 44), 2.0, K["crane"])
    for yy in (y - 13.5, y + 13.5):
        A.beam((x - 8, yy, 44), (x + 8, yy, 44), 1.8, K["crane"])
    A.box((9, 92, 3.2), (x, y + 24, 45), K["crane"])
    A.box((11, 14, 7), (x, y - 20, 48.2), K["craneaccent"], bevel=0.4)
    for dx in (-4, 4):
        A.beam((x + dx, y - 13, 48), (x + dx, y - 4, 70), 1.0, K["crane"])
        A.beam((x + dx, y - 4, 70), (x + dx, y + 62, 48.5), 0.6, K["craneaccent"])
        A.beam((x + dx, y - 4, 70), (x + dx, y - 26, 48.5), 0.6, K["craneaccent"])
    A.box((5, 6, 3), (x, y + 30, 41.5), K["craneaccent"])
    A.box((12.2, 2.44, 2.6), (x, y + 30, 33), random.choice(CONT))   # a box on its way up


ship(10, 178)
for x in (-105, -35, 35, 105):
    sts_crane(x, 127)

# ---- the container yard: blocks of stacks, gantries straddling some rows
def block(x0, y0, bays, rows):
    for b in range(bays):
        for r in range(rows):
            h = random.choice([0, 1, 2, 2, 3, 3, 4, 4, 5]) if random.random() < 0.93 else 0
            for lv in range(h):
                A.box((12.0, 2.4, 2.55), (x0 + b * 12.6, y0 + r * 2.7, 0.06 + lv * 2.6), random.choice(CONT))


def rtg(x, y0, span):
    for yy in (y0 - 1.6, y0 + span + 1.6):
        for dx in (-5.5, 5.5):
            A.box((1.2, 1.2, 18), (x + dx, yy, 0.06), K["rtg"])
        A.box((2.0, 2.0, 0.8), (x - 5.5, yy, 0.06), K["chassis"])
        A.box((2.0, 2.0, 0.8), (x + 5.5, yy, 0.06), K["chassis"])
    for dx in (-5.5, 5.5):
        A.beam((x + dx, y0 - 1.6, 18), (x + dx, y0 + span + 1.6, 18), 1.4, K["rtg"])
    A.box((4, 4, 2.6), (x, y0 + span * 0.7, 18.5), K["craneaccent"], bevel=0.2)


for bx in (-238, -118, 2, 122):
    for by in (-92, -10):
        block(bx, by, 9, 6)
        if random.random() < 0.7:
            rtg(bx + random.randint(1, 7) * 12.6, by, 6 * 2.7)
# the lanes: chassis rigs waiting and moving
def box_rig(x, y, rz, cont):
    M = Matrix.Translation(Vector((x, y, 0.06))) @ Matrix.Rotation(rz, 4, "Z")
    A.box((13.0, 1.1, 0.3), M @ Vector((0, 0, 1.0)), K["chassis"], rz=rz)
    A.box((12.2, 2.44, 2.59), M @ Vector((0, 0, 1.3)), cont, rz=rz, bevel=0.04)
    kit.wheels(A, M, [4.6, 5.9], 1.9, 0.5, 0.55, K)
    kit.tractor(A, K["navy"] if random.random() < .6 else K["white"], M @ Vector((-6.9, 0, 0)), rz + math.pi, K)


for x in range(-230, 240, 34):
    if random.random() < 0.55:
        box_rig(x, 48 + random.choice([0, 5]), 0 if random.random() < .5 else math.pi, random.choice(CONT))
    if random.random() < 0.4:
        box_rig(x + 12, -34, math.pi, random.choice(CONT))
for k in range(9):                                                   # in the queue for the gate
    box_rig(-150 + k * 20, -128, 0, random.choice(CONT))

# ---- the gate: a long canopy over its lanes, booths, barrier arms
L.box((300, 64, 0.05), (0, -158, 0.06), K["court"])
for k in range(11):
    x = -125 + k * 25
    A.box((2.4, 5, 2.8), (x, -158, 0.11), K["wall"], bevel=0.12)
    A.box((2.5, 5.1, 0.8), (x, -158, 1.6), K["window"])
    A.box((0.15, 9, 0.15), (x + 4, -152, 1.1), K["amber"])
    for yy in (-170, -146):
        A.beam((x, yy, 0.1), (x, yy, 8.0), 0.6, K["steel"])
A.box((280, 32, 0.6), (0, -158, 8.0), K["canopy"], bevel=0.25)
for k in range(10):
    kit.rig(A, random.choice(CONT[:5]), K["navy"], (-112 + k * 25, -176, 0.06), math.pi / 2, K) if random.random() < 0.6 else None

# ---- rail: two tracks down the east side, a double-stack train
for x in (236, 244):
    A.box((0.4, 300, 0.12), (x - 0.75, -20, 0.11), K["rail"])
    A.box((0.4, 300, 0.12), (x + 0.75, -20, 0.11), K["rail"])
for k in range(14):
    y = -160 + k * 21
    A.box((2.7, 19.5, 1.0), (236, y, 0.5), K["chassis"])
    A.box((2.44, 12.2, 2.59), (236, y, 1.0), random.choice(CONT))
    A.box((2.44, 12.2, 2.59), (236, y, 3.6), random.choice(CONT))

# ---- the terminal office, its car park; trees
A.box((60, 28, 9), (-205, -150, 0.06), K["white"], bevel=0.3)
for z in (2.0, 5.6):
    A.box((60.2, 28.2, 1.8), (-205, -150, z), K["window"])
for r in range(3):
    for k in range(14):
        if random.random() < 0.7:
            kit.car(A, random.choice([K["carw"], K["cars"], K["carg"], K["card"], K["carn"]]), (-236 + k * 2.8, -122 + r * 7.5 + (0 if r % 2 else 0), 0.06), math.pi / 2, K)
for (x, y, s) in ((-250, -180, 1.0), (-170, -186, 0.9), (-140, -186, 1.1), (250, -180, 1.0), (250, -120, 0.9)):
    kit.tree(A, (x, y, 0.06), s, K)

# ---------------------------------------------------------------- finish (as charlotte.py)

def no_undersides(o):
    b = bmesh.new()
    b.from_mesh(o.data)
    bmesh.ops.delete(b, geom=[f for f in b.faces if f.normal.z < -0.98], context="FACES")
    b.to_mesh(o.data)
    b.free()


small, big = A.done(), L.done()
no_undersides(small)
no_undersides(big)
anchors = [kit.anchor("cranes", (35.0, 140.0, 46.0)), kit.anchor("gate", (25.0, -158.0, 9.0)), kit.anchor("yard", (-55.0, 0.0, 14.0)), kit.anchor("rail", (240.0, 40.0, 7.0))]
kit.daylight(sun_az=148, sun_el=47, strength=4.2, sky=1.1)
print("FACES small", len(small.data.polygons), "big", len(big.data.polygons))
if PREVIEW:
    kit.preview(PREVIEW, (-330.0, -380.0, 330.0), (10.0, 0.0, 0.0), lens=40, samples=10)
if BAKE:
    info = kit.bake_lightmap([big], OUT, "savannah", size=2048, samples=128, blur=1)
    info_v = kit.bake_vertex([small], info["scale"], samples=256)
    kit.export([big, small], os.path.join(OUT, "savannah.glb"), anchors, extra={"light": info, "vertex": info_v, "units": "metres"}, normals=False)
