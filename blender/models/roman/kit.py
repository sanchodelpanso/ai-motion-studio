# Roman Space Telescope explainer (docs/roman-telescope/plan.md; the creator's keyframes: scenes/refs/roman-ref-*): the
# models. python3 scripts/roman/blender.py build <name…> runs each make_<name>() twice: in a headless Blender first
# (bake: a Cycles preview in renders/roman/models/<name>.png, a GLB in scenes/models/ listed in
# blender/models/roman/latest.json), then, if that went well, in the creator's open Blender through its MCP addon
# (model: the scene "Roman" beside theirs, the model's collection, a .blend of it in renders/roman/blend/).
#
# Metres, real sizes where they are known (a primary mirror is 2.4 m across; an H4RG-10 detector 40.96 mm, Hubble's
# H1R 18.4 mm). A model's root is the empty "roman.<name>" (custom property modelRoot, exported as an extra); its parts
# are "<name>.<part>", so a take can move them. Hardware that stands faces −Y (the app's +z); detectors and plates lie
# face up (+Z, the app's +y). Materials are named by meaning; the GLB carries their colour, metal and roughness, and the
# look may repaint any of them by name. Flat faces a look prints on (a detector's face, a screen) have UVs 0..1.
import bpy, bmesh, math, json, os, time, traceback
from mathutils import Vector, Matrix

SCENE = "Roman"
REPO = "/Users/osalivonenko/Desktop/ai-motion-studio"
LATEST = f"{REPO}/blender/models/roman/latest.json"

# name: (colour, metallic, roughness)
MATS = {
    "mirror": ((.93, .94, .96), 1.0, .14),        # the coated face of a mirror (a soft polish reads as the keyframes' silver)
    "mirror-glass": ((.50, .56, .62), .35, .30),  # its glass body (sides, back, the hole)
    "steel": ((.66, .68, .71), 1.0, .30),
    "anodized": ((.030, .036, .046), .55, .42),   # dark machined parts
    "gold": ((1.0, .74, .34), 1.0, .20),
    "brass": ((.80, .60, .30), 1.0, .34),         # the focal plane's frame, the polishing head
    "moly": ((.40, .42, .45), 1.0, .36),          # detector mounts and the mosaic plate
    "detector": ((.020, .070, .26), .25, .16),    # the HgCdTe face (thin film for the sheen)
    "detector-edge": ((.012, .016, .030), .5, .35),
    "ceramic-dark": ((.06, .065, .075), 0.0, .45),
    "copper": ((.88, .46, .27), 1.0, .26),
    "braid": ((.78, .42, .25), 1.0, .55),
    "white": ((.82, .84, .87), 0.0, .45),
    "screen": ((.008, .010, .014), 0.0, .10),
    "black": ((.010, .011, .014), 0.0, .35),
    "solar": ((.010, .022, .070), .25, .34),     # solar cells: dark blue glass
}

# preview camera per model: (elevation°, azimuth°; 0 = straight in front from −Y, negative = from the left)
VIEWS = {
    "mirror": (12, -28), "ota": (16, -52), "polish": (28, -36), "sca": (48, -24), "h1r": (48, -24),
    "focal": (62, -8), "cold": (40, -34), "dish": (14, -38), "tv": (8, -22), "phone": (8, -26), "roman": (16, -32),
}

COL = None
ROOT = None


# ── materials ──
def mat(name):
    """Ours are marked; beside a same-named material of the creator's, Blender names ours "<name>.001" (bake renames it)."""
    m = next((m for m in bpy.data.materials if m.get("roman") == name), None)
    if m:
        return m
    m = bpy.data.materials.new(name)
    m["roman"] = name
    m.use_nodes = True
    b = m.node_tree.nodes.get("Principled BSDF")
    col, met, rough = MATS.get(name, ((.8, .8, .8), 0.0, .5))
    b.inputs["Base Color"].default_value = (*col, 1)
    b.inputs["Metallic"].default_value = met
    b.inputs["Roughness"].default_value = rough
    if name == "detector":
        for k, v in (("Thin Film Thickness", 430.0), ("Thin Film IOR", 1.7)):
            if k in b.inputs:
                b.inputs[k].default_value = v
    return m


# ── geometry into one bmesh, each piece with its material slot ──
def _faces(verts):
    fs = set()
    for v in verts:
        fs.update(v.link_faces)
    return fs


def box(bm, size, center, mi=0):
    vs = bmesh.ops.create_cube(bm, size=1.0)["verts"]
    bmesh.ops.scale(bm, vec=size, verts=vs)
    bmesh.ops.translate(bm, vec=center, verts=vs)
    for f in _faces(vs):
        f.material_index = mi
    return vs


def cyl(bm, r, h, center, mi=0, n=48, axis="Z", r2=None):
    vs = bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=n, radius1=r, radius2=r if r2 is None else r2, depth=h)["verts"]
    if axis == "X":
        bmesh.ops.rotate(bm, cent=(0, 0, 0), matrix=Matrix.Rotation(math.pi / 2, 3, "Y"), verts=vs)
    elif axis == "Y":
        bmesh.ops.rotate(bm, cent=(0, 0, 0), matrix=Matrix.Rotation(math.pi / 2, 3, "X"), verts=vs)
    bmesh.ops.translate(bm, vec=center, verts=vs)
    for f in _faces(vs):
        f.material_index = mi
    return vs


def rod(bm, p, q, r, mi=0, n=16):
    p, q = Vector(p), Vector(q)
    d = q - p
    vs = bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=n, radius1=r, radius2=r, depth=d.length)["verts"]
    bmesh.ops.rotate(bm, cent=(0, 0, 0), matrix=d.to_track_quat("Z", "Y").to_matrix(), verts=vs)
    bmesh.ops.translate(bm, vec=(p + q) / 2, verts=vs)
    for f in _faces(vs):
        f.material_index = mi
    return vs


def plane(bm, sx, sy, center, mi=0, facing="Z"):
    """A quad with UVs 0..1: u along +X; v along +Y (facing +Z) or +Z (facing −Y)."""
    uv = bm.loops.layers.uv.verify()
    hx, hy = sx / 2, sy / 2
    pts = [(-hx, -hy, 0), (hx, -hy, 0), (hx, hy, 0), (-hx, hy, 0)] if facing == "Z" else [(-hx, 0, -hy), (hx, 0, -hy), (hx, 0, hy), (-hx, 0, hy)]
    vs = [bm.verts.new(Vector(p) + Vector(center)) for p in pts]
    f = bm.faces.new(vs)
    f.material_index = mi
    for loop, c in zip(f.loops, [(0, 0), (1, 0), (1, 1), (0, 1)]):
        loop[uv].uv = c
    return f


def lathe(bm, profile, mi_of=None, n=128):
    """A closed (r, z) profile spun about Z. mi_of(face) → material slot, by where the face sits."""
    vs = [bm.verts.new((r, 0.0, z)) for r, z in profile]
    es = [bm.edges.new((vs[i], vs[(i + 1) % len(vs)])) for i in range(len(vs))]
    out = bmesh.ops.spin(bm, geom=vs + es, cent=(0, 0, 0), axis=(0, 0, 1), angle=math.tau, steps=n, use_merge=True)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-7)
    faces = [f for f in bm.faces if f.is_valid]
    bmesh.ops.recalc_face_normals(bm, faces=faces)
    if mi_of:
        for f in faces:
            f.material_index = mi_of(f)
    return faces


def ribbon(bm, path, w, th, mi=0):
    """A flat strap along a path of points (its width along Y, its thickness along Z)."""
    rings = []
    for p in path:
        p = Vector(p)
        rings.append([bm.verts.new(p + Vector(o)) for o in ((0, -w / 2, -th / 2), (0, w / 2, -th / 2), (0, w / 2, th / 2), (0, -w / 2, th / 2))])
    for a, b in zip(rings, rings[1:]):
        for i in range(4):
            f = bm.faces.new((a[i], a[(i + 1) % 4], b[(i + 1) % 4], b[i]))
            f.material_index = mi
    for ring, rev in ((rings[0], True), (rings[-1], False)):
        f = bm.faces.new(list(reversed(ring)) if rev else ring)
        f.material_index = mi
    bmesh.ops.recalc_face_normals(bm, faces=[f for f in bm.faces])


def part(name, bm, mats, bevel=0.0, seg=2, angle=35, loc=(0, 0, 0), parent=None):
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    for p in me.polygons:
        p.use_smooth = True
    for m in mats:
        me.materials.append(mat(m))
    return place(name, me, bevel, seg, angle, loc, parent)


def place(name, me, bevel=0.0, seg=2, angle=35, loc=(0, 0, 0), parent=None, rot=None):
    ob = bpy.data.objects.new(name, me)
    COL.objects.link(ob)
    if bevel:
        bv = ob.modifiers.new("bevel", "BEVEL")
        bv.width, bv.segments, bv.limit_method, bv.angle_limit = bevel, seg, "ANGLE", math.radians(angle)
    ob.modifiers.new("normals", "WEIGHTED_NORMAL").keep_sharp = True
    ob.parent = parent or ROOT
    ob.location = loc
    if rot:
        ob.rotation_euler = rot
    return ob


def to_front(bm):
    """Turn a part built along +Z so it faces −Y."""
    bmesh.ops.rotate(bm, cent=(0, 0, 0), matrix=Matrix.Rotation(math.pi / 2, 3, "X"), verts=bm.verts)


# ════ the models ════

# ── a 2.4 m primary mirror (Hubble's and Roman's are the same size): a concave polished face on a glass body with a
#    hole in the middle. Its centre is the origin; the face looks along −Y. The face's dip is kept shallow (12 mm; a
#    real f/2.3 primary dips 65 mm, which no shot can see): a deep dip turns its reflections upside down, and the
#    creator's keyframe of 2026-12-09 wants chrome, light above the horizon and dark below. ──
def mirror_bm(R=1.2, r0=.30, t_c=.24, sag=.012, n=128):
    bm = bmesh.new()
    front = [(R - (R - r0) * i / 32, t_c + sag * ((R - (R - r0) * i / 32) / R) ** 2) for i in range(33)]
    profile = [(r0, 0.0), (R, 0.0)] + front
    lathe(bm, profile, lambda f: 0 if f.normal.z > .5 and f.calc_center_median().z > .12 else 1, n)
    bmesh.ops.translate(bm, vec=(0, 0, -.15), verts=bm.verts)
    to_front(bm)
    return bm


def make_mirror():
    part("mirror.disc", mirror_bm(), ["mirror", "mirror-glass"], bevel=.022, seg=4, angle=30)   # a bevel wide enough to catch light at 400 px


# ── the spy agency's spare telescope (2012): a primary in its cell, six struts, a secondary facing back at it.
#    Schematic: the real assemblies were never shown in detail. ──
def make_ota():
    part("ota.primary", mirror_bm(), ["mirror", "mirror-glass"], bevel=.008, seg=3, angle=30)
    bm = bmesh.new()
    lathe(bm, [(1.22, -.20), (1.34, -.20), (1.34, .10), (1.22, .10)], None, 96)
    to_front(bm)
    part("ota.cell", bm, ["anodized"], bevel=.01, seg=2)
    bm = bmesh.new()
    lathe(bm, [(.30, -.06), (.36, -.06), (.36, .06), (.30, .06)], None, 64)
    to_front(bm)
    part("ota.hub", bm, ["anodized"], bevel=.006, loc=(0, -2.3, 0))
    bm = bmesh.new()
    lathe(bm, [(.0, -.03), (.27, -.03), (.27, .03), (.0, .03)], lambda f: 0 if f.normal.z > .5 else 1, 64)
    bmesh.ops.rotate(bm, cent=(0, 0, 0), matrix=Matrix.Rotation(-math.pi / 2, 3, "X"), verts=bm.verts)
    part("ota.secondary", bm, ["mirror", "mirror-glass"], bevel=.004, loc=(0, -2.3, 0))
    bm = bmesh.new()
    for k in range(3):
        a = math.radians(90 + 120 * k)
        base = (1.28 * math.cos(a), -.05, 1.28 * math.sin(a))
        for s in (-1, 1):
            b = a + s * math.radians(38)
            rod(bm, base, (.33 * math.cos(b), -2.24, .33 * math.sin(b)), .022, 0)
    part("ota.struts", bm, ["steel"])


# ── the polishing machine the mirror was reshaped and resurfaced on: a turntable, a pillar, an arm and a brass head.
#    It stands on Z = 0; the mirror lies face up on the table (its back at Z = .39). ──
def make_polish():
    bm = bmesh.new()
    cyl(bm, 1.45, .35, (0, 0, .175), 0, 96)
    cyl(bm, 1.32, .04, (0, 0, .37), 1, 96)
    part("polish.table", bm, ["anodized", "steel"], bevel=.012, seg=2)
    bm = bmesh.new()
    box(bm, (.36, .36, 2.0), (1.95, 0, 1.0), 0)
    box(bm, (.55, .55, .08), (1.95, 0, .04), 1)
    part("polish.pillar", bm, ["anodized", "steel"], bevel=.015, seg=2)
    bm = bmesh.new()
    box(bm, (1.75, .26, .2), (1.15, 0, 1.92), 0)
    cyl(bm, .18, .3, (1.95, 0, 1.92), 1, 48, "Y")
    part("polish.arm", bm, ["anodized", "steel"], bevel=.012, seg=2)
    bm = bmesh.new()
    cyl(bm, .055, 1.05, (.45, 0, 1.30), 0, 24)
    cyl(bm, .11, .12, (.45, 0, 1.80), 1, 32)
    part("polish.spindle", bm, ["steel", "anodized"], bevel=.006)
    bm = bmesh.new()
    cyl(bm, .30, .10, (.45, 0, .80), 0, 64)
    cyl(bm, .24, .05, (.45, 0, .875), 1, 64)
    part("polish.head", bm, ["brass", "steel"], bevel=.008, seg=3)


# ── a detector as it is mounted (Teledyne H4RG-10, 4096 × 4096 pixels of 10 µm = 40.96 mm): the HgCdTe face on a
#    molybdenum base, a flex tab with gold contacts on its −Y side. Face up; the face's quad has UVs 0..1. ──
def sca_bm(tab=True):
    bm = bmesh.new()
    box(bm, (.046, .046, .005), (0, 0, .0025), 0)
    box(bm, (.0418, .0418, .0010), (0, 0, .0055), 1)
    plane(bm, .04096, .04096, (0, 0, .00602), 2)
    for sx in (-1, 1):
        for sy in (-1, 1):
            cyl(bm, .0013, .0012, (sx * .0212, sy * .0212, .0056), 4, 12)
    if tab:
        box(bm, (.030, .012, .0016), (0, -.029, .0012), 1)
        for i in range(24):
            box(bm, (.0006, .0034, .0003), (-.0138 + i * .0012, -.0315, .00215), 3)
    return bm


SCA_MATS = ["moly", "detector-edge", "detector", "gold", "steel"]


def make_sca():
    part("sca.body", sca_bm(True), SCA_MATS, bevel=.0004, seg=2)


# ── Hubble's infrared detector (WFC3/IR, 1024 × 1024 pixels of 18 µm = 18.4 mm) on its package, gold leads all round,
#    in the keyframes' look. Face up; the face's quad has UVs 0..1. ──
def make_h1r():
    bm = bmesh.new()
    box(bm, (.034, .034, .0026), (0, 0, .0013), 0)
    for s in (-1, 1):
        box(bm, (.0236, .0018, .0004), (0, s * .0109, .0028), 1)
        box(bm, (.0018, .0236, .0004), (s * .0109, 0, .0028), 1)
    box(bm, (.0200, .0200, .0008), (0, 0, .0030), 2)
    plane(bm, .0184, .0184, (0, 0, .00342), 3)
    for i in range(13):
        o = -.0144 + i * .0024
        for s in (-1, 1):
            box(bm, (.0007, .0040, .0003), (o, s * .0185, .0008), 1)
            box(bm, (.0040, .0007, .0003), (s * .0185, o, .0008), 1)
            box(bm, (.0007, .0004, .0024), (o, s * .0203, -.0004), 1)
            box(bm, (.0004, .0007, .0024), (s * .0203, o, -.0004), 1)
    part("h1r.body", bm, ["ceramic-dark", "gold", "detector-edge", "detector"], bevel=.0003, seg=2)


# ── the Wide Field Instrument's focal plane: 18 detectors, 6 columns × 3 rows, the middle columns highest (ESA's photo
#    of the flight plane), in a grey mosaic plate on a gold frame. Chips "focal.chip.<row>.<col>", row 0 at the top. ──
PITCH = .0465
ARCH = [-.024, -.0093, 0, 0, -.0093, -.024]


def make_focal():
    chip = bpy.data.meshes.new("focal.chip")
    sca_bm(False).to_mesh(chip)
    for p in chip.polygons:
        p.use_smooth = True
    for m in SCA_MATS:
        chip.materials.append(mat(m))
    for c in range(6):
        for r in range(3):
            place(f"focal.chip.{r}.{c}", chip, bevel=.0004, loc=((c - 2.5) * PITCH, (1 - r) * PITCH + ARCH[c], .0))
    m, P = .004, PITCH
    top = [1.5 * P + a + m for a in ARCH]
    bot = [-1.5 * P + a - m for a in ARCH]
    xl = lambda c: -3 * P - m if c == 0 else (c - 3) * P
    xr = lambda c: 3 * P + m if c == 5 else (c - 2) * P
    pts = []
    for c in range(6):
        pts += [(xl(c), top[c]), (xr(c), top[c])]
    for c in reversed(range(6)):
        pts += [(xr(c), bot[c]), (xl(c), bot[c])]
    clean = []
    for p in pts:
        if not clean or (abs(p[0] - clean[-1][0]) > 1e-9 or abs(p[1] - clean[-1][1]) > 1e-9):
            clean.append(p)
    bm = bmesh.new()
    f = bm.faces.new([bm.verts.new((x, y, 0.0)) for x, y in clean])
    if f.normal.z < 0:
        f.normal_flip()
    ext = bmesh.ops.extrude_face_region(bm, geom=[f])
    bmesh.ops.translate(bm, vec=(0, 0, -.008), verts=[v for v in ext["geom"] if isinstance(v, bmesh.types.BMVert)])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    part("focal.mosaic", bm, ["moly"], bevel=.0008, seg=2, loc=(0, 0, -.0002))
    bm = bmesh.new()
    box(bm, (.32, .215, .014), (0, -.012, -.015), 0)
    for x in (-.147, 0, .147):
        for y in (-.107, .083):
            cyl(bm, .009, .008, (x, y, -.004), 1, 24)
            cyl(bm, .0035, .0085, (x, y, -.0038), 2, 16)
    part("focal.frame", bm, ["brass", "steel", "black"], bevel=.0015, seg=2)


# ── kept cold: a detector on a copper cold plate, two braided copper straps carrying the heat away (to radiators,
#    off frame). Face up. ──
def make_cold():
    bm = bmesh.new()
    box(bm, (.13, .10, .010), (0, 0, -.011), 0)
    box(bm, (.054, .054, .006), (0, 0, -.003), 0)
    for sx in (-1, 1):
        for sy in (-1, 1):
            cyl(bm, .0045, .004, (sx * .055, sy * .040, -.0045), 1, 20)
    part("cold.plate", bm, ["copper", "steel"], bevel=.0008, seg=2)
    part("cold.sca", sca_bm(True), SCA_MATS, bevel=.0004, seg=2)
    bm = bmesh.new()
    for y in (-.024, .024):
        path = [(.062 + .16 * t, y * (1 + .6 * t), -.012 - .05 * t * t) for t in [i / 24 for i in range(25)]]
        ribbon(bm, path, .02, .0035, 0)
    part("cold.straps", bm, ["braid"], bevel=0)


# ── a ground station's dish: a pedestal, a yoke, a dish tipped up 40°, four feed struts and a feed. Stands on Z = 0. ──
def make_dish():
    f = .9
    bm = bmesh.new()
    prof = [(r, r * r / (4 * f)) for r in [.06 + .94 * i / 24 for i in range(25)]]
    back = [(r, z - .035) for r, z in reversed(prof)]
    lathe(bm, prof + back, None, 96)
    for k in range(4):
        a = math.radians(45 + 90 * k)
        rod(bm, (.95 * math.cos(a), .95 * math.sin(a), .95 ** 2 / (4 * f)), (0, 0, f - .05), .012, 1, 10)
    cyl(bm, .05, .14, (0, 0, f), 2, 24)
    T = Matrix.Translation((0, 0, 1.25)) @ Matrix.Rotation(math.radians(50), 4, "X")
    bmesh.ops.transform(bm, matrix=T, verts=bm.verts)
    part("dish.dish", bm, ["white", "steel", "anodized"], bevel=0)
    bm = bmesh.new()
    cyl(bm, .16, .85, (0, 0, .425), 0, 48)
    cyl(bm, .30, .06, (0, 0, .03), 0, 48)
    box(bm, (.62, .16, .10), (0, 0, .90), 0)
    for s in (-1, 1):
        box(bm, (.08, .16, .42), (s * .27, 0, 1.08), 0)
    part("dish.mount", bm, ["white"], bevel=.01, seg=2)


# ── a 4K television, about 65 inches: the screen (UVs 0..1, facing −Y), a thin black frame, two feet (tv.feet, hidden
#    in a wall of screens). Stands on Z = 0. ──
def make_tv():
    bm = bmesh.new()
    box(bm, (1.452, .028, .822), (0, 0, .531), 0)
    plane(bm, 1.43, .804, (0, -.0141, .531), 1, "-Y")
    part("tv.panel", bm, ["black", "screen"], bevel=.003, seg=2)
    bm = bmesh.new()
    for s in (-1, 1):
        box(bm, (.035, .22, .012), (s * .58, 0, .006), 0)
        box(bm, (.035, .012, .12), (s * .58, .018, .066), 0)
    part("tv.feet", bm, ["anodized"], bevel=.003, seg=2)


# ── a generic early smartphone (2007-sized: 115 × 61 × 11.6 mm), front −Y: a dark glass front with the screen
#    (UVs 0..1), a round button, a camera on the back. ──
def make_phone():
    bm = bmesh.new()
    vs = box(bm, (.061, .0116, .115), (0, 0, 0), 0)
    edges = [e for e in bm.edges if abs(e.verts[0].co.z - e.verts[1].co.z) > .1]
    bmesh.ops.bevel(bm, geom=edges, offset=.009, segments=10, profile=.5, affect="EDGES")
    box(bm, (.0575, .0008, .1105), (0, -.0058, 0), 1)
    plane(bm, .0500, .0750, (0, -.00625, .0035), 2, "-Y")
    cyl(bm, .0055, .0006, (0, -.0063, -.0465), 1, 32, "Y")
    cyl(bm, .0035, .0012, (-.019, .0062, .046), 3, 24, "Y")
    part("phone.body", bm, ["steel", "black", "screen", "anodized"], bevel=.0008, seg=3)


# ── Roman itself: NASA's printable model ("Nancy Grace Roman Space Telescope", NASA 3D Resources, a binary STL in mm,
#    downloaded with the creator's OK 2026-12-09 to renders/roman/downloads/roman-stl/). One fused mesh, so its
#    materials go by place: the solar array's top faces are cells, faces that look back at the model (the barrel's
#    inside, under the array) are black, the rest is the white shell. 544k triangles cut to a quarter. Long axis X,
#    aperture +X, the array up (+Z); centred. roman.antenna marks the high-gain dish, where a beam starts. Scale: 1 mm
#    of the print = 4 cm, which puts the 2.4 m mirror in a barrel about 2.7 m inside (no length is said on screen).
#    Headless only: the import is an operator. The open Blender gets the finished model from its .blend. ──
ROMAN_STL = f"{REPO}/renders/roman/downloads/roman-stl/roman.stl"
ROMAN_SCALE = .04
FROM_BLEND = {"roman"}

def make_roman():
    from mathutils.bvhtree import BVHTree
    bpy.ops.wm.stl_import(filepath=ROMAN_STL)
    src = bpy.context.selected_objects[0]
    dec = src.modifiers.new("decimate", "DECIMATE")
    dec.ratio = .25
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(src.evaluated_get(dg))
    bpy.data.objects.remove(src, do_unlink=True)
    me.name = "roman.body"
    bm = bmesh.new()
    bm.from_mesh(me)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-3)
    lo = Vector((min(v.co.x for v in bm.verts), min(v.co.y for v in bm.verts), min(v.co.z for v in bm.verts)))
    hi = Vector((max(v.co.x for v in bm.verts), max(v.co.y for v in bm.verts), max(v.co.z for v in bm.verts)))
    mid = (lo + hi) / 2
    dish = [v.co.copy() for v in bm.verts if v.co.z > 12]          # mm, the print's frame: the dish and its boom top
    bm.normal_update()
    bvh = BVHTree.FromBMesh(bm)
    for f in bm.faces:
        c, n = f.calc_center_median(), f.normal
        if n.z > .9 and -1.5 < c.z < 6:
            f.material_index = 1                                    # the array's cells
        else:
            hit = bvh.ray_cast(c + n * .05, n, 90.0)
            f.material_index = 2 if hit[0] is not None else 0      # looks back at the model: inside or underneath
    for e in bm.edges:
        e.smooth = not (e.is_manifold and e.calc_face_angle(0) > math.radians(30)) and e.is_manifold
    bmesh.ops.translate(bm, vec=-mid, verts=bm.verts)
    bmesh.ops.scale(bm, vec=(ROMAN_SCALE,) * 3, verts=bm.verts)
    bm.to_mesh(me)
    bm.free()
    for p in me.polygons:
        p.use_smooth = True
    for m in ("white", "solar", "black"):
        me.materials.append(mat(m))
    place("roman.body", me)
    ant = bpy.data.objects.new("roman.antenna", None)
    ant.empty_display_size = .3
    COL.objects.link(ant)
    ant.parent = ROOT
    top = max(dish, key=lambda v: v.z) if dish else hi
    ctr = sum(dish, Vector()) / len(dish) if dish else hi
    ant.location = (Vector((ctr.x, ctr.y, top.z)) - mid) * ROMAN_SCALE


def load_blend(name):
    """The creator's Blender: the finished model from its .blend (an append through bpy.data, no operator)."""
    global COL, ROOT
    old = bpy.data.collections.get(f"roman.{name}")
    if old:
        for ob in list(old.all_objects):
            bpy.data.objects.remove(ob, do_unlink=True)
        bpy.data.collections.remove(old)
    with bpy.data.libraries.load(f"{BLEND}/{name}.blend", link=False) as (src, dst):
        dst.collections = [f"roman.{name}"]
    COL = dst.collections[0]
    SC.collection.children.link(COL)
    ROOT = bpy.data.objects.get(f"roman.{name}")


# ════ the stage ════
# Two halves. In the creator's open Blender, through the addon's timer (model): the scene "Roman", the model's
# collection and a .blend of it; no render, no export, no operator. An export from there, with the context overridden to
# this scene, crashed their Blender on 2026-12-08 (SIGSEGV evaluating the depsgraph). In a headless Blender (bake): the
# model in a stage, a Cycles preview, the GLB. The headless half runs first, so a model that would crash Blender
# crashes only that one.
BLEND = f"{REPO}/renders/roman/blend"
SKY = (.010, .016, .028)
STUDIO, STUDIO_TURN = 3.0, 0   # the studio HDRI's strength and turn (°), picked from test renders 2026-12-08
SC = None


def say(msg):
    print("\n".join("roman: " + line for line in str(msg).splitlines()))


def look(sc):
    """Render settings and the world: the keyframes' navy behind the model; for every other ray Blender's own studio
    HDRI (datafiles/studiolights/world/studio.exr, CC0), so polished faces have a studio to reflect."""
    sc.unit_settings.system = "METRIC"
    sc.render.engine = "CYCLES"
    sc.cycles.samples = 96
    sc.cycles.use_denoising = True
    sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = 1280, 720, 100
    sc.view_settings.view_transform = "AgX"
    w = bpy.data.worlds.get("roman.world") or bpy.data.worlds.new("roman.world")
    w.use_nodes = True
    nt = w.node_tree
    nt.nodes.clear()
    n = nt.nodes.new
    tc, mp, tex = n("ShaderNodeTexCoord"), n("ShaderNodeMapping"), n("ShaderNodeTexEnvironment")
    env, back, lp = n("ShaderNodeBackground"), n("ShaderNodeBackground"), n("ShaderNodeLightPath")
    mix, out = n("ShaderNodeMixShader"), n("ShaderNodeOutputWorld")
    hdri = os.path.join(os.path.dirname(bpy.app.binary_path), "..", "Resources", f"{bpy.app.version[0]}.{bpy.app.version[1]}",
                        "datafiles", "studiolights", "world", "studio.exr")
    tex.image = bpy.data.images.load(os.path.normpath(hdri), check_existing=True)
    mp.inputs["Rotation"].default_value = (0, 0, math.radians(STUDIO_TURN))
    nt.links.new(tc.outputs["Generated"], mp.inputs["Vector"])
    nt.links.new(mp.outputs["Vector"], tex.inputs["Vector"])
    nt.links.new(tex.outputs["Color"], env.inputs["Color"])
    env.inputs["Strength"].default_value = STUDIO
    back.inputs["Color"].default_value = (*SKY, 1)
    nt.links.new(lp.outputs["Is Camera Ray"], mix.inputs["Fac"])
    nt.links.new(env.outputs[0], mix.inputs[1])
    nt.links.new(back.outputs[0], mix.inputs[2])
    nt.links.new(mix.outputs[0], out.inputs["Surface"])
    sc.world = w


def gui_scene():
    """The creator's Blender: the scene "Roman", made and shown once; their own scenes are left as they are."""
    global SC
    sc = bpy.data.scenes.get(SCENE)
    if not sc:
        sc = bpy.data.scenes.new(SCENE)
        look(sc)
        for win in bpy.context.window_manager.windows:
            win.scene = sc
    SC = sc
    return sc


def headless_scene():
    """A headless Blender (--factory-startup): its one scene, emptied, on the GPU."""
    global SC
    sc = bpy.context.scene
    for ob in list(bpy.data.objects):
        bpy.data.objects.remove(ob, do_unlink=True)
    for col in list(bpy.data.collections):
        bpy.data.collections.remove(col)
    sc.name = SCENE
    look(sc)
    try:
        prefs = bpy.context.preferences.addons["cycles"].preferences
        prefs.compute_device_type = "METAL"
        prefs.get_devices()
        for d in prefs.devices:
            d.use = True
        sc.cycles.device = "GPU"
    except Exception as e:
        say(f"cycles device: {e}")
    SC = sc
    return sc


def stage():
    col = bpy.data.collections.get("roman.stage")
    if col:
        return col
    col = bpy.data.collections.new("roman.stage")
    SC.collection.children.link(col)
    for name, colour, strength in (("key", (1, .97, .92), 5.0), ("rim", (.37, .83, 1.0), 9.0), ("top", (.75, .85, 1.0), 1.6)):
        me = bpy.data.meshes.new(f"stage.{name}")
        bm = bmesh.new()
        plane(bm, 1, 1, (0, 0, 0), 0)
        bm.to_mesh(me)
        bm.free()
        m = bpy.data.materials.new(f"stage.{name}")
        m.use_nodes = True
        nt = m.node_tree
        nt.nodes.clear()
        em = nt.nodes.new("ShaderNodeEmission")
        em.inputs["Color"].default_value = (*colour, 1)
        em.inputs["Strength"].default_value = strength
        out = nt.nodes.new("ShaderNodeOutputMaterial")
        nt.links.new(em.outputs[0], out.inputs[0])
        me.materials.append(m)
        ob = bpy.data.objects.new(f"stage.{name}", me)
        ob.visible_camera = False
        col.objects.link(ob)
    cam = bpy.data.objects.new("stage.cam", bpy.data.cameras.new("stage.cam"))
    col.objects.link(cam)
    return col


def begin(name):
    global COL, ROOT
    col = bpy.data.collections.get(f"roman.{name}")
    if col:
        for ob in list(col.all_objects):
            bpy.data.objects.remove(ob, do_unlink=True)
    else:
        col = bpy.data.collections.new(f"roman.{name}")
        SC.collection.children.link(col)
    for me in list(bpy.data.meshes):
        if me.users == 0 and me.name.startswith(f"{name}."):
            bpy.data.meshes.remove(me)
    root = bpy.data.objects.new(f"roman.{name}", None)
    root.empty_display_size = .1
    root["modelRoot"] = True
    col.objects.link(root)
    COL, ROOT = col, root
    return root


def bounds():
    pts = [ob.matrix_world @ Vector(c) for ob in COL.all_objects if ob.type == "MESH" for c in ob.bound_box]
    lo = Vector((min(p.x for p in pts), min(p.y for p in pts), min(p.z for p in pts)))
    hi = Vector((max(p.x for p in pts), max(p.y for p in pts), max(p.z for p in pts)))
    return lo, hi


def preview(name, out=None):
    """Headless only: frame the model from VIEWS[name], light it, render."""
    lo, hi = bounds()
    c, rho = (lo + hi) / 2, max((hi - lo).length / 2, 1e-4)
    el, az = (math.radians(v) for v in VIEWS.get(name, (20, -30)))
    d = Vector((math.sin(az) * math.cos(el), -math.cos(az) * math.cos(el), math.sin(el)))
    cam = bpy.data.objects["stage.cam"]
    cam.data.lens = 50
    dist = rho * 1.18 / math.sin(math.atan(10.125 / 50))
    cam.location = c + d * dist
    cam.rotation_euler = (c - cam.location).to_track_quat("-Z", "Y").to_euler()
    cam.data.clip_start, cam.data.clip_end = dist / 500, dist * 20
    SC.camera = cam
    for key, dirn, size in (("key", (-.75, -.85, .9), 1.6), ("rim", (.95, .75, .45), 1.2), ("top", (.1, -.2, 1.0), 2.0)):
        ob = bpy.data.objects[f"stage.{key}"]
        v = Vector(dirn).normalized()
        ob.location = c + v * rho * 3.2
        ob.rotation_euler = (c - ob.location).to_track_quat("Z", "Y").to_euler()
        ob.scale = (rho * size * 2, rho * size * 2, 1)
    path = out or f"{REPO}/renders/roman/models/{name}.png"
    os.makedirs(os.path.dirname(path), exist_ok=True)
    SC.render.filepath = path
    bpy.ops.render.render(write_still=True)
    return path


def export(name):
    """Headless only: the model's collection as a GLB; latest.json names it, the one it replaces is deleted."""
    stamp = time.strftime("%Y%m%d%H%M")
    rel = f"models/roman-{name}-{stamp}.glb"
    latest = json.load(open(LATEST)) if os.path.exists(LATEST) else {}
    old = latest.get(name)
    vl = bpy.context.view_layer
    for ob in vl.objects:
        ob.select_set(False)
    for ob in COL.all_objects:
        ob.select_set(True)
    bpy.ops.export_scene.gltf(filepath=f"{REPO}/scenes/{rel}", export_format="GLB", use_selection=True, export_apply=True,
                              export_yup=True, export_extras=True, export_cameras=False, export_lights=False)
    if old and old != rel and os.path.exists(f"{REPO}/scenes/{old}"):
        os.remove(f"{REPO}/scenes/{old}")
    latest[name] = rel
    os.makedirs(os.path.dirname(LATEST), exist_ok=True)
    json.dump(latest, open(LATEST, "w"), indent=1)
    dg = bpy.context.evaluated_depsgraph_get()
    tris = 0
    for ob in COL.all_objects:
        if ob.type == "MESH":
            me = ob.evaluated_get(dg).to_mesh()
            me.calc_loop_triangles()
            tris += len(me.loop_triangles)
            ob.evaluated_get(dg).to_mesh_clear()
    return rel, os.path.getsize(f"{REPO}/scenes/{rel}"), tris


def bake(name, do_export=True, from_blend=False):
    """Headless: make the model (or load the creator's edited one from its .blend), preview it, export it."""
    global COL, ROOT
    try:
        headless_scene()
        if from_blend:
            with bpy.data.libraries.load(f"{BLEND}/{name}.blend", link=False) as (src, dst):
                dst.collections = [f"roman.{name}"]
            COL = dst.collections[0]
            SC.collection.children.link(COL)
            ROOT = bpy.data.objects[f"roman.{name}"]
            ROOT.location = (0, 0, 0)
            for m in bpy.data.materials:
                if m.get("roman"):
                    m.name = m["roman"]
        else:
            begin(name)
            globals()[f"make_{name}"]()
        stage()
        bpy.context.view_layer.update()
        line = f"{name}: preview {preview(name)}"
        if do_export:
            rel, size, tris = export(name)
            line += f" · scenes/{rel} ({size // 1024} KB, {tris} tris)"
        if name in FROM_BLEND and not from_blend:
            line += f" · {save(name)}"
        say(line)
    except Exception:
        say(f"{name}: FAILED\n{traceback.format_exc()}")


def save(name):
    """The creator's Blender: the model's collection (with everything it uses) to renders/roman/blend/<name>.blend."""
    col = bpy.data.collections[f"roman.{name}"]
    os.makedirs(BLEND, exist_ok=True)
    path = f"{BLEND}/{name}.blend"
    bpy.data.libraries.write(path, {col}, fake_user=True)
    return path


def model(name):
    """The creator's Blender: build the model in the scene "Roman", show only it, keep a .blend of it."""
    try:
        gui_scene()
        if name in FROM_BLEND:
            load_blend(name)
        else:
            begin(name)
            globals()[f"make_{name}"]()
        for lc in SC.view_layers[0].layer_collection.children:
            if lc.name.startswith("roman."):
                lc.hide_viewport = lc.name != f"roman.{name}"
        kept = f"{BLEND}/{name}.blend" if name in FROM_BLEND else save(name)
        say(f"{name}: in the open Blender (scene {SCENE}, collection roman.{name}) · {kept}")
    except Exception:
        say(f"{name}: FAILED in the open Blender\n{traceback.format_exc()}")
