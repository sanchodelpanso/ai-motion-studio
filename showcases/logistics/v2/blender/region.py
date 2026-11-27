"""
Varden Freight v2's region pieces (showcases/logistics/PLAN-v2.md, phase 4; the creator's concepts-v2/4-offices.png): the
toy-scale things that stand round New York harbour in the Offices view, each an object of its own at the origin, in
metres (x east, y north, z up), for the page to place on the map (x200: a 300 m tower stands 60 km tall over the coast):

- tower_a, tower_b, tower_c: glass towers, mullioned, set back near their tops;
- hq: Varden's Newark headquarters, a white office block round a glass atrium, the control tower beside it;
- warehouse, shed: white distribution buildings with dock doors;
- crane: a ship-to-shore gantry crane, its boom raised;
- ship: a container ship, its stacks in muted colours.

Their occlusion is baked at their corners; the page lights them live, as the map's other models.

  Blender -b -P region.py -- <out dir> [preview.png] [--bake]
"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402

import kit  # noqa: E402
from kit import Acc  # noqa: E402

args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
OUT = args[0] if args else "/tmp/region"
PREVIEW = next((a for a in args[1:] if a.endswith(".png")), None)
BAKE = "--bake" in args
os.makedirs(OUT, exist_ok=True)
random.seed(11)
kit.reset()
P = kit.mat
K = {
    "white": P("white", "#EEF1F4", rough=0.5), "wall": P("wall", "#E6EAEE", rough=0.6), "roof": P("roof", "#D9DEE3", rough=0.7),
    "tglass": P("tglass", "#8FA6BC", rough=0.08, metal=0.35), "tglass2": P("tglass2", "#A9BCCD", rough=0.08, metal=0.35), "mull": P("mull", "#DDE3E9", rough=0.3, metal=0.5),
    "door": P("door", "#4A5566", rough=0.5), "steel": P("steel", "#E9EDF1", rough=0.4, metal=0.3), "steeldk": P("steeldk", "#5E6875", rough=0.4, metal=0.3),
    "hull": P("hull", "#2B3442", rough=0.5), "hullw": P("hullw", "#E4E8EC", rough=0.5), "deck": P("deck", "#C1453A", rough=0.6),
    "cA": P("cA", "#6F8BA6", rough=0.6), "cB": P("cB", "#B86A4E", rough=0.6), "cC": P("cC", "#D8DCE0", rough=0.6), "cD": P("cD", "#5E8476", rough=0.6), "cE": P("cE", "#C9A15A", rough=0.6),
    "amber": P("amber", "#F0A12E", rough=0.4),
}
PIECES = {}


def piece(name):
    A = Acc(name)
    PIECES[name] = A
    return A


def tower(name, w, d, h, glass, crown=0.12, slant=0.0):
    A = piece(name)
    hb = h * (1 - crown)
    A.box((w, d, hb), (0, 0, 0), K[glass], bevel=0.6)
    A.box((w * 0.86, d * 0.86, h * crown), (0, 0, hb), K[glass], bevel=0.5)
    if slant:
        A.prism([(-w * 0.43, 0), (w * 0.43, 0), (w * 0.43, h * slant), (-w * 0.43, h * slant * 0.2)], d * 0.86, K["tglass2"], M=None)
    # mullions: fins up every face, floor bands every 12 m
    for k in range(int(w // 10) + 1):
        x = -w / 2 + k * w / int(w // 10)
        for y in (-d / 2 - 0.15, d / 2 + 0.15):
            A.box((0.5, 0.3, hb), (x, y, 0), K["mull"])
    for k in range(int(d // 10) + 1):
        y = -d / 2 + k * d / int(d // 10)
        for x in (-w / 2 - 0.15, w / 2 + 0.15):
            A.box((0.3, 0.5, hb), (x, y, 0), K["mull"])
    for z in range(20, int(hb), 20):
        A.box((w + 0.5, d + 0.5, 0.6), (0, 0, z), K["mull"])
    A.box((w * 0.9, d * 0.9, 1.5), (0, 0, h), K["white"])


def hq():
    A = piece("hq")
    # the office block: a ring of white storeys round a glass atrium, ribbon windows
    W, D, H = 160.0, 96.0, 34.0
    for (sx, sy, cx, cy) in ((W, 24, 0, -D / 2 + 12), (W, 24, 0, D / 2 - 12), (28, D - 48, -W / 2 + 14, 0), (28, D - 48, W / 2 - 14, 0)):
        A.box((sx, sy, H), (cx, cy, 0), K["white"], bevel=0.8)
    for z in range(4, int(H), 6):
        for (sx, sy, cx, cy) in ((W + 0.4, 24.4, 0, -D / 2 + 12), (W + 0.4, 24.4, 0, D / 2 - 12)):
            A.box((sx, sy, 2.4), (cx, cy, z), K["tglass"])
    A.box((W - 56, D - 48, H * 0.9), (0, 0, 0), K["tglass2"], bevel=0.5)
    # the control tower: a shaft, a glass cab, its roof
    A.cyl(13.0, 70.0, (W / 2 + 26, -10, 35), K["white"], verts=40)
    A.cyl(19.0, 11.0, (W / 2 + 26, -10, 75.5), K["tglass"], verts=40, r2=21.0)
    A.cyl(22.0, 2.0, (W / 2 + 26, -10, 82), K["white"], verts=40)
    A.cyl(2.0, 16.0, (W / 2 + 26, -10, 91), K["steeldk"], verts=12)


def warehouse(name, W, D, H):
    A = piece(name)
    A.box((W, D, H), (0, 0, 0), K["wall"], bevel=0.4)
    A.box((W + 0.6, D + 0.6, 1.0), (0, 0, H - 1.0), K["white"])
    for k in range(int(W // 12)):
        A.box((W / int(W // 12) - 1.5, D - 6, 0.6), (-W / 2 + (k + 0.5) * W / int(W // 12), 0, H), K["roof"])
    for k in range(int(W // 7)):
        x = -W / 2 + 4 + k * 7
        A.box((3.4, 0.4, 4.0), (x, -D / 2 - 0.1, 1.2), K["door"])


def crane():
    A = piece("crane")
    # four legs, the portal beams, the boom out over the water (toward -y), the machinery house, the backreach
    for x in (-9, 9):
        for y in (-12, 12):
            A.box((2.2, 2.2, 46), (x, y, 0), K["steel"])
        A.beam((x, -12, 44), (x, 12, 44), 2.4, K["steel"])
    for y in (-12, 12):
        A.beam((-9, y, 30), (9, y, 30), 1.6, K["steel"])
        A.beam((-9, y, 46), (9, y, 46), 2.0, K["steel"])
    A.box((10, 70, 3.5), (0, -20, 47), K["steel"])
    A.box((12, 14, 7), (0, 18, 50.5), K["steel"], bevel=0.4)
    for x in (-4.5, 4.5):
        A.beam((x, 12, 50), (x, 4, 74), 1.2, K["steel"])
        A.beam((x, 4, 74), (x, -52, 51), 0.8, K["steeldk"])
        A.beam((x, 4, 74), (x, 30, 51), 0.8, K["steeldk"])
    A.box((5, 6, 3), (0, -40, 43.5), K["steeldk"])


def ship():
    A = piece("ship")
    L, B = 300.0, 46.0
    hull = [(-L / 2, 2), (-L / 2 + 10, -0.0), (L / 2 - 30, 0.0), (L / 2, 4), (L / 2 + 2, 14), (-L / 2, 14)]
    A.prism([(x, z) for x, z in hull], B, K["hull"], bevel=1.5)
    A.prism([(x, z + 9.5) for x, z in [(-L / 2, 2.5), (L / 2 + 2, 2.5), (L / 2 + 2, 4.5), (-L / 2, 4.5)]], B + 0.3, K["hullw"])
    # the bridge aft, the stacks of containers forward
    A.box((22, B - 6, 26), (-L / 2 + 24, 0, 14), K["white"], bevel=0.6)
    A.box((26, B + 4, 3), (-L / 2 + 24, 0, 38), K["white"])
    cols = [K["cA"], K["cB"], K["cC"], K["cD"], K["cE"], K["cA"], K["cC"]]
    for bay in range(18):
        x = -L / 2 + 48 + bay * 13.2
        if x > L / 2 - 26:
            break
        tiers = random.randint(4, 7)
        for row in range(7):
            y = -B / 2 + 5 + row * 6
            h = random.randint(max(2, tiers - 2), tiers)
            A.box((12.2, 2.44 * 2.3, 2.6 * h), (x, y, 14), random.choice(cols))


tower("tower_a", 60, 60, 330, "tglass", slant=0.0)
tower("tower_b", 52, 70, 270, "tglass2")
tower("tower_c", 46, 46, 220, "tglass")
hq()
warehouse("warehouse", 220, 110, 16)
warehouse("shed", 120, 70, 13)
crane()
ship()

objs = []
for name, A in PIECES.items():
    o = A.done()
    o.name = name
    objs.append(o)
print("PIECES", {o.name: len(o.data.polygons) for o in objs})
if PREVIEW or BAKE:
    for i, o in enumerate(objs):
        o.location = ((i % 4) * 400.0, (i // 4) * 400.0, 0)
    fl = bpy.data.objects.new("floor", bpy.data.meshes.new("floor"))
    fl.data.from_pydata([(-300, -300, 0), (1600, -300, 0), (1600, 800, 0), (-300, 800, 0)], [], [(0, 1, 2, 3)])
    fl.data.materials.append(P("ground", "#E2E7EB", rough=0.9))
    bpy.context.scene.collection.objects.link(fl)
    kit.daylight(sun_az=320, sun_el=48, strength=3.5, sky=1.1)
if PREVIEW:
    kit.preview(PREVIEW, (-700.0, -900.0, 900.0), (600.0, 200.0, 40.0), lens=40, samples=10)
if BAKE:
    kit.bake_ao(objs, samples=64, dist=30.0, step=12.0)
    bpy.data.objects.remove(fl)
    for o in objs:
        o.location = (0, 0, 0)
    kit.export(objs, os.path.join(OUT, "region.glb"), [], extra={"pieces": [o.name for o in objs], "units": "metres"})
