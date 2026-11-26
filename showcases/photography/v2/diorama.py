"""
The aperture lesson's toy diorama at golden hour (showcases/photography/v2/README.md), built in Blender from found
(Poly Haven, CC0) and free Sketchfab models (CC Attribution, via Objaverse: the toy car, the train, the cabin, the
pines; see CREDITS.md),
lit by a low sun and a sunset sky with warm practical lights (cabin windows, string lights, the train's windows), then
baked to light maps and exported for the lesson's WebGL stage.

The world is the toy town part's own frame: mm, y up, z away from the lens (the lens lies at z -220), the floor at y 0.
Blender gets it in metres with z up: (x, y, z) mm -> (x, -z, y) / 1000.

  Blender -b -P showcases/photography/v2/diorama.py -- preview <view> [--samples 64] [--pct 50] [--dof f/1.4] [--out x.png]
  Blender -b -P showcases/photography/v2/diorama.py -- bake [--samples 384] [--only ground,props,toys,peaks]
  Blender -b -P showcases/photography/v2/diorama.py -- save <file.blend>
Views are the lesson's steps' cameras (views.json, from views.ts). Bake writes scenes/assets/demystifying-aperture/diorama/.
"""
import json
import math
import os
import random
import sys

import bmesh
import bpy
import numpy as np
from mathutils import Matrix, Vector

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, "..", "..", ".."))
DATA = os.path.join(os.environ.get("CS_MOTION_DATA", REPO), "interior")
PH = os.path.join(DATA, "models")
MATS = os.path.join(DATA, "materials")
HDRI = os.path.join(DATA, "hdri")
OUT = os.path.join(REPO, "scenes", "assets", "demystifying-aperture", "diorama")
VIEWS = json.load(open(os.path.join(HERE, "views.json")))
LAYOUT_OUT = os.path.join(HERE, "layout.json")

ARGS = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
MODE = ARGS[0] if ARGS else "preview"


def opt(name, default=None):
    return ARGS[ARGS.index(name) + 1] if name in ARGS else default


MM = 0.001


def L(x, y, z):
    """A point of the town's frame (mm, y up, z away from the lens) in Blender's (m, z up)."""
    return Vector((x * MM, -z * MM, y * MM))


def yaw_q(ry):
    """A turn about the town's y (up) axis, as Blender's z: the town's ry is three.js's rotation.y."""
    return Matrix.Rotation(ry, 4, "Z")


# ---------------------------------------------------------------------------------------------------------------
# the layout: where things stand, in the town's frame (shared with the WebGL part through layout.json)
# ---------------------------------------------------------------------------------------------------------------
def rng(seed):
    """mulberry32, as the old toytown part had it, so the pines stand where they stood (pineNear among them)."""
    a = [seed & 0xFFFFFFFF]

    def nxt():
        a[0] = (a[0] + 0x6D2B79F5) & 0xFFFFFFFF
        t = a[0]
        t = ((t ^ (t >> 15)) * (1 | t)) & 0xFFFFFFFF
        t = (t + (((t ^ (t >> 7)) * (61 | t)) & 0xFFFFFFFF) ^ t) & 0xFFFFFFFF
        return ((t ^ (t >> 14)) & 0xFFFFFFFF) / 4294967296
    return nxt


ROAD = [(-900, 210), (-420, 235), (-80, 300), (220, 470), (400, 760), (450, 1150), (360, 1600), (120, 2150)]
LOOP = {"x": -380, "z": 1060, "rx": 340, "rz": 250}


def catmull(points, n=2000):
    """A centripetal Catmull-Rom through the points (as three.js's CatmullRomCurve3), sampled evenly along its length."""
    P = [np.array(p, float) for p in points]
    pts = [2 * P[0] - P[1]] + P + [2 * P[-1] - P[-2]]
    dense = []
    for i in range(1, len(pts) - 2):
        p0, p1, p2, p3 = pts[i - 1], pts[i], pts[i + 1], pts[i + 2]
        t0 = 0
        t1 = t0 + np.linalg.norm(p1 - p0) ** .5 + 1e-6
        t2 = t1 + np.linalg.norm(p2 - p1) ** .5 + 1e-6
        t3 = t2 + np.linalg.norm(p3 - p2) ** .5 + 1e-6
        for t in np.linspace(t1, t2, 80, endpoint=False):
            a1 = (t1 - t) / (t1 - t0) * p0 + (t - t0) / (t1 - t0) * p1
            a2 = (t2 - t) / (t2 - t1) * p1 + (t - t1) / (t2 - t1) * p2
            a3 = (t3 - t) / (t3 - t2) * p2 + (t - t2) / (t3 - t2) * p3
            b1 = (t2 - t) / (t2 - t0) * a1 + (t - t0) / (t2 - t0) * a2
            b2 = (t3 - t) / (t3 - t1) * a2 + (t - t1) / (t3 - t1) * a3
            dense.append((t2 - t) / (t2 - t1) * b1 + (t - t1) / (t2 - t1) * b2)
    dense.append(P[-1])
    dense = np.array(dense)
    seg = np.linalg.norm(np.diff(dense, axis=0), axis=1)
    s = np.concatenate([[0], np.cumsum(seg)])
    u = np.linspace(0, s[-1], n)
    xs = np.interp(u, s, dense[:, 0])
    zs = np.interp(u, s, dense[:, 1])
    return np.stack([xs, zs], 1)


ROAD_PTS = catmull(ROAD)


def road_at(u, side=0.0):
    """The road's point at u (0 → 1 of its length) and its heading, `side` mm to its left; the heading as a y turn."""
    i = min(len(ROAD_PTS) - 2, int(u * (len(ROAD_PTS) - 1)))
    p, q = ROAD_PTS[i], ROAD_PTS[i + 1]
    t = (q - p) / (np.linalg.norm(q - p) + 1e-9)
    # three.js: o.position = p - t.z*side, p.z + t.x*side; o.rotation.y = atan2(-t.z, t.x)
    return (p[0] - t[1] * side, p[1] + t[0] * side), math.atan2(-t[1], t[0])


def loop_at(a):
    return (LOOP["x"] + math.cos(a) * LOOP["rx"], LOOP["z"] + math.sin(a) * LOOP["rz"])


def loop_heading(a):
    p, q = np.array(loop_at(a)), np.array(loop_at(a + .001))
    t = (q - p) / np.linalg.norm(q - p)
    return math.atan2(-t[1], t[0])


def pines_layout():
    r, out = rng(11), []

    def add(x, z, h):
        out.append((x, z, h, r()))
    add(-250, 430, 210); add(-330, 470, 160)
    add(60, 520, 200); add(132, 585, 150)
    for _ in range(16): add(-1150 + r() * 520, 900 + r() * 1300, 110 + r() * 170)
    for _ in range(14): add(560 + r() * 560, 1250 + r() * 1100, 120 + r() * 180)
    add(-640, 1000, 120); add(-610, 1130, 96); add(-140, 990, 110); add(-120, 1150, 130)
    for _ in range(9): add(-260 + r() * 640, 1750 + r() * 650, 140 + r() * 160)
    add(700, 420, 150); add(780, 470, 110); add(-760, 640, 170)
    return out


CABINS = [(-560, 560, .3, 1.0), (-250, 1120, -.2, .9), (-470, 1180, .4, .85), (-360, 1230, .1, 1.0),
          (560, 520, -.6, 1.0), (640, 990, -.9, .95), (180, 1520, -.3, .9), (430, 1240, -.7, .85)]
PEAKS = [(-1550, 3150, 700, 660), (-860, 3380, 1060, 780), (-100, 3260, 900, 720), (660, 3420, 1160, 830),
         (1380, 3200, 820, 650), (-1180, 2960, 440, 430), (1020, 2960, 470, 450)]
# string lights: poles (x, z, height mm) joined in order by sagging wires with warm bulbs
STRINGS = [
    [(160, 820, 118), (420, 880, 124), (700, 1010, 116)],          # behind the coral car (the shallow focus view)
    [(-700, 1330, 112), (-470, 1390, 120), (-200, 1350, 114)],     # behind the cabins in the loop (light, isolate)
    [(470, 1180, 110), (760, 1300, 118)],                           # by the far cabins on the right
]


# ---------------------------------------------------------------------------------------------------------------
# Blender helpers
# ---------------------------------------------------------------------------------------------------------------
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.unit_settings.system = "METRIC"
    sc.render.engine = "CYCLES"
    prefs = bpy.context.preferences.addons["cycles"].preferences
    prefs.compute_device_type = "METAL"
    prefs.get_devices()
    for d in prefs.devices:
        d.use = True
    sc.cycles.device = "GPU"
    sc.view_settings.view_transform = "AgX"
    sc.view_settings.look = "None"
    sc.render.film_transparent = False
    return sc


def link(o, coll=None):
    (coll or bpy.context.scene.collection).objects.link(o)
    return o


def collection(name):
    c = bpy.data.collections.get(name) or bpy.data.collections.new(name)
    if c.name not in bpy.context.scene.collection.children:
        bpy.context.scene.collection.children.link(c)
    return c


def mesh_obj(name, verts, faces, coll=None, uvs=None, colors=None):
    me = bpy.data.meshes.new(name)
    me.from_pydata([tuple(v) for v in verts], [], faces)
    if uvs is not None:
        uv = me.uv_layers.new(name="UVMap")
        for poly in me.polygons:
            for li in poly.loop_indices:
                uv.data[li].uv = uvs[me.loops[li].vertex_index]
    if colors is not None:
        ca = me.color_attributes.new("Col", "FLOAT_COLOR", "POINT")
        for i, c in enumerate(colors):
            ca.data[i].color = c
    me.update()
    o = bpy.data.objects.new(name, me)
    link(o, coll)
    return o


def tex(path, non_color=False):
    img = bpy.data.images.load(path, check_existing=True)
    if non_color:
        img.colorspace_settings.name = "Non-Color"
    return img


def pbr_set(name, folder, tile_mm, tint=None, rough=None, alpha_attr=None, bump=1.0, hue=None):
    """A Poly Haven texture set on an object's UV map (in mm, divided by the tile's real size)."""
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    n, ln = nt.nodes, nt.links
    bsdf = n["Principled BSDF"]
    base = os.path.join(MATS, folder)
    uvn = n.new("ShaderNodeUVMap"); uvn.uv_map = "UVMap"
    mp = n.new("ShaderNodeMapping")
    mp.inputs["Scale"].default_value = (1000 / tile_mm, 1000 / tile_mm, 1)
    ln.new(uvn.outputs["UV"], mp.inputs["Vector"])
    # a web copy of its colour: 2K for the grass and the road the camera looks along, 1K for the rest, JPEG at 80
    cpath = os.path.join(base, "color.jpg")
    px = 2048 if folder in ("leafy_grass", "dirt_floor") else 1024
    small = os.path.join(base, f"color-web{px}.jpg")
    if not os.path.exists(small):
        os.system(f"sips -Z {px} -s format jpeg -s formatOptions 80 '{cpath}' --out '{small}' >/dev/null 2>&1")
    cpath = small
    col = n.new("ShaderNodeTexImage"); col.image = tex(cpath)
    ln.new(mp.outputs["Vector"], col.inputs["Vector"])
    c_out = col.outputs["Color"]
    if hue is not None or tint is not None:
        hs = n.new("ShaderNodeHueSaturation")
        hs.inputs["Hue"].default_value = hue[0] if hue else .5
        hs.inputs["Saturation"].default_value = hue[1] if hue else 1
        hs.inputs["Value"].default_value = hue[2] if hue else 1
        ln.new(c_out, hs.inputs["Color"]); c_out = hs.outputs["Color"]
        if tint is not None:
            mix = n.new("ShaderNodeMix"); mix.data_type = "RGBA"; mix.blend_type = "MULTIPLY"
            mix.inputs["Factor"].default_value = 1
            ln.new(c_out, mix.inputs[6]); mix.inputs[7].default_value = (*tint, 1)
            c_out = mix.outputs[2]
    ln.new(c_out, bsdf.inputs["Base Color"])
    rp = os.path.join(base, "roughness.jpg")
    if os.path.exists(rp):
        r = n.new("ShaderNodeTexImage"); r.image = tex(rp, True)
        ln.new(mp.outputs["Vector"], r.inputs["Vector"])
        if rough is not None:
            mt = n.new("ShaderNodeMath"); mt.operation = "MULTIPLY"; mt.inputs[1].default_value = rough
            ln.new(r.outputs["Color"], mt.inputs[0]); ln.new(mt.outputs[0], bsdf.inputs["Roughness"])
        else:
            ln.new(r.outputs["Color"], bsdf.inputs["Roughness"])
    npth = os.path.join(base, "normal.jpg")
    if os.path.exists(npth) and bump > 0:
        nm = n.new("ShaderNodeTexImage"); nm.image = tex(npth, True)
        ln.new(mp.outputs["Vector"], nm.inputs["Vector"])
        nmap = n.new("ShaderNodeNormalMap"); nmap.inputs["Strength"].default_value = bump
        ln.new(nm.outputs["Color"], nmap.inputs["Color"]); ln.new(nmap.outputs["Normal"], bsdf.inputs["Normal"])
    if alpha_attr:
        at = n.new("ShaderNodeAttribute"); at.attribute_name = alpha_attr
        ln.new(at.outputs["Alpha"], bsdf.inputs["Alpha"])
    m["set"] = folder
    m["tile_mm"] = tile_mm
    return m


def plain(name, color, rough=.5, metal=0.0, emit=None, strength=0.0, coat=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*color, 1)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    if coat:
        b.inputs["Coat Weight"].default_value = coat
        b.inputs["Coat Roughness"].default_value = .08
    if emit:
        b.inputs["Emission Color"].default_value = (*emit, 1)
        b.inputs["Emission Strength"].default_value = strength
    return m


def kelvin(k):
    """An approximate blackbody colour (linear RGB, max 1) for k kelvin."""
    t = k / 100
    r = 255 if t <= 66 else 329.698727446 * ((t - 60) ** -0.1332047592)
    g = 99.4708025861 * math.log(t) - 161.1195681661 if t <= 66 else 288.1221695283 * ((t - 60) ** -0.0755148492)
    b = 255 if t >= 66 else (0 if t <= 19 else 138.5177312231 * math.log(t - 10) - 305.0447927307)
    c = [max(0, min(255, v)) / 255 for v in (r, g, b)]
    return tuple(v ** 2.2 for v in c)


# ---------------------------------------------------------------------------------------------------------------
# the ground, the road, the track bed, the track
# ---------------------------------------------------------------------------------------------------------------
X0, X1, Z0, Z1 = -2000, 2000, -760, 3900


def dist_to_polyline(px, pz, pts):
    d = np.full(px.shape, 1e9)
    for i in range(0, len(pts) - 1, 4):
        a, b = pts[i], pts[min(i + 4, len(pts) - 1)]
        ab = b - a
        t = np.clip(((px - a[0]) * ab[0] + (pz - a[1]) * ab[1]) / (ab @ ab + 1e-9), 0, 1)
        d = np.minimum(d, np.hypot(px - (a[0] + t * ab[0]), pz - (a[1] + t * ab[1])))
    return d


LOOP_PTS = np.array([loop_at(a) for a in np.linspace(0, 2 * math.pi, 400)])


def height(px, pz):
    """The ground's height (mm) at points: gentle swells away from the road, the track, the lens and the cabins, rising
    under the mountains."""
    px, pz = np.asarray(px, float), np.asarray(pz, float)
    swell = 7 * np.sin(px / 310 + 1.3) * np.sin(pz / 270) + 5 * np.sin(px / 170 - pz / 230) + 3 * np.sin(px / 90 + pz / 130)
    keep = np.ones_like(px)
    for d, r0, r1 in ((dist_to_polyline(px, pz, ROAD_PTS), 80, 220), (dist_to_polyline(px, pz, LOOP_PTS), 60, 180),
                      (np.hypot(px, pz + 220), 220, 420)):
        keep = np.minimum(keep, np.clip((d - r0) / (r1 - r0), 0, 1))
    for (cx, cz, _, _) in CABINS:
        keep = np.minimum(keep, np.clip((np.hypot(px - cx, pz - cz) - 70) / 120, 0, 1))
    rise = np.clip((pz - 2300) / 1000, 0, 1) ** 1.6 * 190
    dip = -10 * np.clip(1 - np.hypot(px, pz + 220) / 300, 0, 1)    # the lens's stone sits a little proud of the turf
    return swell * keep + rise + dip


NX, NZ = 190, 210
_GX, _GZ = np.linspace(X0, X1, NX), np.linspace(Z0, Z1, NZ)
_H = None


def hat(x, z):
    """The ground's height at a point (mm), from the ground's own grid, bilinear."""
    global _H
    if _H is None:
        gx, gz = np.meshgrid(_GX, _GZ)
        _H = height(gx, gz)
    fx = (min(max(x, X0), X1) - X0) / (X1 - X0) * (NX - 1)
    fz = (min(max(z, Z0), Z1) - Z0) / (Z1 - Z0) * (NZ - 1)
    i, j = min(int(fx), NX - 2), min(int(fz), NZ - 2)
    u, v = fx - i, fz - j
    return float(_H[j, i] * (1 - u) * (1 - v) + _H[j, i + 1] * u * (1 - v) + _H[j + 1, i] * (1 - u) * v + _H[j + 1, i + 1] * u * v)


def face_up(o):
    """A sheet's faces turned to face up (a strip's winding depends on which way it was drawn)."""
    me = o.data
    me.update()
    up = sum(p.normal.z * p.area for p in me.polygons)
    if up < 0:
        bm = bmesh.new(); bm.from_mesh(me)
        bmesh.ops.reverse_faces(bm, faces=bm.faces)
        bm.to_mesh(me); bm.free()


def ground(coll):
    nx, nz = NX, NZ
    gx, gz = np.meshgrid(_GX, _GZ)
    hat(0, 0)
    gy = _H
    verts = [L(x, y, z) for x, y, z in zip(gx.ravel(), gy.ravel(), gz.ravel())]
    uvs = [((x - X0) / 1000, (z - Z0) / 1000) for x, z in zip(gx.ravel(), gz.ravel())]
    faces = []
    for j in range(nz - 1):
        for i in range(nx - 1):
            a = j * nx + i
            faces.append((a, a + nx, a + nx + 1, a + 1))
    o = mesh_obj("ground", verts, faces, coll, uvs)
    for p in o.data.polygons:
        p.use_smooth = True
    o.data.materials.append(pbr_set("m_ground", "leafy_grass", 520, hue=(.49, 1.0, .9)))
    o["lightmap"] = "ground"
    return o


def ribbon(name, pts, width, lift, coll, closed=False, rows=(0, .12, .5, .88, 1)):
    """A strip along a polyline (x, z mm), its edges faded out by a colour attribute's alpha."""
    pts = np.asarray(pts, float)
    n = len(pts)
    verts, uvs, cols, faces = [], [], [], []
    s = 0.0
    for i in range(n):
        a, b = pts[max(0, i - 1)], pts[min(n - 1, i + 1)]
        if closed:
            a, b = pts[(i - 1) % n], pts[(i + 1) % n]
        t = (b - a) / (np.linalg.norm(b - a) + 1e-9)
        nrm = np.array([-t[1], t[0]])
        if i:
            s += np.linalg.norm(pts[i] - pts[i - 1])
        for k in rows:
            off = (k - .5) * width
            x, z = pts[i] + nrm * off
            y = hat(x, z) + lift
            verts.append(L(x, y, z))
            uvs.append((s / 1000, (k * width) / 1000))
            cols.append((1, 1, 1, 0.0 if k in (0, 1) else 1.0))
    R = len(rows)
    last = n if closed else n - 1
    for i in range(last):
        j = (i + 1) % n
        for k in range(R - 1):
            faces.append((i * R + k, i * R + k + 1, j * R + k + 1, j * R + k))
    o = mesh_obj(name, verts, faces, coll, uvs, cols)
    face_up(o)
    for p in o.data.polygons:
        p.use_smooth = True
    return o


def track(coll, props):
    loop = np.array([loop_at(a) for a in np.linspace(0, 2 * math.pi, 241)[:-1]])
    bed = ribbon("ballast", loop, 86, .5, coll, closed=True)
    bed.data.materials.append(pbr_set("m_ballast", "gravel_floor", 600, hue=(.5, .7, .85), alpha_attr="Col"))
    bed["lightmap"] = "props"
    # sleepers: one mesh of boxes along the loop
    bm = bmesh.new()
    N = 110
    for i in range(N):
        a = i / N * 2 * math.pi
        x, z = loop_at(a)
        ry = loop_heading(a)
        y = hat(x, z) + 1.8
        m = Matrix.Translation(L(x, y, z)) @ yaw_q(ry)
        bmesh.ops.create_cube(bm, size=1, matrix=m @ Matrix.Diagonal((10 * MM, 46 * MM, 3.2 * MM, 1)))
    me = bpy.data.meshes.new("sleepers"); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new("sleepers", me); link(o, coll)
    o.data.materials.append(pbr_set("m_sleepers", "fine_grained_wood", 260, hue=(.5, .9, .55)))
    o["lightmap"] = "props"
    props.append(o)
    # the rails: two tubes
    for off in (-15, 15):
        pts = []
        for a in np.linspace(0, 2 * math.pi, 361):
            x, z = loop_at(a)
            q = np.array(loop_at(a + .001)) - np.array([x, z]); q /= np.linalg.norm(q)
            px, pz = x - q[1] * off, z + q[0] * off
            pts.append(L(px, hat(px, pz) + 4.6, pz))
        cu = bpy.data.curves.new(f"rail{off}", "CURVE"); cu.dimensions = "3D"
        sp = cu.splines.new("POLY"); sp.points.add(len(pts) - 1)
        for i, p in enumerate(pts):
            sp.points[i].co = (*p, 1)
        sp.use_cyclic_u = True
        cu.bevel_depth = 1.4 * MM; cu.bevel_resolution = 2
        ob = bpy.data.objects.new(f"rail{off}", cu); link(ob, coll)
        bpy.context.view_layer.objects.active = ob
        ob.select_set(True)
        bpy.ops.object.convert(target="MESH")
        ob = bpy.context.view_layer.objects.active
        ob.select_set(False)
        ob.data.materials.append(plain("m_rail", (.55, .55, .56), .32, 1.0))
        ob["lightmap"] = "toys"
        props.append(ob)
    props.append(bed)


# ---------------------------------------------------------------------------------------------------------------
# imported models
# ---------------------------------------------------------------------------------------------------------------
def import_gltf(path):
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=path)
    new = [o for o in bpy.data.objects if o not in before]
    return new


def as_one(objs, name):
    """Imported objects as one mesh object with its transforms applied, its origin at its base's middle."""
    meshes = [o for o in objs if o.type == "MESH"]
    others = [x.name for x in objs if x.type != "MESH"]
    bpy.ops.object.select_all(action="DESELECT")
    for o in meshes:
        o.select_set(True)
    bpy.context.view_layer.objects.active = meshes[0]
    if len(meshes) > 1:
        bpy.ops.object.join()
    o = bpy.context.view_layer.objects.active
    mw = o.matrix_world.copy()
    o.parent = None
    o.matrix_world = mw
    for nm in others:
        x = bpy.data.objects.get(nm)
        if x is not None:
            bpy.data.objects.remove(x, do_unlink=True)
    bpy.ops.object.select_all(action="DESELECT")
    o.select_set(True)
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    o.name = name
    vs = np.array([v.co[:] for v in o.data.vertices])
    lo, hi = vs.min(0), vs.max(0)
    c = Vector(((lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, lo[2]))
    o.data.transform(Matrix.Translation(-c))
    o.location = (0, 0, 0)
    return o, hi - lo


def decimate(o, faces):
    have = len(o.data.polygons)
    if have <= faces:
        return
    mod = o.modifiers.new("dec", "DECIMATE"); mod.ratio = faces / have
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.modifier_apply(modifier=mod.name)


_cache = {}

# The toys, the cabin and the pines: free models found on Sketchfab (CC Attribution, credited in CREDITS.md), fetched
# from Objaverse by fetch_objaverse.py into interior/models/ov-<uid>/. Each: its folder, how many faces it keeps, how it
# is sized ((axis, mm): its length along x, or its height; ("box", (l, w, h)): each way), and the turn that puts its
# front to +x (the town's heading convention), found by eye.
FOUND = {
    "car": ("ov-c844e7417c284edc90ef9ebd52f9f9f9", 40000, ("x", 96), -math.pi / 2),       # Toy Car. High-Poly model, wright_101
    "engine": ("ov-84ca7f756f26443aa8bd925ea6f13d77", 20000, ("x", 112), 0.0),            # Locomotive Toy, Hansalex
    "carriage": ("ov-639fdccaf68e47c39bd7769b4d10aaff", 8000, ("box", (100, 36, 46)), 0.0),  # Passenger Car, Its_Just_Nick
    "cabin": ("ov-526b1eb74e054baf9e25f00a8cd1bc81", 24000, ("x", 98), 0.0),               # Log Cabin, Danciu Cristian-Alexa
    "pine": ("ov-9cde1025662e4954b1f803c2d4bb719d", 3000, ("h", 1000), 0.0),               # Pine Tree low poly, daniel.2U
    "pine2": ("ov-107e3eab9dcb4e29a282c6709178752f", 3000, ("h", 1000), 0.0),              # Low Poly Pine, Afloat Above the World
}


def prototype(key, path, faces, fit, yaw=0.0):
    """A model once, decimated and sized (see FOUND), kept off-scene."""
    if key in _cache:
        return _cache[key]
    objs = import_gltf(path)
    o, size = as_one(objs, f"proto_{key}")
    if yaw:
        o.data.transform(Matrix.Rotation(yaw, 4, "Z"))
    vs = np.array([v.co[:] for v in o.data.vertices]); size = vs.max(0) - vs.min(0)
    decimate(o, faces)
    for c2 in list(o.users_collection):
        c2.objects.unlink(o)
    axis, mm = fit
    if axis == "box":
        o.data.transform(Matrix.Diagonal((mm[0] * MM / size[0], mm[1] * MM / size[1], mm[2] * MM / size[2], 1)))
    else:
        k = (mm * MM) / (size[0] if axis == "x" else size[2] if axis == "h" else size[1])
        o.data.transform(Matrix.Scale(k, 4))
    _cache[key] = o
    return o


def found(key):
    folder, faces, fit, yaw = FOUND[key]
    o = prototype(key, os.path.join(PH, folder, "model.glb"), faces, fit, yaw)
    if not o.get("dressed"):
        DRESS.get(key, lambda o: None)(o)
        o["dressed"] = True
    return o


def upstream_image(sock):
    """The first image texture feeding a socket, through mixes and factors (the glTF importer puts a colour factor
    between a base colour texture and the shader)."""
    seen, todo = set(), [l.from_node for l in sock.links]
    while todo:
        n = todo.pop(0)
        if n in seen:
            continue
        seen.add(n)
        if n.type == "TEX_IMAGE" and n.image:
            return n
        todo += [l.from_node for i in n.inputs for l in i.links]
    return None


def retint_tex(o, lo, hi, dh=0.0, sat=1.0, val=1.0, min_s=.25):
    """A found model's base colour textures turned where their hue lies in [lo, hi) (fractions of a turn, wrapping):
    hue moved by dh, saturation and value scaled."""
    done = set()
    for m in o.data.materials:
        nt = m.node_tree if m else None
        b = next((n for n in nt.nodes if n.type == "BSDF_PRINCIPLED"), None) if nt else None
        src = upstream_image(b.inputs["Base Color"]) if b else None
        if not src or src.image.name in done:
            if b and not b.inputs["Base Color"].links:
                c = b.inputs["Base Color"].default_value
                import colorsys
                h, sv, v = colorsys.rgb_to_hsv(c[0], c[1], c[2])
                if (lo <= h < hi) if lo < hi else (h >= lo or h < hi):
                    r, g, bb = colorsys.hsv_to_rgb((h + dh) % 1, min(1, sv * sat), min(1, v * val))
                    b.inputs["Base Color"].default_value = (r, g, bb, c[3])
            continue
        img = src.image; done.add(img.name)
        w, h = img.size
        px = np.empty(w * h * 4, np.float32); img.pixels.foreach_get(px); px = px.reshape(-1, 4)
        rgb = px[:, :3]
        mx, mn = rgb.max(1), rgb.min(1); d = mx - mn + 1e-8
        hh = np.where(mx == rgb[:, 0], ((rgb[:, 1] - rgb[:, 2]) / d) % 6, np.where(mx == rgb[:, 1], (rgb[:, 2] - rgb[:, 0]) / d + 2, (rgb[:, 0] - rgb[:, 1]) / d + 4)) / 6
        ss = np.where(mx > 0, d / (mx + 1e-8), 0)
        sel = (ss > min_s) & (((hh >= lo) & (hh < hi)) if lo < hi else ((hh >= lo) | (hh < hi)))
        hh = np.where(sel, (hh + dh) % 1, hh); ss = np.where(sel, np.clip(ss * sat, 0, 1), ss); vv = np.where(sel, np.clip(mx * val, 0, 1), mx)
        i = np.floor(hh * 6).astype(int) % 6; f = hh * 6 - np.floor(hh * 6)
        p_, q_, t_ = vv * (1 - ss), vv * (1 - f * ss), vv * (1 - (1 - f) * ss)
        px[:, 0] = np.choose(i, [vv, q_, p_, p_, t_, vv]); px[:, 1] = np.choose(i, [t_, vv, vv, q_, p_, p_]); px[:, 2] = np.choose(i, [p_, p_, t_, vv, vv, q_])
        img.pixels.foreach_set(px.ravel()); img.update(); img.pack()
        print(f"RETINT {o.name} {img.name}: {sel.mean() * 100:.0f}%", flush=True)


def _car(o):
    """The pedal car's weathered red made a toy's glossy red, a touch toward orange, its cream kept."""
    retint_tex(o, .93, .06, dh=.014, sat=1.5, val=1.4, min_s=.2)
    for m in o.data.materials:
        b = next((n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED"), None) if m else None
        if b and "Corpus" in m.name:
            b.inputs["Coat Weight"].default_value = .6; b.inputs["Coat Roughness"].default_value = .06


def _carriage(o):
    """The plain passenger car painted as the engine's train (oxblood lacquer, a black roof by height) and lit inside: a
    warm box within its shell glows through its windows."""
    body = plain("m_carriage", (.62, .16, .025), .3, coat=.6)
    roof = plain("m_carriage_roof", (.03, .03, .03), .45)
    o.data.materials.clear(); o.data.materials.append(body); o.data.materials.append(roof)
    zs = np.array([v.co.z for v in o.data.vertices]); top = zs.max(); h = top - zs.min()
    for p in o.data.polygons:
        p.material_index = 1 if p.center.z > top - h * .16 else 0
    vs = np.array([v.co[:] for v in o.data.vertices]); lo, hi = vs.min(0), vs.max(0)
    bm = bmesh.new(); bm.from_mesh(o.data)
    c = (lo + hi) / 2
    glow = plain("m_carriage_glow", (1, .8, .5), .5, emit=kelvin(2500), strength=9)
    o.data.materials.append(glow)
    m = bmesh.ops.create_cube(bm, size=1, matrix=Matrix.Translation((c[0], c[1], lo[2] + h * .5)) @ Matrix.Diagonal(((hi[0] - lo[0]) * .94, (hi[1] - lo[1]) * .8, h * .36, 1)))
    for f in {f for v in m["verts"] for f in v.link_faces}:
        f.material_index = 2
    bm.to_mesh(o.data); bm.free()


def _cabin(o):
    """The log cabin's glass lit from inside, warm."""
    for m in o.data.materials:
        if m and m.name.split(".")[0] in ("glass", "windows"):
            b = next((n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED"), None)
            if b and m.name.split(".")[0] == "glass":
                b.inputs["Emission Color"].default_value = (*kelvin(2400), 1)
                b.inputs["Emission Strength"].default_value = 7
                b.inputs["Alpha"].default_value = 1
                m.blend_method = "OPAQUE" if hasattr(m, "blend_method") else None


def _pine2(o):
    """The teal pine turned to the other's deep olive green."""
    retint_tex(o, .3, .62, dh=-.16, sat=.75, val=.62, min_s=.15)


DRESS = {"car": _car, "carriage": _carriage, "cabin": _cabin, "pine2": _pine2}


def place(proto, name, x, z, ry=0.0, s=1.0, y=None, coll=None, single=True):
    me = proto.data.copy() if single else proto.data
    o = bpy.data.objects.new(name, me)
    link(o, coll)
    yy = hat(x, z) if y is None else y
    o.matrix_world = Matrix.Translation(L(x, yy, z)) @ yaw_q(ry) @ Matrix.Scale(s, 4)
    return o


# ---------------------------------------------------------------------------------------------------------------
# the parts of the diorama
# ---------------------------------------------------------------------------------------------------------------
def toys(coll, layout):
    # the red toy car close to the lens, a second one (repainted teal on the stage) farther along the road
    car = found("car")
    (x, z), ry = road_at(.3, -10)
    o = place(car, "car", x, z, ry, coll=coll); o["lightmap"] = "toys"; o["gloss"] = .3
    layout["car"] = [x, z, ry]
    (x2, z2), ry2 = road_at(.84, 20)
    o2 = place(car, "car2", x2, z2, ry2, s=.92, coll=coll); o2["lightmap"] = "toys"; o2["gloss"] = .3; o2["recolor"] = "teal"
    layout["car2"] = [x2, z2, ry2]
    # the train on the loop's near side, heading right
    eng, car_ = found("engine"), found("carriage")
    for name, a, proto in (("engine", math.pi * 1.5 + .05, eng), ("carriage1", math.pi * 1.5 - .27, car_), ("carriage2", math.pi * 1.5 - .57, car_)):
        x, z = loop_at(a)
        o = place(proto, name, x, z, loop_heading(a), y=hat(x, z) + 5.2, coll=coll)
        o["lightmap"] = "toys"; o["gloss"] = .3
        layout[name] = [x, z, loop_heading(a)]


def cabins(coll, layout):
    cab = found("cabin")
    layout["cabins"] = []
    for i, (x, z, ry, s) in enumerate(CABINS):
        o = place(cab, f"cabin{i}", x, z, ry + math.pi / 2, s=s, coll=coll)
        o["lightmap"] = "props"
        layout["cabins"].append([x, z, ry, s])
        # the light inside, out through the windows onto the grass
        lamp = bpy.data.lights.new(f"cabinlamp{i}", "POINT"); lamp.energy = 0.55 * s; lamp.color = kelvin(2500); lamp.shadow_soft_size = .012
        lo = bpy.data.objects.new(f"cabinlamp{i}", lamp); link(lo, coll)
        lo.location = L(x, hat(x, z) + 30 * s, z)


def pines(coll, layout):
    proto, proto2 = found("pine"), found("pine2")
    layout["pines"] = []
    for n, (x, z, h, k) in enumerate(pines_layout()):
        o = place(proto if n % 2 == 0 else proto2, f"pine{n}", x, z, k * 6, s=h / 1000, coll=coll)
        o["lightmap"] = "props"
        layout["pines"].append([x, z, h, k])


def peaks(coll, layout):
    """The mountains: faceted toy peaks grown rocky by displacement, snow on their tops and their flat faces."""
    mat = bpy.data.materials.new("m_peak"); mat.use_nodes = True
    nt = mat.node_tree; n, ln = nt.nodes, nt.links
    b = n["Principled BSDF"]
    tc = n.new("ShaderNodeTexCoord")
    rock = n.new("ShaderNodeTexImage"); rock.image = tex(os.path.join(MATS, "cliff_side", "color.jpg")); rock.projection = "BOX"; rock.projection_blend = .3
    mp = n.new("ShaderNodeMapping"); mp.inputs["Scale"].default_value = (2.2, 2.2, 2.2)
    ln.new(tc.outputs["Object"], mp.inputs["Vector"]); ln.new(mp.outputs["Vector"], rock.inputs["Vector"])
    tint = n.new("ShaderNodeHueSaturation"); tint.inputs["Saturation"].default_value = .7; tint.inputs["Value"].default_value = .75
    ln.new(rock.outputs["Color"], tint.inputs["Color"])
    # snow: high up and where the face is flat
    sep = n.new("ShaderNodeSeparateXYZ"); ln.new(tc.outputs["Generated"], sep.inputs["Vector"])
    geo = n.new("ShaderNodeNewGeometry")
    nz = n.new("ShaderNodeSeparateXYZ"); ln.new(geo.outputs["Normal"], nz.inputs["Vector"])
    noise = n.new("ShaderNodeTexNoise"); noise.inputs["Scale"].default_value = 9; ln.new(tc.outputs["Object"], noise.inputs["Vector"])
    hi = n.new("ShaderNodeMath"); hi.operation = "ADD"; ln.new(sep.outputs["Z"], hi.inputs[0])
    nm = n.new("ShaderNodeMath"); nm.operation = "MULTIPLY"; nm.inputs[1].default_value = .25; ln.new(noise.outputs["Fac"], nm.inputs[0]); ln.new(nm.outputs[0], hi.inputs[1])
    flat = n.new("ShaderNodeMath"); flat.operation = "MULTIPLY"; flat.inputs[1].default_value = .55; ln.new(nz.outputs["Z"], flat.inputs[0])
    s2 = n.new("ShaderNodeMath"); s2.operation = "ADD"; ln.new(hi.outputs[0], s2.inputs[0]); ln.new(flat.outputs[0], s2.inputs[1])
    ramp = n.new("ShaderNodeValToRGB"); ramp.color_ramp.elements[0].position = .86; ramp.color_ramp.elements[1].position = .93
    ln.new(s2.outputs[0], ramp.inputs["Fac"])
    mix = n.new("ShaderNodeMix"); mix.data_type = "RGBA"
    ln.new(ramp.outputs["Color"], mix.inputs["Factor"]); ln.new(tint.outputs["Color"], mix.inputs[6]); mix.inputs[7].default_value = (.82, .84, .88, 1)
    ln.new(mix.outputs[2], b.inputs["Base Color"])
    b.inputs["Roughness"].default_value = .85
    layout["peaks"] = []
    for i, (x, z, h, rad) in enumerate(PEAKS):
        bm = bmesh.new()
        seg = 9 + i % 3
        bmesh.ops.create_cone(bm, cap_ends=False, segments=seg, radius1=rad * MM, radius2=0, depth=h * MM, matrix=Matrix.Translation((0, 0, h * MM / 2)))
        me = bpy.data.meshes.new(f"peak{i}"); bm.to_mesh(me); bm.free()
        o = bpy.data.objects.new(f"peak{i}", me); link(o, coll)
        o.location = L(x, hat(x, z) - 20, z)
        o.rotation_euler = (0, 0, i * .7)
        sub = o.modifiers.new("sub", "SUBSURF"); sub.levels = 4; sub.render_levels = 4; sub.subdivision_type = "SIMPLE"
        tx = bpy.data.textures.new(f"peaknoise{i}", "CLOUDS"); tx.noise_scale = .16; tx.noise_depth = 4
        d = o.modifiers.new("disp", "DISPLACE"); d.texture = tx; d.strength = .085; d.mid_level = .5; d.texture_coords = "GLOBAL"
        tx2 = bpy.data.textures.new(f"peakridge{i}", "VORONOI"); tx2.noise_scale = .35; tx2.distance_metric = "DISTANCE"
        d2 = o.modifiers.new("ridge", "DISPLACE"); d2.texture = tx2; d2.strength = .06; d2.texture_coords = "GLOBAL"
        o.data.materials.append(mat)
        o["lightmap"] = "peaks"; o["bakecolor"] = True
        layout["peaks"].append([x, z, h, rad])


def nature(coll, props, layout):
    """Found things: rocks and wildflowers in the landscape's foreground and along the road, a fern, a stump, the
    flat stone the lens lies on."""
    def ph(key):
        d = os.path.join(PH, key)
        return os.path.join(d, next(f for f in os.listdir(d) if f.endswith(".gltf")))
    rock = prototype("rock_moss", ph("rock_moss_set_02"), 4000, ("x", 1))
    stone = prototype("stone", ph("stone_01"), 1500, ("x", 1))
    gaz = prototype("gazania", ph("flower_gazania"), 3500, ("x", 1))
    urs = prototype("ursinia", ph("flower_ursinia"), 3500, ("x", 1))
    fern = prototype("fern", ph("fern_02"), 2500, ("x", 1))
    stump = prototype("stump", ph("tree_stump_01"), 4000, ("x", 1))
    boulder = prototype("boulder", ph("namaqualand_boulder_02"), 8000, ("x", 1))
    R = random.Random(7)
    layout["nature"] = []

    def put(proto, name, x, z, size, ry=None, sink=0.0):
        ry = R.random() * 6.28 if ry is None else ry
        o = place(proto, name, x, z, ry, s=size, coll=coll)
        o.location.z -= sink * MM
        o["lightmap"] = "props"
        props.append(o)
        layout["nature"].append([name, x, z, size, ry])
        return o
    # the lens's stone: a flat slab, its top at the floor (y 0) where the lens lies, a boulder half sunk behind it
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1, calc_uvs=True, matrix=Matrix.Diagonal((300 * MM, 190 * MM, 34 * MM, 1)))
    bmesh.ops.bevel(bm, geom=[e for e in bm.edges], offset=9 * MM, segments=4, affect="EDGES")
    me = bpy.data.meshes.new("lensstone"); bm.to_mesh(me); bm.free()
    st = bpy.data.objects.new("lensstone", me); link(st, coll)
    st.location = L(6, -17, -226); st.rotation_euler = (0, 0, .08)
    st.data.materials.append(pbr_set("m_slab", "aerial_rocks_02", 900, hue=(.5, .35, .42)))
    for p in st.data.polygons:
        p.use_smooth = True
    st["lightmap"] = "props"; props.append(st)
    retint_tex(st, 0, 1, sat=.45, val=.42, min_s=0)          # its rock dark and nearly grey: a slate under a black lens
    put(boulder, "boulder0", -250, -330, 190, ry=1.1, sink=30)
    # wildflowers and rocks in the landscape's foreground (its camera stands at (260, 80, 100) looking along +z)
    for i in range(5):
        put(gaz, f"gazania{i}", 120 + R.random() * 330, 260 + R.random() * 300, 120 + R.random() * 50)
    for i in range(4):
        put(urs, f"ursinia{i}", 140 + R.random() * 320, 230 + R.random() * 360, 110 + R.random() * 50)
    for i in range(4):
        put(rock, f"rock{i}", 160 + R.random() * 300, 300 + R.random() * 260, 70 + R.random() * 60, sink=4)
    for i in range(10):
        put(stone, f"stone{i}", -300 + R.random() * 900, 120 + R.random() * 700, 14 + R.random() * 18, sink=2)
    # along the road's verge and by the cabins
    put(fern, "fern0", -430, 420, 160); put(fern, "fern1", 760, 640, 140); put(fern, "fern2", -690, 980, 130)
    put(stump, "stump0", -620, 430, 70); put(stump, "stump1", 820, 1110, 60)
    put(rock, "rockL", -820, 760, 160, sink=6); put(rock, "rockR", 930, 820, 140, sink=6)


def string_lights(coll, layout):
    wood = pbr_set("m_pole", "fine_grained_wood", 200, hue=(.5, .8, .45))
    wire_m = plain("m_wire", (.02, .02, .02), .6)
    bulb_m = plain("m_bulb", (1, .9, .7), .3, emit=kelvin(2300), strength=60)
    glass = plain("m_bulbglass", (1, .95, .85), .2)
    layout["bulbs"] = []
    layout["poles"] = []
    for si, poles in enumerate(STRINGS):
        for pi, (x, z, h) in enumerate(poles):
            bm = bmesh.new()
            bmesh.ops.create_cone(bm, cap_ends=True, segments=10, radius1=2.6 * MM, radius2=2.2 * MM, depth=h * MM, matrix=Matrix.Translation((0, 0, h * MM / 2)))
            me = bpy.data.meshes.new(f"pole{si}_{pi}"); bm.to_mesh(me); bm.free()
            o = bpy.data.objects.new(f"pole{si}_{pi}", me); link(o, coll)
            o.location = L(x, hat(x, z) - 4, z)
            o.data.materials.append(wood); o["lightmap"] = "props"
            layout["poles"].append([x, z, h])
        for (x0, z0, h0), (x1, z1, h1) in zip(poles, poles[1:]):
            y0, y1 = hat(x0, z0) + h0 - 6, hat(x1, z1) + h1 - 6
            span = math.hypot(x1 - x0, z1 - z0)
            sag = span * .14
            pts = []
            for t in np.linspace(0, 1, 40):
                pts.append((x0 + (x1 - x0) * t, y0 + (y1 - y0) * t - sag * 4 * t * (1 - t), z0 + (z1 - z0) * t))
            cu = bpy.data.curves.new("wire", "CURVE"); cu.dimensions = "3D"
            sp = cu.splines.new("POLY"); sp.points.add(len(pts) - 1)
            for i, p in enumerate(pts):
                sp.points[i].co = (*L(*p), 1)
            cu.bevel_depth = .45 * MM; cu.bevel_resolution = 1
            w = bpy.data.objects.new("wire", cu); link(w, coll)
            w.data.materials.append(wire_m)
            nb = max(7, int(span / 21))
            for b in range(nb):
                t = (b + .5) / nb
                px, py, pz = x0 + (x1 - x0) * t, y0 + (y1 - y0) * t - sag * 4 * t * (1 - t) - 4.5, z0 + (z1 - z0) * t
                bm = bmesh.new()
                bmesh.ops.create_uvsphere(bm, u_segments=10, v_segments=6, radius=2.6 * MM)
                me = bpy.data.meshes.new("bulb"); bm.to_mesh(me); bm.free()
                o = bpy.data.objects.new(f"bulb{si}_{len(layout['bulbs'])}", me); link(o, coll)
                o.location = L(px, py, pz); o.data.materials.append(bulb_m)
                lamp = bpy.data.lights.new("bulblamp", "POINT"); lamp.energy = .05; lamp.color = kelvin(2300); lamp.shadow_soft_size = .003
                lo = bpy.data.objects.new("bulblamp", lamp); link(lo, coll); lo.location = L(px, py - 4, pz)
                layout["bulbs"].append([round(px, 1), round(py, 1), round(pz, 1)])
    del glass


def sky_and_sun(sc):
    """A golden-hour sky and a low warm sun behind the mountains, on the left of the photos (the town's +x: a photo
    looking along +z has +x on its left). The sky is Blender's physical one (multiple scattering) with a dusty air, its
    own sun disc off: the sun lamp gives the crisp long shadows, the sky the warm glow and the blue overhead."""
    sun_el = math.radians(float(opt("--sun-el", 9)))
    sun_az = math.radians(float(opt("--sun-az", 32)))        # from +z (away from the lens) toward +x
    d_town = (math.sin(sun_az) * math.cos(sun_el), math.sin(sun_el), math.cos(sun_az) * math.cos(sun_el))
    d_sun = L(*d_town).normalized()
    world = bpy.data.worlds.new("sky"); sc.world = world; world.use_nodes = True
    n, ln = world.node_tree.nodes, world.node_tree.links
    bg = n["Background"]
    sky = n.new("ShaderNodeTexSky"); sky.sky_type = "MULTIPLE_SCATTERING"
    sky.sun_elevation = sun_el
    sky.sun_rotation = math.atan2(d_sun.x, d_sun.y)           # 0: +y, 90°: +x (measured)
    sky.sun_disc = False
    sky.air_density = float(opt("--air", 1.0)); sky.aerosol_density = float(opt("--dust", 5.5)); sky.ozone_density = 1.0
    ln.new(sky.outputs["Color"], bg.inputs["Color"])
    bg.inputs["Strength"].default_value = float(opt("--sky", .34))
    sun = bpy.data.lights.new("sun", "SUN"); sun.energy = float(opt("--sun", 4.6)); sun.angle = math.radians(1.0)
    sun.color = kelvin(float(opt("--sun-k", 2200)))
    so = bpy.data.objects.new("sun", sun); link(so)
    so.rotation_euler = (-d_sun).to_track_quat("-Z", "Y").to_euler()
    return {"sun": list(d_town), "sky": "multiple scattering", "el": math.degrees(sun_el), "az": math.degrees(sun_az)}


def camera_for(view, pct, dof=None):
    v = VIEWS[view]
    cam = bpy.data.cameras.new("cam"); cam.sensor_fit = "VERTICAL"; cam.angle_y = math.radians(v["fov"])
    cam.clip_start = .001; cam.clip_end = 60
    o = bpy.data.objects.new("cam", cam); link(o)
    eye, tgt, up = L(*v["eye"]), L(*v["target"]), Vector((v["up"][0], -v["up"][2], v["up"][1]))
    fwd = (tgt - eye).normalized()
    right = fwd.cross(up).normalized(); up2 = right.cross(fwd)
    o.matrix_world = Matrix((right, up2, -fwd)).transposed().to_4x4()
    o.location = eye
    if dof:
        n = float(dof.replace("f/", ""))
        cam.dof.use_dof = True
        cam.dof.focus_distance = (tgt - eye).length if view != "shallow" else (L(*VIEWS[view]["target"]) - eye).length
        # the lesson's lens is 50 mm on a toy-sized world; the blur is the photo's, so an aperture by its f-number on a
        # 50 mm lens scaled to the toy town's size (1:50)
        s_m = cam.dof.focus_distance
        sensor_w = 24 * 1824 / 984
        cam.dof.aperture_fstop = (50 ** 2) / ((s_m * 1000 - 50) * .024 * sensor_w) * n / 1.4
        cam.dof.aperture_blades = 9
    sc = bpy.context.scene; sc.camera = o
    if "--haze" in ARGS:
        # the air's warm haze toward the mountains (the WebGL stage draws its own fog; the bake has none)
        vol = bpy.data.materials.new("haze"); vol.use_nodes = True
        nt = vol.node_tree; nt.nodes.remove(nt.nodes["Principled BSDF"])
        pv = nt.nodes.new("ShaderNodeVolumePrincipled"); pv.inputs["Density"].default_value = float(opt("--haze", .12))
        pv.inputs["Color"].default_value = (1.0, .78, .55, 1)
        nt.links.new(pv.outputs[0], nt.nodes["Material Output"].inputs["Volume"])
        bpy.ops.mesh.primitive_cube_add(size=1, location=L(0, 1500, 1600))
        box = bpy.context.active_object; box.name = "haze"; box.scale = (4.2, 5.2, 3.2); box.data.materials.append(vol)
    sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = 1824, 984, int(pct)
    return o


def build():
    sc = reset()
    world = collection("world")
    props = []
    layout = {}
    layout["sky"] = sky_and_sun(sc)
    ground(world)
    rd = ribbon("road", ROAD_PTS[::8], 112, .7, world)
    rd.data.materials.append(pbr_set("m_road", "dirt_floor", 700, hue=(.5, .8, .95), alpha_attr="Col"))
    rd["lightmap"] = "ground2"
    track(world, props)
    toys(world, layout)
    cabins(world, layout)
    pines(world, layout)
    peaks(world, layout)
    nature(world, props, layout)
    string_lights(world, layout)
    # what the lens part's body would shade on its stone: a stand-in cylinder, seen only by the bake
    lens = bpy.data.meshes.new("lensproxy")
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=32, radius1=36 * MM, radius2=36 * MM, depth=78 * MM, matrix=Matrix.Translation((0, 0, 0)))
    bm.to_mesh(lens); bm.free()
    lp = bpy.data.objects.new("lensproxy", lens); link(lp, world)
    lp.location = L(0, 36.6, -220 - 30); lp.rotation_euler = (math.pi / 2, 0, 0)
    lp.data.materials.append(plain("m_lensproxy", (.03, .03, .035), .4))
    lp["proxy"] = True
    # what the lesson points at (the town's anchors, mm): the old part's names, where the new things stand
    cx, cz, _ = layout["car"]; c2x, c2z, _ = layout["car2"]; ex, ez, _ = layout["engine"]
    px_, pz_, ph_, _ = PEAKS[2]
    layout["anchors"] = {
        "car": [round(cx, 1), round(hat(cx, cz) + 22, 1), round(cz, 1)],
        "car2": [round(c2x, 1), round(hat(c2x, c2z) + 22, 1), round(c2z, 1)],
        "train": [round(ex, 1), round(hat(ex, ez) + 34, 1), round(ez, 1)],
        "house": [CABINS[3][0], round(hat(CABINS[3][0], CABINS[3][1]) + 48, 1), CABINS[3][1]],
        "houseTeal": [CABINS[2][0], round(hat(CABINS[2][0], CABINS[2][1]) + 40, 1), CABINS[2][1]],
        "pineNear": [60, round(hat(60, 520) + 106, 1), 520],
        "peak": [px_, round(hat(px_, pz_) - 20 + ph_ * .84, 1), pz_],
    }
    layout["road"] = [[round(float(x), 1), round(float(z), 1)] for x, z in ROAD_PTS[::20]]
    layout["loop"] = LOOP
    layout["grid"] = {"x0": X0, "x1": X1, "z0": Z0, "z1": Z1, "nx": NX, "nz": NZ, "file": "height.bin"}
    os.makedirs(OUT, exist_ok=True)
    (np.round(_H * 10).astype(np.int16)).tofile(os.path.join(OUT, "height.bin"))
    json.dump(layout, open(LAYOUT_OUT, "w"), indent=1)
    json.dump(layout, open(os.path.join(OUT, "layout.json"), "w"))
    return sc


# ---------------------------------------------------------------------------------------------------------------
# the bake: light maps (diffuse light, no colour) for what keeps its own textures, full colour for the mountains
# ---------------------------------------------------------------------------------------------------------------
GROUPS = {"ground": 4096, "props": 4096, "toys": 2048, "peaks": 2048}


def realize(o):
    """An object's modifiers applied, its mesh its own (the peaks' subdivision and displacement)."""
    if o.data.users > 1:
        o.data = o.data.copy()
    if not o.modifiers:
        return
    bpy.ops.object.select_all(action="DESELECT")
    o.select_set(True)
    bpy.context.view_layer.objects.active = o
    for m in list(o.modifiers):
        bpy.ops.object.modifier_apply(modifier=m.name)


def planar_uv(o, name):
    """The ground's light map UV: the ground's own square, (x, z) over its extent, for anything lying on it."""
    me = o.data
    lm = me.uv_layers.get(name) or me.uv_layers.new(name=name)
    mw = o.matrix_world
    for poly in me.polygons:
        for li in poly.loop_indices:
            w = mw @ me.vertices[me.loops[li].vertex_index].co
            x, z = w.x / MM, -w.y / MM
            lm.data[li].uv = ((x - X0) / (X1 - X0), (z - Z0) / (Z1 - Z0))


def atlas_uv(objs, margin=.004):
    """One light map atlas over objects: each unwrapped (smart project) into its own `lightmap` UV map, all packed."""
    for o in objs:
        me = o.data
        lm = me.uv_layers.get("lightmap") or me.uv_layers.new(name="lightmap")
        me.uv_layers.active = lm
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=margin, area_weight=0.0, scale_to_bounds=False)
    bpy.ops.uv.pack_islands(rotate=True, scale=True, margin=margin, shape_method="CONCAVE")
    bpy.ops.object.mode_set(mode="OBJECT")


def bake(group, objs, size, samples, color=False, hide=()):
    sc = bpy.context.scene
    img = bpy.data.images.new(f"bake_{group}", size, size, alpha=False, float_buffer=True)
    img.colorspace_settings.name = "Non-Color" if not color else "Linear Rec.709"
    added = []
    for o in objs:
        me = o.data
        lm = me.uv_layers.get("lightmap") if not color else me.uv_layers[0]
        me.uv_layers.active = lm
        for slot in o.material_slots:
            m = slot.material
            if not m or m.get("bake_node"):
                continue
            t = m.node_tree.nodes.new("ShaderNodeTexImage"); t.image = img
            m.node_tree.nodes.active = t
            m["bake_node"] = t.name
            added.append((m, t))
    for o in hide:
        o.hide_render = True
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    sc.cycles.samples = samples
    sc.render.bake.margin = 8
    passes = {"DIRECT", "INDIRECT"} | ({"COLOR"} if color else set())
    print(f"BAKE {group}: {len(objs)} objects, {size}px, {samples} samples", flush=True)
    bpy.ops.object.bake(type="DIFFUSE", pass_filter=passes, use_clear=True, margin=8)
    for o in hide:
        o.hide_render = False
    for m, t in added:
        m.node_tree.nodes.remove(t)
        del m["bake_node"]
    for o in objs:
        o.data.uv_layers.active = o.data.uv_layers[0]
    px = np.empty(size * size * 4, np.float32)
    img.pixels.foreach_get(px)
    light = px.reshape(size, size, 4)[..., :3].copy()
    # a soft blur: bounce light is smooth, the bake's noise is not (not across the atlas's islands' edges: the margin
    # carries their colour out, so a 1-px blur stays within each)
    for axis in (0, 1):
        light = (np.roll(light, 1, axis) + 2 * light + np.roll(light, -1, axis)) / 4
    os.makedirs(OUT, exist_ok=True)
    if color:
        enc = np.clip(light, 0, 1)
        enc = np.where(enc <= 0.0031308, enc * 12.92, 1.055 * enc ** (1 / 2.4) - 0.055)
        scale = 1.0
    else:
        lum = light @ np.array([.2126, .7152, .0722])
        scale = float(np.percentile(lum[lum > 1e-5], 99.7)) if (lum > 1e-5).any() else 1.0
        enc = np.clip(light / scale, 0, 1)
        enc = np.where(enc <= 0.0031308, enc * 12.92, 1.055 * enc ** (1 / 2.4) - 0.055)
    out = bpy.data.images.new(f"lm_{group}", size, size, alpha=False, float_buffer=False)
    out.colorspace_settings.name = "Non-Color"
    rgba = np.ones((size, size, 4), np.float32); rgba[..., :3] = enc
    out.pixels.foreach_set(rgba.ravel())
    path = os.path.join(OUT, f"lm-{group}.png")
    out.filepath_raw = path; out.file_format = "PNG"; out.save()
    os.system(f"sips -s format jpeg -s formatOptions 90 '{path}' --out '{path[:-4]}.jpg' >/dev/null 2>&1 && rm '{path}'")
    print(f"BAKED {group} scale {scale:.4f} -> {path[:-4]}.jpg", flush=True)
    return {"file": f"lm-{group}.jpg", "intensity": round(scale * math.pi, 5), "color": color}


def sky_hdr(sc):
    cam = bpy.data.cameras.new("pano"); cam.type = "PANO"; cam.panorama_type = "EQUIRECTANGULAR"
    o = bpy.data.objects.new("pano", cam); link(o); o.location = L(0, 60, 600)
    o.rotation_euler = (math.pi / 2, 0, -math.pi / 2)
    hidden = [x for x in sc.objects if x.type in ("MESH", "CURVE") and not x.hide_render]
    for x in hidden:
        x.hide_render = True
    was = (sc.camera, sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage, sc.cycles.samples, sc.render.image_settings.file_format)
    sc.camera = o; sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = 2048, 1024, 100
    sc.cycles.samples = 16
    sc.render.image_settings.file_format = "HDR"
    sc.render.filepath = os.path.join(OUT, "sky.hdr")
    bpy.ops.render.render(write_still=True)
    sc.camera, sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage, sc.cycles.samples, sc.render.image_settings.file_format = was
    for x in hidden:
        x.hide_render = False
    print("SKY sky.hdr", flush=True)


def strip_for_web(o):
    """Only what the stage draws with: base colour (and its alpha); normal and roughness maps dropped but for the
    glossy toys, whose reflections are drawn live."""
    keep_rough = o.get("lightmap") == "toys"
    for slot in o.material_slots:
        m = slot.material
        if not m or m.get("stripped"):
            continue
        nt = m.node_tree
        b = next((n for n in nt.nodes if n.type == "BSDF_PRINCIPLED"), None)
        if b:
            for l in list(b.inputs["Normal"].links):
                nt.links.remove(l)
            if not keep_rough:
                for name in ("Roughness", "Metallic"):
                    for l in list(b.inputs[name].links):
                        nt.links.remove(l)
        m["stripped"] = True


def export_sky(sc, objs):
    """The sky alone as an equirectangular HDR picture (three.js's convention: +x at its middle, -z a quarter to its
    left): the stage's background and the toys' reflections."""
    cam = bpy.data.cameras.new("pano"); cam.type = "PANO"; cam.panorama_type = "EQUIRECTANGULAR"
    o = bpy.data.objects.new("pano", cam); link(o)
    o.location = L(0, 80, 600); o.rotation_euler = (math.pi / 2, 0, -math.pi / 2)
    for m in objs:
        m.hide_render = True
    sc.camera = o
    sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = 2048, 1024, 100
    sc.cycles.samples = 16
    sc.render.image_settings.file_format = "HDR"
    sc.render.filepath = os.path.join(OUT, "sky.hdr")
    bpy.ops.render.render(write_still=True)
    for m in objs:
        m.hide_render = False
    print(f"SKY {sc.render.filepath}", flush=True)


def bake_and_export():
    sc = build()
    if "--test" in ARGS:
        for k in GROUPS:
            GROUPS[k] //= 4
    world = bpy.data.collections["world"]
    objs = [o for o in world.objects if o.type == "MESH"]
    only = set((opt("--only") or ",".join(GROUPS)).split(",")) - {"none"}
    samples = int(opt("--samples", 256))
    for o in objs:
        realize(o)
    groups = {g: [o for o in objs if o.get("lightmap") == g] for g in GROUPS}
    lying = [o for o in objs if o.name in ("road", "ballast")]
    manifest = json.load(open(os.path.join(OUT, "manifest.json"))) if os.path.exists(os.path.join(OUT, "manifest.json")) else {"lightmaps": {}}
    # the ground and what lies on it (the road, the track's bed) share the ground's map, by where they are
    for o in groups["ground"] + lying:
        planar_uv(o, "lightmap")
        o["lightmap"] = "ground"
    if "ground" in only:
        manifest["lightmaps"]["ground"] = bake("ground", groups["ground"], GROUPS["ground"], samples, hide=lying)
    for g in ("props", "toys"):
        members = [o for o in groups[g] if o not in lying]
        if not members:
            continue
        atlas_uv(members)
        if g in only:
            manifest["lightmaps"][g] = bake(g, members, GROUPS[g], samples if g != "toys" else int(samples * 1.5))
    if groups["peaks"]:
        for o in groups["peaks"]:
            me = o.data
            if not me.uv_layers:
                me.uv_layers.new(name="UVMap")
        bpy.ops.object.select_all(action="DESELECT")
        for o in groups["peaks"]:
            o.select_set(True)
        bpy.context.view_layer.objects.active = groups["peaks"][0]
        bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT")
        bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=.004)
        bpy.ops.uv.pack_islands(rotate=True, scale=True, margin=.004)
        bpy.ops.object.mode_set(mode="OBJECT")
        if "peaks" in only:
            manifest["lightmaps"]["peaks"] = bake("peaks", groups["peaks"], GROUPS["peaks"], max(96, samples // 2), color=True)
    # the sky behind everything and what the glossy toys reflect: the world alone, as an equirectangular HDR (its
    # middle along +x, as three.js reads one)
    if "sky" in only or not os.path.exists(os.path.join(OUT, "sky.hdr")):
        sky_hdr(sc)
    export_sky(sc, objs)
    # the export: everything drawn (not the lens's stand-in, the lamps, the camera), with its extras
    for o in objs:
        strip_for_web(o)
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:
        if not o.get("proxy"):
            o.select_set(True)
    glb = os.path.join(OUT, "diorama.glb")
    bpy.ops.export_scene.gltf(filepath=glb, export_format="GLB", use_selection=True, export_texcoords=True, export_normals=True,
                              export_materials="EXPORT", export_image_format="JPEG", export_jpeg_quality=80, export_vertex_color="ACTIVE",
                              export_apply=True, export_yup=True, export_extras=True, export_meshopt_compression_enable=True)
    layout = json.load(open(LAYOUT_OUT))
    manifest.update({"glb": "diorama.glb", "sun": layout["sky"]["sun"], "bulbs": layout["bulbs"], "units": "m, y up; the town's frame / 1000"})
    json.dump(manifest, open(os.path.join(OUT, "manifest.json"), "w"), indent=1)
    print(f"EXPORT {glb} {os.path.getsize(glb) / 1e6:.1f} MB", flush=True)


if __name__ == "__main__":
    if MODE == "bake":
        bake_and_export()
        sys.exit(0)
    sc = build()
    if MODE == "preview":
        view = ARGS[1] if len(ARGS) > 1 else "shallow"
        camera_for(view, opt("--pct", 50), opt("--dof"))
        sc.cycles.samples = int(opt("--samples", 64)); sc.cycles.use_denoising = True
        out = opt("--out", os.path.join(DATA, "boards", "aperture-diorama", f"preview-{view}.png"))
        sc.render.filepath = out
        bpy.ops.render.render(write_still=True)
        print(f"PREVIEW {out}")
    elif MODE == "bake":
        pass
    elif MODE == "save":
        bpy.ops.wm.save_as_mainfile(filepath=ARGS[1])
