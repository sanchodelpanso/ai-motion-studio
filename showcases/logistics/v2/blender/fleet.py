"""
Varden Freight v2's fleet (showcases/logistics/PLAN-v2.md, phase 3; the creator's concepts-v2/3-fleet.png): three rigs
for the studio's turntable, each behind the same navy-and-amber sleeper tractor, at real size in metres (x along the
rig, the tractor's nose toward -x; y across, the camera's side -y; z up):

- the reefer, cut away: an aluminium frame with glass walls, two temperature zones of pallets, the reefer unit on its
  nose, the middle compartment outlined in glowing amber, side skirts;
- a 40 ft container on its chassis, corrugated, its doors and lock bars;
- a two-deck car hauler, eight cars on it.

Each rig is an empty (rig_reefer, rig_box, rig_car) holding its body (lit live by the page, its ambient occlusion
baked at its corners), its glass, its glow, the parts its callouts light (<rig>_hl<n>) and its callouts' points
(empties named reefer-gps and so on).

  Blender -b -P fleet.py -- <out dir> [preview.png] [--bake]
"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402
from mathutils import Matrix, Vector  # noqa: E402

import kit  # noqa: E402
from kit import Acc  # noqa: E402

args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
OUT = args[0] if args else "/tmp/fleet"
PREVIEW = next((a for a in args[1:] if a.endswith(".png")), None)
BAKE = "--bake" in args
os.makedirs(OUT, exist_ok=True)
random.seed(7)
kit.reset()
P = kit.mat
K = {
    "navy": P("navy", "#1B2840", rough=0.32), "amber": P("amber", "#F0A12E", rough=0.32), "white": P("white", "#EEF1F4", rough=0.35),
    "chassis": P("chassis", "#24282E", rough=0.55), "tire": P("tire", "#17191D", rough=0.85), "rim": P("rim", "#C5CBD2", rough=0.25, metal=0.85),
    "chrome": P("chrome", "#D9DEE3", rough=0.12, metal=0.95), "cabglass": P("cabglass", "#1E2834", rough=0.05), "lamp": P("lamp", "#E9EEF3", rough=0.1),
    "alu": P("alu", "#C8CFD6", rough=0.3, metal=0.75), "floor": P("floor", "#B9C0C7", rough=0.5, metal=0.4), "skirt": P("skirt", "#3A4350", rough=0.5),
    "wrap": P("wrap", "#EEF1F4", rough=0.3), "box": P("box", "#C9A67B", rough=0.8), "wood": P("wood", "#C9A878", rough=0.8),
    "cont": P("cont", "#4E6C88", rough=0.55), "contdk": P("contdk", "#3D566E", rough=0.55), "unit": P("unit", "#2E3540", rough=0.45),
    "glass": P("glass", "#D5E6F3", rough=0.05, glass=True), "zoneglow": P("zoneglow", "#FFB547", rough=0.5),
    "carw": P("carw", "#F2F3F4", rough=0.25), "cars": P("cars", "#B9C1CA", rough=0.25, metal=0.5), "card": P("card", "#353D49", rough=0.25, metal=0.3),
    "carb": P("carb", "#29466E", rough=0.25, metal=0.3), "carr": P("carr", "#8E2F2B", rough=0.25, metal=0.3), "carglass": P("carglass", "#252D37", rough=0.05),
}

RIGS = {}


class Rig:
    """A rig's accumulators: its body, glass, glow and the parts its callouts light; its callouts' points."""

    def __init__(self, key):
        self.key, self.body, self.glass, self.glow, self.hl, self.points = key, Acc(f"{key}_body"), Acc(f"{key}_glass"), Acc(f"{key}_glow"), {}, {}
        RIGS[key] = self

    def h(self, n):
        if n not in self.hl:
            self.hl[n] = Acc(f"{self.key}_hl{n}")
        return self.hl[n]


def wheel(A, x, y, r, w, z=None):
    """A tyre with a rounded shoulder, a dished aluminium rim, its hub and eight nuts on the outer face."""
    z = r if z is None else z
    A.cyl(r, w * 0.84, (x, y, z), K["tire"], axis="Y", verts=36)
    A.cyl(r * 0.93, w, (x, y, z), K["tire"], axis="Y", verts=36)
    A.cyl(r * 0.64, w + 0.02, (x, y, z), K["rim"], axis="Y", verts=28)
    A.cyl(r * 0.5, w + 0.04, (x, y, z), K["alu"], axis="Y", verts=24)
    A.cyl(r * 0.2, w + 0.1, (x, y, z), K["chrome"], axis="Y", verts=16)
    out = y + (w / 2 + 0.05) * (1 if y > 0 else -1)
    for k in range(8):
        a = k * math.pi / 4
        A.cyl(r * 0.045, 0.04, (x + math.cos(a) * r * 0.3, out, z + math.sin(a) * r * 0.3), K["chrome"], axis="Y", verts=8)


def tractor(R, gps_name, cab_name):
    """The sleeper tractor, its nose at x -10.6, its fifth wheel at x -1.9."""
    A = R.body
    W = 2.5
    A.box((8.9, 0.9, 0.32), (-5.7, 0, 0.7), K["chassis"])
    A.box((1.4, 1.6, 0.12), (-1.9, 0, 1.02), K["chassis"], bevel=0.04)
    # the hood and the grille, the bumper, the lamps
    # the hood: a long rounded nose, its sides leaning in
    A.prism([(-10.32, 0.86), (-10.3, 1.7), (-10.12, 1.95), (-9.6, 2.07), (-9.1, 2.1), (-8.05, 2.2), (-8.05, 0.86)], 2.1, K["navy"], bevel=0.3, seg=4, taper=0.08)
    A.box((0.08, 1.12, 0.86), (-10.36, 0, 0.98), K["chrome"], bevel=0.02)
    for k in range(7):
        A.box((0.05, 1.0, 0.04), (-10.41, 0, 1.06 + k * 0.11), K["chassis"])
    A.box((0.42, 2.48, 0.42), (-10.5, 0, 0.42), K["chrome"], bevel=0.12, seg=2)
    for s in (-1, 1):
        A.box((0.12, 0.42, 0.18), (-10.33, s * 0.82, 1.2), K["lamp"], bevel=0.04)
        # the front fender over the wheel, the steps, the mirror on its arm
        A.prism([(-10.15, 0.95), (-9.95, 1.3), (-9.3, 1.42), (-8.6, 1.32), (-8.35, 0.95)], 0.26, K["navy"], y0=s * 1.17, bevel=0.08)
        A.box((0.5, 0.5, 0.06), (-7.6, s * 1.12, 0.55), K["chrome"])
        A.beam((-8.0, s * 1.2, 2.65), (-8.15, s * 1.62, 2.65), 0.09, K["chassis"])
        A.beam((-8.0, s * 1.2, 2.2), (-8.15, s * 1.62, 2.3), 0.07, K["chassis"])
        A.box((0.12, 0.2, 0.55), (-8.15, s * 1.66, 2.4), K["chassis"], bevel=0.04)
        A.cyl(0.33, 1.25, (-5.3, s * 1.0, 0.78), K["chrome"], axis="X", verts=24)
        # the amber band along the body (the concept's livery), the skirt between the axles
        A.box((4.35, 0.04, 0.32), (-6.1, s * 1.262, 1.18), K["amber"])
        A.box((3.6, 0.08, 0.66), (-4.95, s * 1.16, 0.36), K["amber"], bevel=0.03)
        A.box((3.6, 0.5, 0.06), (-4.95, s * 0.95, 0.98), K["chassis"])
    # the cab, the sleeper and its roof fairing in one shell; the windshield and the side windows
    # (its sides lean in toward the roof: a moulded shell, not a box)
    A.prism([(-8.05, 0.9), (-8.05, 2.16), (-7.5, 3.02), (-6.85, 3.16), (-5.95, 3.92), (-3.55, 4.04), (-3.55, 0.9)], W, K["navy"], bevel=0.26, seg=4, taper=0.1)
    # the windshield in two panes either side of a pillar, a sun visor over it, five amber lamps along the visor
    for s in (-1, 1):
        R.h(6).quad([(-8.0, s * 0.04, 2.22), (-7.53, s * 0.04, 3.0), (-7.53, s * 0.98, 2.99), (-8.0, s * 1.06, 2.22)][::s], K["cabglass"])
        R.h(6).quad([(-8.01, s * 1.06, 2.22), (-7.54, s * 0.98, 2.99), (-7.54, s * 0.04, 3.0), (-8.01, s * 0.04, 2.22)][::s], K["cabglass"])
    A.box((0.36, 2.06, 0.06), (-7.58, 0, 3.08), K["navy"], ry=0.18, bevel=0.02)
    for k in range(5):
        A.box((0.08, 0.16, 0.05), (-7.74, (k - 2) * 0.32, 3.12), K["amber"], bevel=0.015)
    # exhaust stacks behind the cab, an air cleaner, the fuel tanks' straps
    for s in (-1, 1):
        A.cyl(0.11, 2.9, (-3.42, s * 1.12, 2.45), K["chrome"], axis="Z", verts=16)
        A.cyl(0.13, 0.5, (-3.42, s * 1.12, 3.92), K["chrome"], axis="Z", verts=16)
        A.cyl(0.24, 0.9, (-8.25, s * 1.02, 2.0), K["chrome"], axis="Z", verts=20)
        for x in (-5.75, -4.85):
            A.box((0.05, 0.08, 0.7), (x, s * 1.34, 0.78), K["chassis"])
        # the drive axles' fenders: a quarter arch over each pair of tyres
        A.prism([(-3.75, 1.06), (-3.5, 1.32), (-3.05, 1.42), (-2.4, 1.42), (-1.95, 1.32), (-1.75, 1.06)], 0.12, K["chassis"], y0=s * 1.28, bevel=0.03)
    # the headlamps set into the bumper's corners, angled, a chrome strip down the hood's middle
    for s in (-1, 1):
        A.box((0.22, 0.38, 0.14), (-10.24, s * 0.86, 1.32), K["lamp"], rz=s * 0.25, bevel=0.04)
    A.box((1.9, 0.05, 0.03), (-9.2, 0, 2.11), K["chrome"])
    for s in (-1, 1):
        y = s * 1.258
        A.quad([(-7.85, y, 2.22), (-6.6, y, 2.22), (-6.6, y, 2.9), (-7.45, y, 2.9)][::s], K["cabglass"])
        A.box((0.03, 0.02, 1.7), (-6.45, y, 1.0), K["chassis"])
    # the IoT dome on the fairing
    R.h(2).blob((-4.6, 0, 4.12), 0.26, K["white"], sz=0.45, jitter=0.0, sub=3)
    R.points[gps_name] = (-4.6, -0.1, 4.22)
    R.points[cab_name] = (-7.25, -1.27, 1.95)
    for x, w in ((-9.3, 0.34), (-3.05, 0.62), (-1.72, 0.62)):
        for s in (-1, 1):
            wheel(A, x, s * (1.0 if w > 0.4 else 1.04), 0.52, w)
    for x in (-3.05, -1.72):
        A.box((1.2, 2.3, 0.08), (x, 0, 1.12), K["chassis"])


def trailer_running_gear(R, x0, x1, axles, skirt=True):
    A = R.body
    A.box((x1 - x0 - 0.4, 2.3, 0.28), ((x0 + x1) / 2, 0, 1.02), K["chassis"])
    for x in axles:
        for s in (-1, 1):
            wheel(A, x, s * 0.98, 0.5, 0.6)
    A.box((0.3, 2.0, 0.9), (x0 + 1.9, 0, 0.12), K["chassis"])            # landing gear
    A.box((0.25, 2.3, 0.18), (x1 - 0.2, 0, 0.55), K["chassis"])            # the rear bumper
    for s in (-1, 1):
        A.box((0.05, 0.62, 0.6), (axles[-1] + 0.75, s * 0.98, 0.2), K["chassis"])


# ---------------------------------------------------------------- the reefer, cut away

def reefer():
    R = Rig("reefer")
    tractor(R, "reefer-gps", "reefer-cab")
    A, X0, X1, Z0, Z1, Wh = R.body, -2.6, 13.6, 1.32, 4.12, 1.3
    trailer_running_gear(R, X0, X1, [11.1, 12.4])
    A.box((X1 - X0, 2.6, 0.1), ((X0 + X1) / 2, 0, Z0 - 0.08), K["floor"])
    # the frame: rails along the edges, posts down the sides, bows over the roof
    for y in (-Wh, Wh):
        for z in (Z0, Z1):
            A.beam((X0, y, z), (X1, y, z), 0.09, K["alu"])
    for x in (X0, X1):
        for y in (-Wh, Wh):
            A.beam((x, y, Z0), (x, y, Z1), 0.1, K["alu"])
        A.beam((x, -Wh, Z1), (x, Wh, Z1), 0.09, K["alu"])
    n = 12
    for k in range(1, n):
        x = X0 + (X1 - X0) * k / n
        for y in (-Wh, Wh):
            A.beam((x, y, Z0), (x, y, Z1), 0.05, K["alu"])
        A.beam((x, -Wh, Z1), (x, Wh, Z1), 0.05, K["alu"])
    # glass walls and roof, the doors at the back
    G = R.glass
    G.quad([(X0, -Wh, Z0), (X1, -Wh, Z0), (X1, -Wh, Z1), (X0, -Wh, Z1)], K["glass"])
    G.quad([(X0, Wh, Z0), (X0, Wh, Z1), (X1, Wh, Z1), (X1, Wh, Z0)], K["glass"])
    G.quad([(X0, -Wh, Z1), (X1, -Wh, Z1), (X1, Wh, Z1), (X0, Wh, Z1)], K["glass"])
    G.quad([(X1, -Wh, Z0), (X1, Wh, Z0), (X1, Wh, Z1), (X1, -Wh, Z1)], K["glass"])
    G.quad([(X0, -Wh, Z0), (X0, -Wh, Z1), (X0, Wh, Z1), (X0, Wh, Z0)], K["glass"])
    # the partition between the zones
    xp = 6.9
    G.quad([(xp, -Wh, Z0), (xp, -Wh, Z1), (xp, Wh, Z1), (xp, Wh, Z0)], K["glass"])
    A.beam((xp, -Wh, Z0), (xp, -Wh, Z1), 0.07, K["alu"]); A.beam((xp, Wh, Z0), (xp, Wh, Z1), 0.07, K["alu"])
    # pallets: the frozen zone in white wrap, the chilled zone in cartons, some stacked
    x = X0 + 0.75
    while x < X1 - 0.7:
        if abs(x - xp) > 0.75:
            for y in (-0.6, 0.6):
                cold = x < xp
                A.box((1.18, 1.0, 0.14), (x, y, Z0), K["wood"])
                h = random.uniform(1.15, 1.45)
                A.box((1.12, 0.96, h), (x, y, Z0 + 0.14), K["wrap"] if cold else K["box"], bevel=0.03)
                if random.random() < 0.45:
                    A.box((1.18, 1.0, 0.14), (x, y, Z0 + 0.14 + h), K["wood"])
                    A.box((1.12, 0.96, 0.8), (x, y, Z0 + 0.28 + h), K["wrap"] if cold else K["box"], bevel=0.03)
        x += 1.28
    # the middle compartment outlined in glowing amber (the zone the callout names)
    gx0, gx1, i = 7.15, 10.9, 0.12
    for a, b in (((gx0, -Wh + i, Z0 + i), (gx1, -Wh + i, Z0 + i)), ((gx0, -Wh + i, Z1 - i), (gx1, -Wh + i, Z1 - i)), ((gx0, Wh - i, Z1 - i), (gx1, Wh - i, Z1 - i)),
                 ((gx0, -Wh + i, Z0 + i), (gx0, -Wh + i, Z1 - i)), ((gx1, -Wh + i, Z0 + i), (gx1, -Wh + i, Z1 - i)), ((gx0, -Wh + i, Z1 - i), (gx0, Wh - i, Z1 - i)), ((gx1, -Wh + i, Z1 - i), (gx1, Wh - i, Z1 - i)),
                 ((gx0, Wh - i, Z0 + i), (gx0, Wh - i, Z1 - i)), ((gx1, Wh - i, Z0 + i), (gx1, Wh - i, Z1 - i)), ((gx0, Wh - i, Z0 + i), (gx1, Wh - i, Z0 + i))):
        R.glow.beam(a, b, 0.045, K["zoneglow"])
    # the reefer unit on the nose: a housing, its white face, two fan grilles
    U = R.h(5)
    U.box((0.5, 2.1, 1.75), (X0 - 0.26, 0, 2.25), K["unit"], bevel=0.08, seg=2)
    U.box((0.06, 1.8, 1.2), (X0 - 0.53, 0, 2.45), K["white"], bevel=0.02)
    for y in (-0.45, 0.45):
        U.cyl(0.32, 0.06, (X0 - 0.57, y, 3.2), K["unit"], axis="X", verts=24)
    U.box((0.8, 0.5, 0.45), (0.2, -0.85, 0.82), K["unit"], bevel=0.05)   # its fuel tank under the floor
    # the side skirts (EPA SmartWay aero), the axles
    for s in (-1, 1):
        R.h(3).box((8.2, 0.05, 0.78), (4.9, s * 1.27, 0.42), K["skirt"], bevel=0.02)
    R.h(4).box((2.3, 1.9, 0.12), (11.75, 0, 0.47), K["chassis"])
    R.points.update({"reefer-zone": (2.0, 0.0, Z1), "reefer-skirt": (6.2, -1.3, 0.85), "reefer-axle": (11.75, -1.25, 0.5), "reefer-unit": (X0 - 0.56, -0.3, 2.6)})


# ---------------------------------------------------------------- the container on its chassis

def container():
    R = Rig("box")
    tractor(R, "box-gps", "box-cab")
    A = R.body
    trailer_running_gear(R, -2.6, 10.9, [8.9, 10.2])
    for s in (-1, 1):
        A.box((13.2, 0.18, 0.3), (4.1, s * 0.5, 1.05), K["chassis"])
    for k in range(7):
        A.box((0.12, 2.3, 0.12), (-2.2 + k * 2.1, 0, 1.25), K["chassis"])
    X0, X1, Z0, Z1, Wh = -1.7, 10.49, 1.37, 3.96, 1.22
    A.box((X1 - X0, 2 * Wh, Z1 - Z0), ((X0 + X1) / 2, 0, Z0), K["cont"], bevel=0.03)
    # corrugation down the sides, the roof's dents, the door end and its lock bars, the corner castings
    x = X0 + 0.25
    while x < X1 - 0.2:
        for s in (-1, 1):
            A.box((0.14, 0.04, Z1 - Z0 - 0.16), (x, s * (Wh + 0.01), Z0 + 0.08), K["cont"], bevel=0.015)
        x += 0.42
    A.box((0.05, 2 * Wh - 0.1, Z1 - Z0 - 0.1), (X1 + 0.01, 0, Z0 + 0.05), K["contdk"])
    for y in (-0.85, -0.32, 0.32, 0.85):
        R.h(3).cyl(0.03, Z1 - Z0 - 0.2, (X1 + 0.06, y, (Z0 + Z1) / 2), K["chrome"], verts=8)
    for x in (X0, X1):
        for y in (-Wh, Wh):
            for z in (Z0, Z1 - 0.18):
                R.h(1).box((0.2, 0.2, 0.18), (x - 0.05 * (1 if x == X1 else -1), y * 0.98, z), K["chassis"])
    R.points.update({"box-twist": (X1 - 0.05, -Wh, Z0 + 0.09), "box-seal": (X1 + 0.06, -0.32, 2.6)})


# ---------------------------------------------------------------- the car hauler

def car(A, x, z, paint, rz=0.0):
    """A car on a deck, its nose toward -x."""
    M = Matrix.Translation(Vector((x, 0, z))) @ Matrix.Rotation(rz, 4, "Y")
    A.prism([(-2.25, 0.32), (-2.25, 0.74), (-1.3, 0.92), (-0.68, 1.4), (0.95, 1.43), (1.62, 0.98), (2.25, 0.9), (2.25, 0.32)], 1.8, paint, bevel=0.1, seg=2, M=M)
    for s in (-1, 1):
        A.quad([(M @ Vector(p)).to_tuple() for p in ([(-1.22, s * 0.905, 0.95), (-0.68, s * 0.905, 1.35), (0.9, s * 0.905, 1.38), (1.55, s * 0.905, 0.98)][::s])], K["carglass"])
        for wx in (-1.38, 1.4):
            A.cyl(0.33, 0.24, (M @ Vector((wx, s * 0.8, 0.33))).to_tuple(), K["tire"], axis="Y", verts=16)


def hauler():
    R = Rig("car")
    tractor(R, "car-gps", "car-cab")
    A = R.body
    trailer_running_gear(R, -2.6, 13.6, [11.1, 12.4], skirt=False)
    Z0, Z1 = 0.95, 2.75
    for s in (-1, 1):
        A.box((16.0, 0.16, 0.22), (5.5, s * 1.18, Z0), K["chassis"])
        R.h(1).box((14.0, 0.14, 0.18), (6.3, s * 1.2, Z1), K["chassis"])
        for k in range(9):
            A.box((0.12, 0.12, Z1 - Z0 + 0.6), (-1.6 + k * 1.85, s * 1.2, Z0), K["chassis"])
    A.box((15.6, 2.3, 0.08), (5.3, 0, Z0 + 0.14), K["floor"])
    R.h(1).box((13.4, 2.3, 0.08), (6.3, 0, Z1 + 0.1), K["floor"])
    paints = [K["carw"], K["cars"], K["card"], K["carb"], K["carw"], K["carr"], K["cars"], K["card"]]
    for i, x in enumerate((0.2, 5.2, 10.2)):
        car(A, x, Z0 + 0.22, paints[i])
    for i, x in enumerate((1.4, 6.3, 11.2)):
        car(A, x, Z1 + 0.18, paints[i + 3], rz=0.04 * (1 if i == 0 else 0))
    for x in (4.2, 8.7):
        for s in (-1, 1):
            R.h(3).box((0.05, 0.05, 0.36), (x, s * 0.82, Z0 + 0.22), K["amber"])
    R.points.update({"car-deck": (6.0, -1.25, Z1 + 0.2), "car-strap": (4.2, -0.85, Z0 + 0.4)})


reefer()
container()
hauler()

# ---------------------------------------------------------------- finish: objects under each rig's empty, AO, export

roots, lit = [], []
for key, R in RIGS.items():
    root = bpy.data.objects.new(f"rig_{key}", None)
    bpy.context.scene.collection.objects.link(root)
    roots.append(root)
    parts = [R.body.done(), R.glass.done(), R.glow.done()] + [a.done() for a in R.hl.values()]
    for o in parts:
        if not o.data.polygons:
            bpy.data.objects.remove(o)
            continue
        o.parent = root
        if not any(m and (m.get("glass") or m.name == "zoneglow") for m in o.data.materials):
            lit.append(o)
    for name, at in R.points.items():
        e = kit.anchor(name, at)
        e.parent = root
print("RIGS", {k: sum(len(o.data.polygons) for o in r.children if o.type == "MESH") for k, r in zip(RIGS, roots)})

if PREVIEW or BAKE:
    # apart while lit or baked (each rig's occlusion its own), a floor under them
    for i, r in enumerate(roots):
        r.location = (0, i * 14.0, 0)
    floor = bpy.data.objects.new("floor", bpy.data.meshes.new("floor"))
    floor.data.from_pydata([(-40, -20, 0), (40, -20, 0), (40, 50, 0), (-40, 50, 0)], [], [(0, 1, 2, 3)])
    floor.data.materials.append(P("studio", "#E8ECF0", rough=0.8))
    bpy.context.scene.collection.objects.link(floor)
    kit.daylight(sun_az=200, sun_el=50, strength=3.5, sky=1.2)
if PREVIEW:
    kit.preview(PREVIEW, (-20.0, -24.0, 13.0), (2.0, 0.0, 2.0), lens=40, samples=16, exposure=-0.4)
if BAKE:
    kit.bake_ao(lit, samples=96, dist=1.5)
    bpy.data.objects.remove(floor)
    for r in roots:
        r.location = (0, 0, 0)
    kit.export(lit + [o for r in roots for o in r.children if o.type == "MESH" and o not in lit], os.path.join(OUT, "fleet.glb"), roots + [o for r in roots for o in r.children if o.type == "EMPTY"], extra={"rigs": list(RIGS), "units": "metres"})
