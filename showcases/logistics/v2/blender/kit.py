"""
Varden Freight v2's Blender kit (showcases/logistics/PLAN-v2.md, tier 3): the pieces the dioramas and the fleet are
built from, at their real sizes in metres (x east, y north, z up), with bevels so edges catch the light; the materials
the page reads back by name; and the light bake and GLB export every diorama ends with.

Pieces go into an accumulator (Acc): one mesh per group, a material slot per colour, so a yard of a thousand boxes is
one object to bake and one draw per colour in the page.

The light is baked by Cycles (a sun and its sky) into one light map over every static surface (a second UV map,
glTF's TEXCOORD_1), without colour, kept as an 8-bit sRGB image of light / scale: the page multiplies each surface's
own colour by it (three.js's MeshBasicMaterial with lightMap, intensity scale x pi), so a diorama draws studio daylight
with soft shadows and bounce light at the cost of a flat colour. Glass is not baked: the page draws it as glass.
"""
import json
import math
import os
import random

import bmesh
import bpy
import numpy as np
from mathutils import Matrix, Vector

# ---------------------------------------------------------------- scene and materials


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.unit_settings.system = "METRIC"
    MATS.clear()
    return s


def _lin(h):
    h = h.lstrip("#")
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return [x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c]


MATS = {}


def mat(name, hexcol, rough=0.6, metal=0.0, glass=False):
    """A material by name (made once). Glass lets light through for the bake (mostly transparent); the page swaps it."""
    if name in MATS:
        return MATS[name]
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*_lin(hexcol), 1)
    bsdf.inputs["Roughness"].default_value = rough
    bsdf.inputs["Metallic"].default_value = metal
    if glass:
        out = nt.nodes.get("Material Output")
        tr = nt.nodes.new("ShaderNodeBsdfTransparent")
        mix = nt.nodes.new("ShaderNodeMixShader")
        mix.inputs["Fac"].default_value = 0.12
        nt.links.new(tr.outputs[0], mix.inputs[1])
        nt.links.new(bsdf.outputs[0], mix.inputs[2])
        nt.links.new(mix.outputs[0], out.inputs["Surface"])
        m["glass"] = True
    m["hex"] = hexcol
    MATS[name] = m
    return m


def palette():
    P = mat
    return {
        "site": P("site", "#EDF0F3", rough=0.9),
        "court": P("court", "#E2E6EA", rough=0.9),
        "park": P("park", "#E7EAED", rough=0.9),
        "line": P("line", "#FBFCFD", rough=0.8),
        "bay": P("bay", "#C3CAD2", rough=0.9),
        "curb": P("curb", "#D7DCE2", rough=0.9),
        "road": P("road", "#D1D7DD", rough=0.9),
        "wall": P("wall", "#F3F5F7", rough=0.7),
        "joint": P("joint", "#DDE2E7", rough=0.8),
        "roof": P("roof", "#E8EBEE", rough=0.8),
        "hvac": P("hvac", "#CDD3DA", rough=0.5, metal=0.2),
        "steel": P("steel", "#C3CBD4", rough=0.4, metal=0.3),
        "steeldk": P("steeldk", "#8F99A5", rough=0.4, metal=0.3),
        "door": P("door", "#3D4858", rough=0.5),
        "doorframe": P("doorframe", "#F8F9FA", rough=0.6),
        "rubber": P("rubber", "#24282E", rough=0.8),
        "window": P("window", "#5C6E82", rough=0.15, metal=0.1),
        "glass": P("glass", "#DCE8F2", rough=0.05, glass=True),
        "navy": P("navy", "#1F2C45", rough=0.45),
        "white": P("white", "#F2F4F6", rough=0.45),
        "amber": P("amber", "#EE9C2A", rough=0.45),
        "chassis": P("chassis", "#2B2F36", rough=0.6),
        "tire": P("tire", "#1D2025", rough=0.85),
        "rim": P("rim", "#B9C0C8", rough=0.3, metal=0.7),
        "cabglass": P("cabglass", "#2E3A49", rough=0.1),
        "chrome": P("chrome", "#D7DCE1", rough=0.15, metal=0.9),
        "floor": P("floor", "#DADFE4", rough=0.4),
        "lane": P("lane", "#E7B544", rough=0.6),
        "rack": P("rack", "#3D5D8C", rough=0.5, metal=0.2),
        "beamor": P("beamor", "#E5832C", rough=0.5),
        "wood": P("wood", "#C9A878", rough=0.8),
        "box": P("box", "#C9A67B", rough=0.8),
        "wrap": P("wrap", "#EEF1F4", rough=0.35),
        "belt": P("belt", "#505862", rough=0.6),
        "frame": P("frame", "#8E97A2", rough=0.4, metal=0.4),
        "fork": P("fork", "#F0A32C", rough=0.45),
        "leaf": P("leaf", "#9DB28C", rough=0.9),
        "leafdk": P("leafdk", "#7F9A72", rough=0.9),
        "trunk": P("trunk", "#8B7663", rough=0.9),
        "carw": P("carw", "#F2F3F4", rough=0.35),
        "cars": P("cars", "#BCC3CB", rough=0.3, metal=0.4),
        "carg": P("carg", "#8D96A1", rough=0.35, metal=0.3),
        "card": P("card", "#3C4452", rough=0.35, metal=0.2),
        "carn": P("carn", "#2F3C54", rough=0.35, metal=0.2),
        "carglass": P("carglass", "#39424E", rough=0.1),
        "cont_a": P("cont_a", "#5E7C99", rough=0.6),
        "cont_b": P("cont_b", "#B9563F", rough=0.6),
        "cont_c": P("cont_c", "#D9DDE2", rough=0.6),
        "cont_d": P("cont_d", "#3F6E6A", rough=0.6),
        "cont_e": P("cont_e", "#B59E78", rough=0.6),
    }


# ---------------------------------------------------------------- the accumulator

class Acc:
    """Geometry gathered as plain lists, a material slot per material: one object when done. Each piece is built in a
    small bmesh of its own (bmesh operators cost time by the size of the mesh they run on), then copied out."""

    def __init__(self, name):
        self.name, self.mats = name, []
        self.co, self.faces, self.fmat, self.fsmooth = [], [], [], []

    def _mi(self, m):
        if m not in self.mats:
            self.mats.append(m)
        return self.mats.index(m)

    def _take(self, b, m, smooth=False):
        b.verts.index_update()
        n = len(self.co)
        self.co.extend(v.co.to_tuple() for v in b.verts)
        mi = self._mi(m)
        for f in b.faces:
            self.faces.append([n + v.index for v in f.verts])
            self.fmat.append(mi)
            self.fsmooth.append(smooth)
        b.free()

    @staticmethod
    def _bevel(b, bevel, seg):
        if bevel > 0:
            bmesh.ops.bevel(b, geom=list(b.edges), offset=bevel, segments=seg, affect="EDGES", profile=0.5, clamp_overlap=True)

    def box(self, size, loc, m, rz=0.0, bevel=0.0, seg=1, ry=0.0, rx=0.0):
        """A box of size (x, y, z), its base centre at loc (z = its bottom), turned rz about z (then ry, rx)."""
        sx, sy, sz = size
        b = bmesh.new()
        bmesh.ops.create_cube(b, size=1.0)
        bmesh.ops.scale(b, vec=(sx, sy, sz), verts=b.verts)
        bmesh.ops.translate(b, vec=(0, 0, sz / 2), verts=b.verts)
        self._bevel(b, min(bevel, sx / 2.2, sy / 2.2, sz / 2.2) if bevel > 0 else 0, seg)
        M = Matrix.Translation(Vector(loc)) @ Matrix.Rotation(rz, 4, "Z") @ Matrix.Rotation(ry, 4, "Y") @ Matrix.Rotation(rx, 4, "X")
        bmesh.ops.transform(b, matrix=M, verts=b.verts)
        self._take(b, m)

    def cyl(self, r, depth, loc, m, axis="Z", rz=0.0, verts=16, r2=None, smooth=True):
        """A cylinder (or a cone with r2) centred at loc, its axis along x, y or z before the turn rz."""
        b = bmesh.new()
        bmesh.ops.create_cone(b, cap_ends=True, cap_tris=False, segments=verts, radius1=r, radius2=r if r2 is None else r2, depth=depth)
        R = {"Z": Matrix.Identity(4), "X": Matrix.Rotation(math.pi / 2, 4, "Y"), "Y": Matrix.Rotation(math.pi / 2, 4, "X")}[axis]
        bmesh.ops.transform(b, matrix=Matrix.Translation(Vector(loc)) @ Matrix.Rotation(rz, 4, "Z") @ R, verts=b.verts)
        self._take(b, m)

    def beam(self, a, b_, w, m, h=None):
        """A square bar from point a to point b (a truss member, a rail)."""
        a, b_ = Vector(a), Vector(b_)
        d = b_ - a
        b = bmesh.new()
        bmesh.ops.create_cube(b, size=1.0)
        bmesh.ops.scale(b, vec=(d.length, w, h or w), verts=b.verts)
        bmesh.ops.translate(b, vec=(d.length / 2, 0, 0), verts=b.verts)
        q = Vector((1, 0, 0)).rotation_difference(d.normalized())
        bmesh.ops.transform(b, matrix=Matrix.Translation(a) @ q.to_matrix().to_4x4(), verts=b.verts)
        self._take(b, m)

    def poly(self, pts, h, m, z0=0.0):
        """A flat shape (points in x, y, counter-clockwise) raised h metres from z0."""
        b = bmesh.new()
        vs = [b.verts.new((x, y, z0)) for x, y in pts]
        f = b.faces.new(vs)
        ext = bmesh.ops.extrude_face_region(b, geom=[f])
        top = [v for v in ext["geom"] if isinstance(v, bmesh.types.BMVert)]
        bmesh.ops.translate(b, vec=(0, 0, h), verts=top)
        bmesh.ops.recalc_face_normals(b, faces=list(b.faces))
        self._take(b, m)

    def prism(self, prof, width, m, y0=0.0, bevel=0.0, seg=2, M=None, taper=0.0):
        """A side profile (points (x, z), counter-clockwise) extruded `width` across y about y0, edges bevelled: a hood, a
        cab with a raked windshield, a fender. `taper`: how much narrower it is at its top than at its foot (a cab's
        sides leaning in)."""
        b = bmesh.new()
        vs = [b.verts.new((x, y0 - width / 2, z)) for x, z in prof]
        f = b.faces.new(vs)
        ext = bmesh.ops.extrude_face_region(b, geom=[f])
        top = [v for v in ext["geom"] if isinstance(v, bmesh.types.BMVert)]
        bmesh.ops.translate(b, vec=(0, width, 0), verts=top)
        bmesh.ops.recalc_face_normals(b, faces=list(b.faces))
        if taper:
            z0, z1 = min(z for _, z in prof), max(z for _, z in prof)
            for v in b.verts:
                v.co.y = y0 + (v.co.y - y0) * (1 - taper * (v.co.z - z0) / max(1e-6, z1 - z0))
        self._bevel(b, bevel, seg)
        if M is not None:
            bmesh.ops.transform(b, matrix=M, verts=b.verts)
        self._take(b, m)

    def quad(self, pts, m):
        """One face through 3 or 4 points (a glass pane)."""
        b = bmesh.new()
        b.faces.new([b.verts.new(p) for p in pts])
        self._take(b, m)

    def blob(self, loc, r, m, sz=1.15, jitter=0.08, sub=2):
        b = bmesh.new()
        bmesh.ops.create_icosphere(b, subdivisions=sub, radius=r)
        for v in b.verts:
            v.co.z *= sz
            v.co += Vector((random.uniform(-1, 1), random.uniform(-1, 1), random.uniform(-1, 1))) * jitter * r
        bmesh.ops.translate(b, vec=loc, verts=b.verts)
        self._take(b, m, smooth=True)

    def done(self, where=None):
        me = bpy.data.meshes.new(self.name)
        me.from_pydata(self.co, [], self.faces)
        for m in self.mats:
            me.materials.append(m)
        me.polygons.foreach_set("material_index", self.fmat)
        me.polygons.foreach_set("use_smooth", self.fsmooth)
        me.update()
        o = bpy.data.objects.new(self.name, me)
        (where or bpy.context.scene.collection).objects.link(o)
        return o


# ---------------------------------------------------------------- the pieces (each into an Acc)

def wheels(A, M, xs, track, r, w, K):
    for x in xs:
        for s in (-1, 1):
            p = M @ Vector((x, s * track / 2, r))
            rz = M.to_euler().z
            A.cyl(r, w, p, K["tire"], axis="Y", rz=rz, verts=14)
            A.cyl(r * 0.55, w + 0.03, p, K["rim"], axis="Y", rz=rz, verts=10)


def trailer(A, body, loc, rz, K, L=16.2, stripe=None):
    """A 53 ft dry van centred at loc, its rear doors toward +x: the box on its sill, the tandem axles at the back, the
    landing legs near the front."""
    M = Matrix.Translation(Vector(loc)) @ Matrix.Rotation(rz, 4, "Z")
    W, H, z0 = 2.6, 2.75, 1.25
    A.box((L, W, H), M @ Vector((0, 0, z0)), body, rz=rz, bevel=0.07, seg=2)
    A.box((0.06, W - 0.16, H - 0.16), M @ Vector((L / 2 + 0.01, 0, z0 + 0.08)), K["steeldk"] if body is not K["navy"] else K["chassis"], rz=rz)
    A.box((L - 0.6, W - 0.4, 0.3), M @ Vector((0, 0, z0 - 0.3)), K["chassis"], rz=rz)
    if stripe is not None:
        A.box((L - 1.2, W + 0.03, 0.2), M @ Vector((0, 0, z0 + 0.32)), stripe, rz=rz)
    wheels(A, M, [L / 2 - 1.7, L / 2 - 3.0], 1.95, 0.5, 0.55, K)
    A.box((0.25, 2.0, 0.95), M @ Vector((-L / 2 + 3.2, 0, 0.0)), K["chassis"], rz=rz)


def tractor(A, paint, loc, rz, K, sleeper=True, stripe=None):
    """A conventional tractor facing +x before the turn, its rear at loc: hood and fenders, the cab, the sleeper and its
    roof fairing, tanks, wheels."""
    M = Matrix.Translation(Vector(loc)) @ Matrix.Rotation(rz, 4, "Z")
    W = 2.5
    sl = 2.2 if sleeper else 0.0
    A.box((6.6, 1.0, 0.35), M @ Vector((3.2, 0, 0.75)), K["chassis"], rz=rz)
    if sleeper:
        A.box((sl + 0.1, W, 2.75), M @ Vector((1.6 + sl / 2, 0, 1.15)), paint, rz=rz, bevel=0.2, seg=3)
        A.box((1.7, W - 0.1, 0.85), M @ Vector((1.6 + sl / 2 + 0.35, 0, 3.85)), paint, rz=rz, bevel=0.32, seg=3)
    A.box((1.9, W, 2.4), M @ Vector((1.6 + sl + 0.95, 0, 1.2)), paint, rz=rz, bevel=0.24, seg=3)
    A.box((0.1, W - 0.35, 0.9), M @ Vector((1.6 + sl + 1.86, 0, 2.5)), K["cabglass"], rz=rz, ry=-0.3)
    for s in (-1, 1):
        A.box((0.9, 0.06, 0.7), M @ Vector((1.6 + sl + 1.2, s * (W / 2 + 0.005), 2.55)), K["cabglass"], rz=rz)
    A.box((2.3, 2.25, 1.2), M @ Vector((1.6 + sl + 3.0, 0, 1.0)), paint, rz=rz, bevel=0.38, seg=3)
    A.box((0.1, 1.2, 0.95), M @ Vector((1.6 + sl + 4.16, 0, 1.08)), K["chrome"], rz=rz)
    A.box((0.4, 2.5, 0.38), M @ Vector((1.6 + sl + 4.2, 0, 0.55)), K["chrome"], rz=rz, bevel=0.12, seg=2)
    if stripe is not None:
        for s in (-1, 1):
            A.box((3.6, 0.04, 0.2), M @ Vector((1.6 + sl + 1.7, s * (W / 2 + 0.01), 1.55)), stripe, rz=rz)
    for s in (-1, 1):
        A.cyl(0.33, 1.3, M @ Vector((1.6 + sl + 0.55, s * 1.08, 0.78)), K["chrome"], axis="X", rz=rz, verts=14)
    wheels(A, M, [0.3, 1.65, 1.6 + sl + 3.1], 2.0, 0.52, 0.6, K)


def rig(A, body, paint, loc, rz, K, stripe=None, cab=True):
    """A trailer centred at loc (rear doors toward +x before the turn) and the tractor pulling it, facing -x: its fifth
    wheel under the trailer's front, its sleeper a metre clear."""
    trailer(A, body, loc, rz, K, stripe=stripe)
    if cab:
        M = Matrix.Translation(Vector(loc)) @ Matrix.Rotation(rz, 4, "Z")
        tractor(A, paint, M @ Vector((-7.55, 0, 0)), rz + math.pi, K)


def car(A, paint, loc, rz, K, s=1.0):
    M = Matrix.Translation(Vector(loc)) @ Matrix.Rotation(rz, 4, "Z") @ Matrix.Scale(s, 4)
    A.box((4.5 * s, 1.85 * s, 0.72 * s), M @ Vector((0, 0, 0.3)), paint, rz=rz, bevel=0.24 * s, seg=2)
    A.box((2.3 * s, 1.62 * s, 0.55 * s), M @ Vector((-0.25, 0, 0.98)), K["carglass"], rz=rz, bevel=0.2 * s, seg=2)
    A.box((1.8 * s, 1.5 * s, 0.08 * s), M @ Vector((-0.3, 0, 1.5)), paint, rz=rz, bevel=0.03)


def forklift(A, loc, rz, K):
    M = Matrix.Translation(Vector(loc)) @ Matrix.Rotation(rz, 4, "Z")
    A.box((2.2, 1.15, 1.1), M @ Vector((0, 0, 0.25)), K["fork"], rz=rz, bevel=0.12, seg=2)
    A.box((1.2, 1.1, 0.08), M @ Vector((-0.1, 0, 2.15)), K["chassis"], rz=rz)
    for s in (-1, 1):
        A.beam(M @ Vector((0.45, s * 0.5, 1.3)), M @ Vector((0.45, s * 0.5, 2.18)), 0.07, K["chassis"])
        A.beam(M @ Vector((-0.6, s * 0.5, 1.3)), M @ Vector((-0.6, s * 0.5, 2.18)), 0.07, K["chassis"])
    A.box((0.15, 1.0, 2.6), M @ Vector((1.2, 0, 0.1)), K["chassis"], rz=rz)
    A.box((1.2, 0.9, 0.06), M @ Vector((1.85, 0, 0.12)), K["chassis"], rz=rz)


def pallet(A, loc, rz, K, h=1.3, wrap=False):
    M = Matrix.Translation(Vector(loc)) @ Matrix.Rotation(rz, 4, "Z")
    A.box((1.2, 1.0, 0.15), M @ Vector((0, 0, 0)), K["wood"], rz=rz)
    A.box((1.15, 0.95, h), M @ Vector((0, 0, 0.15)), K["wrap"] if wrap else K["box"], rz=rz, bevel=0.03)


def tree(A, loc, s, K):
    x, y, z = loc
    A.cyl(0.22 * s, 2.4 * s, (x, y, z + 1.2 * s), K["trunk"], verts=8)
    A.blob((x, y, z + 4.3 * s), 2.3 * s, K["leaf"] if random.random() < .6 else K["leafdk"])


# ---------------------------------------------------------------- light, bake, export, preview

def daylight(sun_az=150, sun_el=48, strength=4.0, sky=1.0, sky_col=(0.62, 0.72, 0.86)):
    """A sun (its azimuth from north, clockwise, degrees) and a soft sky for Cycles."""
    s = bpy.context.scene
    w = bpy.data.worlds.new("sky")
    s.world = w
    w.use_nodes = True
    bg = w.node_tree.nodes.get("Background")
    bg.inputs["Color"].default_value = (*sky_col, 1)
    bg.inputs["Strength"].default_value = sky
    sun = bpy.data.lights.new("sun", "SUN")
    sun.energy = strength
    sun.angle = math.radians(3.0)
    o = bpy.data.objects.new("sun", sun)
    a, e = math.radians(sun_az), math.radians(sun_el)
    d = Vector((math.sin(a) * math.cos(e), math.cos(a) * math.cos(e), math.sin(e)))   # toward the sun
    o.rotation_euler = d.to_track_quat("Z", "Y").to_euler()
    s.collection.objects.link(o)
    return o


def gpu():
    s = bpy.context.scene
    s.render.engine = "CYCLES"
    try:
        prefs = bpy.context.preferences.addons["cycles"].preferences
        prefs.compute_device_type = "METAL"
        prefs.get_devices()
        for d in prefs.devices:
            d.use = True
        s.cycles.device = "GPU"
    except Exception as e:  # noqa: BLE001
        print("no GPU:", e)


def split_glass(o):
    """The glass faces of an object split off into their own (not baked: the page draws them as glass)."""
    gi = {i for i, m in enumerate(o.data.materials) if m and m.get("glass")}
    if not gi:
        return None
    me = o.data.copy()
    for mesh, keep_glass in ((me, True), (o.data, False)):
        b = bmesh.new()
        b.from_mesh(mesh)
        bmesh.ops.delete(b, geom=[f for f in b.faces if (f.material_index in gi) != keep_glass], context="FACES")
        bmesh.ops.delete(b, geom=[v for v in b.verts if not v.link_faces], context="VERTS")
        b.to_mesh(mesh)
        b.free()
    g = bpy.data.objects.new("glass", me)
    bpy.context.scene.collection.objects.link(g)
    return g


def bake_lightmap(objs, folder, name, size=4096, samples=96, blur=1, margin=4, box_div=48):
    """One light map over the objects (a new UV map 'lightmap', packed together), baked as diffuse light without colour."""
    s = bpy.context.scene
    gpu()
    s.cycles.samples = samples
    s.cycles.use_denoising = False
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:
        me = o.data
        if not me.uv_layers:
            me.uv_layers.new(name="UVMap")
        lm = me.uv_layers.get("lightmap") or me.uv_layers.new(name="lightmap")
        me.uv_layers.active = lm
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    import time
    t0 = time.time()
    # islands by angle (each flat side of a box its own), packed at one texel density (C code: fast for 100k+ faces)
    bpy.ops.uv.smart_project(angle_limit=math.radians(50), island_margin=0.0015, area_weight=0.0, correct_aspect=True, scale_to_bounds=False)
    bpy.ops.uv.pack_islands(rotate=True, margin=0.0015)
    bpy.ops.object.mode_set(mode="OBJECT")
    print(f"UV {time.time() - t0:.1f}s")
    img = bpy.data.images.new("lm_bake", size, size, alpha=False, float_buffer=True)
    img.colorspace_settings.name = "Non-Color"
    added = []
    for o in objs:
        for m in o.data.materials:
            if not m or m.get("lm_node"):
                continue
            t = m.node_tree.nodes.new("ShaderNodeTexImage")
            t.image = img
            m.node_tree.nodes.active = t
            m["lm_node"] = t.name
            added.append((m, t))
    s.render.bake.margin = margin
    bpy.ops.object.bake(type="DIFFUSE", pass_filter={"DIRECT", "INDIRECT"}, use_clear=True, margin=margin)
    for m, t in added:
        m.node_tree.nodes.remove(t)
        del m["lm_node"]
    px = np.empty(size * size * 4, np.float32)
    img.pixels.foreach_get(px)
    light = px.reshape(size, size, 4)[..., :3]
    for axis in (0, 1) * blur:
        light = (np.roll(light, 1, axis) + 2 * light + np.roll(light, -1, axis)) / 4
    lum = light @ np.array([0.2126, 0.7152, 0.0722])
    scale = float(np.percentile(lum[lum > 1e-4], 99.7)) if (lum > 1e-4).any() else 1.0
    enc = np.clip(light / scale, 0, 1)
    enc = np.where(enc <= 0.0031308, enc * 12.92, 1.055 * enc ** (1 / 2.4) - 0.055)
    out = bpy.data.images.new(f"{name}_light", size, size, alpha=False, float_buffer=False)
    out.colorspace_settings.name = "Non-Color"           # the values written are already sRGB-encoded
    rgba = np.ones((size, size, 4), np.float32)
    rgba[..., :3] = enc
    out.pixels.foreach_set(rgba.ravel())
    out.filepath_raw = os.path.join(folder, f"{name}_light.png")
    out.file_format = "PNG"
    out.save()                                             # (made a JPG by the caller)
    for o in objs:
        me = o.data
        me.uv_layers.active = me.uv_layers[0]
        for l in me.uv_layers:
            l.active_render = l.name == me.uv_layers[0].name
    print(f"BAKE {name}: {size}px, {samples} samples, scale {scale:.4f}")
    return {"file": f"{name}_light.jpg", "intensity": round(scale * math.pi, 5), "scale": round(scale, 5)}


def bake_ao(objs, samples=96, dist=1.2, step=0.6):
    """Ambient occlusion baked at each face corner (a colour attribute, glTF's COLOR_0): models lit live by the page get
    their contact shadows from it."""
    s = bpy.context.scene
    gpu()
    s.cycles.samples = samples
    if s.world:
        s.world.light_settings.distance = dist
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:
        # long edges split first: occlusion is read at corners, and a 12 m face with four would smear its dark corners
        # across the whole face
        b = bmesh.new()
        b.from_mesh(o.data)
        for _ in range(6):
            long = [e for e in b.edges if e.calc_length() > step]
            if not long:
                break
            bmesh.ops.subdivide_edges(b, edges=long, cuts=1, use_grid_fill=True)
        b.to_mesh(o.data)
        b.free()
        me = o.data
        c = me.color_attributes.new("Color", "BYTE_COLOR", "CORNER")
        me.color_attributes.active_color = c
        me.color_attributes.render_color_index = me.color_attributes.active_color_index
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.bake(type="AO", target="VERTEX_COLORS", use_clear=True)
    print(f"BAKE ao: {samples} samples, {len(objs)} objects")


def bake_vertex(objs, scale, samples=256):
    """Diffuse light without colour baked at each face corner (a colour attribute, exported as glTF's COLOR_0), divided
    by the light map's scale so both read alike: the page multiplies a surface's colour by it, times the scale."""
    s = bpy.context.scene
    gpu()
    s.cycles.samples = samples
    s.cycles.use_denoising = False
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:
        me = o.data
        f = me.color_attributes.new("lightf", "FLOAT_COLOR", "CORNER")
        me.color_attributes.active_color = f
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.bake(type="DIFFUSE", pass_filter={"DIRECT", "INDIRECT"}, target="VERTEX_COLORS", use_clear=True)
    for o in objs:
        me = o.data
        f = me.color_attributes["lightf"]
        n = len(f.data)
        px = np.empty(n * 4, np.float32)
        f.data.foreach_get("color", px)
        px = px.reshape(n, 4)
        px[:, :3] = np.clip(px[:, :3] / scale, 0, 1)
        px[:, 3] = 1
        c = me.color_attributes.new("Color", "BYTE_COLOR", "CORNER")
        c.data.foreach_set("color", px.ravel())
        me.color_attributes.remove(me.color_attributes["lightf"])
        me.color_attributes.active_color = me.color_attributes["Color"]
        me.color_attributes.render_color_index = me.color_attributes.active_color_index
    print(f"BAKE vertex: {samples} samples")
    return {"scale": round(scale, 5)}


def export(objs, path, anchors=(), extra=None, normals=True):
    """The objects and the anchors (empties) as one GLB (y up)."""
    bpy.ops.object.select_all(action="DESELECT")
    for o in list(objs) + list(anchors):
        o.select_set(True)
    bpy.ops.export_scene.gltf(filepath=path, export_format="GLB", use_selection=True, export_apply=True, export_yup=True,
                              export_texcoords=True, export_normals=normals, export_materials="EXPORT", export_extras=True,
                              export_cameras=False, export_lights=False, export_vertex_color="ACTIVE",
                              export_meshopt_compression_enable=True)
    if extra is not None:
        with open(os.path.splitext(path)[0] + ".json", "w") as f:
            json.dump(extra, f, indent=1)
    print("EXPORT", path, os.path.getsize(path) // 1024, "KB")


def anchor(name, loc):
    o = bpy.data.objects.new(name, None)
    o.location = loc
    bpy.context.scene.collection.objects.link(o)
    return o


def preview(path, cam_loc, look_at, lens=50, res=(1376, 768), samples=12, ortho=0, exposure=-0.6):
    """A Cycles still from a camera (to check the build against the concept before baking); ortho: a plan's width (m)."""
    s = bpy.context.scene
    cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
    cam.data.lens = lens
    if ortho:
        cam.data.type, cam.data.ortho_scale = "ORTHO", ortho
    cam.data.clip_end = 8000
    cam.location = cam_loc
    cam.rotation_euler = (Vector(look_at) - Vector(cam_loc)).to_track_quat("-Z", "Y").to_euler()
    s.collection.objects.link(cam)
    s.camera = cam
    s.render.resolution_x, s.render.resolution_y = res
    gpu()
    s.cycles.samples = samples
    s.cycles.use_denoising = True
    s.view_settings.view_transform = "AgX"
    s.view_settings.exposure = exposure
    s.render.filepath = path
    bpy.ops.render.render(write_still=True)
    bpy.data.objects.remove(cam, do_unlink=True)
