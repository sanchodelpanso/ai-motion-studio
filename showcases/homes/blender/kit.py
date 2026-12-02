"""
Fieldhouse Homes: the kit of modelled pieces (showcases/homes/PLAN.md), built by script, in metres (x right, y back,
z up), each an object named for the page to place: its origin on the floor at the middle of its footprint.

  - found furniture from Poly Haven (CC0; fetch.py puts them in data/polyhaven): joined, thinned where heavy, their
    textures dropped for the look's flat matte colours (each material slot takes the palette colour nearest its
    texture's average, or the one named here);
  - modelled here: the bed with soft bedding, the kitchen run, island, fridge, bath, wardrobe, desk, stair; the tower
    crane; the cab-over tractor and its low-bed trailer; the all-terrain mobile crane in its moving parts (carrier,
    outriggers, turret, four boom sections, the luffing ram, the hook block), the escort pickup, the tracked crawler.

Materials are named for the look (the page reads the name and gives its own matte material): linen, sand, white,
birch, oak, charcoal, steel, concrete, sage, foliage, glass, terra, lamp, rubber.

  /Applications/Blender.app/Contents/MacOS/Blender -b -P showcases/homes/blender/kit.py [-- --machines out.png]
"""
import json
import math
import os
import sys

import bmesh
import bpy
import numpy as np
from mathutils import Matrix, Vector

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, "..", "..", ".."))
PH = os.path.join(ROOT, "data", "polyhaven")
OUT = os.path.join(ROOT, "scenes", "assets", "fieldhouse-homes", "models")

PAL = {
    "linen": "#e6dfd2", "sand": "#d5cbb9", "white": "#f4f1ea", "birch": "#d9c3a0", "oak": "#b99670", "walnut": "#8a6a4c",
    "charcoal": "#4a4744", "steel": "#9b9a96", "concrete": "#c9c6bf", "sage": "#a3ad94", "foliage": "#93a07c",
    "glass": "#d4dcdc", "terra": "#a5503a", "lamp": "#f3e3c2", "rubber": "#2f2d2b", "black": "#2f2e2c", "cream": "#efe9dc",
    "foliage_l": "#a3b572", "foliage_m": "#819b5a", "foliage_d": "#5f7b45", "conifer": "#5e7850", "conifer_d": "#4a6341", "trunk": "#6f5a45", "carpaint": "#b9b7b1", "carpaint2": "#8c9196", "grass": "#a3a66a", "blade": "#7f9070", "stone": "#cfc9bc",
    "skin_a": "#d8ac8b", "skin_b": "#8a5f45", "skin_c": "#bb8763", "hair_a": "#4b3a2f", "hair_b": "#8a5a3a", "hair_c": "#2f2a27", "vest": "#d08a48", "band": "#f2ead6", "helmet": "#f3efe4", "shirt_a": "#8b949a", "shirt_b": "#b9b2a2", "work": "#555b63", "denim": "#5f7086", "chino": "#b8a688", "top_cream": "#e8dfcd", "top_rust": "#ad6745", "top_sage": "#8f9c82",
    "cab": "#f6f4ef", "chassis": "#8a867f", "mast": "#eeebe5", "jib": "#eeebe5", "cable": "#5d5a56", "tank": "#d9d6cf", "tyre": "#66625c", "rim": "#e6e3dc", "trailer": "#b3afa7", "deck": "#dccaa9", "tint": "#9aa6a8", "board": "#f0ebe0", "beacon": "#e0a34a",
}


def lin(h):
    h = h.lstrip("#")
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return [x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c]


MATS = {}


def mat(name):
    if name not in MATS:
        m = bpy.data.materials.new(name)
        m.use_nodes = True
        b = m.node_tree.nodes.get("Principled BSDF")
        b.inputs["Base Color"].default_value = (*lin(PAL[name]), 1)
        b.inputs["Roughness"].default_value = 0.9
        m.diffuse_color = (*lin(PAL[name]), 1)
        MATS[name] = m
    return MATS[name]


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    MATS.clear()


def link(o):
    bpy.context.scene.collection.objects.link(o)
    return o


def obj_from(bm, name, material, smooth=False):
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    o = link(bpy.data.objects.new(name, me))
    me.materials.append(mat(material))
    if smooth:
        for p in me.polygons:
            p.use_smooth = True
    return o


def box(size, loc, material, bevel=0.006, seg=2, smooth=False):
    """A block size (x, y, z) standing with the middle of its base at loc; its edges bevelled."""
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    bmesh.ops.scale(bm, vec=size, verts=bm.verts)
    if bevel > 0:
        b = min(bevel, min(size) * 0.45)
        bmesh.ops.bevel(bm, geom=bm.edges[:], offset=b, segments=seg, affect="EDGES", profile=0.5)
    bmesh.ops.translate(bm, vec=(loc[0], loc[1], loc[2] + size[2] / 2), verts=bm.verts)
    return obj_from(bm, "box", material, smooth)


def soft(size, loc, material, r=0.06, puff=0.0):
    """An upholstered block: rounded all over (a subdivided cube pulled toward a rounded box), puff swells its top."""
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=7, use_grid_fill=True)
    hx, hy, hz = size[0] / 2, size[1] / 2, size[2] / 2
    rr = min(r, hx, hy, hz)
    for v in bm.verts:
        p = Vector((v.co.x * size[0], v.co.y * size[1], v.co.z * size[2]))
        inner = Vector((max(-hx + rr, min(hx - rr, p.x)), max(-hy + rr, min(hy - rr, p.y)), max(-hz + rr, min(hz - rr, p.z))))
        d = p - inner
        if d.length > 1e-9:
            p = inner + d.normalized() * rr
        if puff and p.z > 0:
            k = (1 - (p.x / hx) ** 2) * (1 - (p.y / hy) ** 2)
            p.z += puff * max(0, k)
        v.co = p + Vector((loc[0], loc[1], loc[2] + hz))
    return obj_from(bm, "soft", material, smooth=True)


def cyl(r, h, loc, material, axis="z", seg=20, r2=None, smooth=True):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r, radius2=r if r2 is None else r2, depth=h)
    if axis == "x":
        bmesh.ops.rotate(bm, verts=bm.verts, matrix=Matrix.Rotation(math.pi / 2, 3, "Y"))
    elif axis == "y":
        bmesh.ops.rotate(bm, verts=bm.verts, matrix=Matrix.Rotation(math.pi / 2, 3, "X"))
    off = (0, 0, h / 2) if axis == "z" else (0, 0, 0)
    bmesh.ops.translate(bm, vec=(loc[0] + off[0], loc[1] + off[1], loc[2] + off[2]), verts=bm.verts)
    o = obj_from(bm, "cyl", material, smooth)
    if smooth:
        m = o.modifiers.new("e", "EDGE_SPLIT")
        m.split_angle = math.radians(40)
    return o


def bar(a, b, r, material, seg=8):
    """A round member from a to b."""
    a, b = Vector(a), Vector(b)
    d = b - a
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r, radius2=r, depth=d.length)
    rot = Vector((0, 0, 1)).rotation_difference(d.normalized()).to_matrix()
    bmesh.ops.rotate(bm, verts=bm.verts, matrix=rot)
    bmesh.ops.translate(bm, vec=(a + b) / 2, verts=bm.verts)
    return obj_from(bm, "bar", material, smooth=True)


def join(name, objs):
    """The objects as one, named, with its origin at the world's (the piece's floor point)."""
    objs = [o for o in objs if o]
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:
        o.select_set(True)
        for m in list(o.modifiers):
            bpy.context.view_layer.objects.active = o
            try:
                bpy.ops.object.modifier_apply(modifier=m.name)
            except RuntimeError:
                o.modifiers.remove(m)
    bpy.context.view_layer.objects.active = objs[0]
    if len(objs) > 1:
        bpy.ops.object.join()
    o = bpy.context.view_layer.objects.active
    o.name = name
    o.data.name = name
    return o


PIECES = []


def piece(name, objs):
    o = join(name, objs)
    PIECES.append(o)
    # park each piece on its own spot so the scene reads in Blender; the page uses names, not places
    o.location = (len(PIECES) % 8 * 4.0, len(PIECES) // 8 * 5.0, 0)
    return o


# ---------------------------------------------------------------- found models


def snap(rgb):
    """The palette name nearest a texture's average colour (linear rgb)."""
    r, g, b = rgb
    lum = 0.2126 * r + 0.7152 * g + 0.0722 * b
    if g > r * 1.06 and g > b * 1.1:
        return "foliage"
    warm = r > b * 1.25
    if lum < 0.03:
        return "charcoal"
    if lum < 0.12:
        return "walnut" if warm else "charcoal"
    if lum < 0.3:
        return "oak" if warm else "steel"
    if lum < 0.55:
        return "birch" if warm else "concrete"
    return "linen"


def avg_colour(m):
    if not m or not m.use_nodes:
        return (0.5, 0.5, 0.5)
    b = m.node_tree.nodes.get("Principled BSDF")
    if not b:
        return (0.5, 0.5, 0.5)
    inp = b.inputs["Base Color"]
    if inp.links:
        n = inp.links[0].from_node
        while n and n.type != "TEX_IMAGE" and n.inputs and any(i.links for i in n.inputs):
            n = next(i.links[0].from_node for i in n.inputs if i.links)
        if n and n.type == "TEX_IMAGE" and n.image:
            px = np.array(n.image.pixels[:], dtype=np.float32).reshape(-1, 4)[::37]
            w = px[:, 3:4] + 1e-6
            return tuple((px[:, :3] * w).sum(0) / w.sum())
    return tuple(inp.default_value[:3])


def found(pid, name, colours=None, tris=7000, scale=1.0, rz=0.0):
    """A Poly Haven model as one piece in the look's colours (colours: palette names by material slot, None to snap)."""
    before = set(bpy.data.objects)
    names_before = {x.name for x in bpy.data.objects}
    bpy.ops.import_scene.gltf(filepath=os.path.join(PH, pid, pid + ".gltf"))
    new = [o for o in bpy.data.objects if o.name not in names_before]
    meshes = [o for o in new if o.type == "MESH"]
    bpy.ops.object.select_all(action="DESELECT")
    for o in meshes:
        o.select_set(True)
    bpy.context.view_layer.objects.active = meshes[0]
    bpy.ops.object.parent_clear(type="CLEAR_KEEP_TRANSFORM")
    if len(meshes) > 1:
        bpy.ops.object.join()
    o = bpy.context.view_layer.objects.active
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    keep = o.name
    for nm in [x.name for x in bpy.data.objects if x.name not in names_before and x.name != keep]:
        bpy.data.objects.remove(bpy.data.objects[nm], do_unlink=True)
    n = sum(len(p.vertices) - 2 for p in o.data.polygons)
    if n > tris:
        d = o.modifiers.new("d", "DECIMATE")
        d.ratio = tris / n
        bpy.ops.object.modifier_apply(modifier=d.name)
    for i, slot in enumerate(o.material_slots):
        want = (colours[i] if colours and i < len(colours) and colours[i] else snap(avg_colour(slot.material)))
        slot.material = mat(want)
    # on the floor, centred, turned and sized
    o.data.transform(Matrix.Rotation(rz, 4, "Z") @ Matrix.Scale(scale, 4))
    co = np.array([v.co[:] for v in o.data.vertices])
    lo, hi = co.min(0), co.max(0)
    o.data.transform(Matrix.Translation((-(lo[0] + hi[0]) / 2, -(lo[1] + hi[1]) / 2, -lo[2])))
    for p in o.data.polygons:
        p.use_smooth = True
    o.name = name
    o.data.name = name
    PIECES.append(o)
    o.location = (len(PIECES) % 8 * 4.0, len(PIECES) // 8 * 5.0, 0)
    print("FOUND", name, [s.material.name for s in o.material_slots], "size", np.round(hi - lo, 2), "tris", min(n, tris))
    return o


# ---------------------------------------------------------------- modelled furniture


def bed():
    W, L = 1.8, 2.1
    o = [box((W + 0.08, L + 0.06, 0.26), (0, 0, 0.06), "oak", 0.012)]
    for x in (-W / 2 + 0.05, W / 2 - 0.05):
        for y in (-L / 2 + 0.05, L / 2 - 0.05):
            o.append(box((0.06, 0.06, 0.06), (x, y, 0), "oak", 0.004))
    o.append(box((W + 0.14, 0.06, 1.0), (0, L / 2 + 0.03, 0), "oak", 0.015))                     # the headboard
    o.append(soft((W, L, 0.22), (0, 0, 0.32), "white", 0.07))                                    # the mattress
    o.append(soft((W + 0.06, L * 0.66, 0.1), (0, -L * 0.17, 0.5), "linen", 0.05, puff=0.035))    # the duvet
    o.append(soft((W + 0.07, 0.34, 0.07), (0, L * 0.13, 0.54), "white", 0.035))                  # its fold
    for x in (-0.45, 0.45):
        o.append(soft((0.7, 0.42, 0.14), (x, L / 2 - 0.3, 0.53), "white", 0.07, puff=0.04))      # the pillows
    o.append(soft((W + 0.1, 0.5, 0.035), (0, -L / 2 + 0.38, 0.6), "sage", 0.017))                # a throw
    return piece("bed", o)


def cabinets(x0, n, w, y, material="white", h=0.86, d=0.6, handles=True):
    o = []
    for i in range(n):
        x = x0 + (i + 0.5) * w
        o.append(box((w - 0.006, d, h - 0.1), (x, y, 0.1), material, 0.004))
        if handles:
            o.append(box((w * 0.5, 0.012, 0.012), (x, y - d / 2 - 0.012, h - 0.06), "steel", 0.003))
    o.append(box((n * w, d - 0.06, 0.1), (x0 + n * w / 2, y + 0.03, 0), "charcoal", 0.002))      # the plinth
    return o


def kitchen():
    Lr = 3.0
    o = cabinets(-Lr / 2, 5, Lr / 5, 0)
    o.append(box((Lr + 0.02, 0.64, 0.04), (0, -0.01, 0.86), "concrete", 0.006))                  # the worktop
    o.append(box((0.5, 0.4, 0.012), (-0.75, 0, 0.9), "steel", 0.004))                            # the sink
    o.append(box((0.44, 0.34, 0.006), (-0.75, 0, 0.912), "charcoal", 0.002))
    o += [bar((-0.75, 0.24, 0.9), (-0.75, 0.24, 1.16), 0.012, "steel"), bar((-0.75, 0.24, 1.16), (-0.75, 0.08, 1.2), 0.012, "steel"),
          bar((-0.75, 0.08, 1.2), (-0.75, 0.08, 1.14), 0.012, "steel")]
    o.append(box((0.6, 0.5, 0.012), (0.7, 0, 0.9), "black", 0.003))                              # the hob
    for dx, dy in ((-0.14, -0.11), (0.14, -0.11), (-0.14, 0.12), (0.14, 0.12)):
        o.append(cyl(0.085, 0.004, (0.7 + dx, dy, 0.912), "charcoal", seg=24))
    o.append(box((Lr, 0.02, 0.5), (0, 0.3, 0.9), "linen", 0.002))                                # the splashback
    for z in (1.5, 1.85):
        o.append(box((Lr * 0.72, 0.26, 0.03), (-Lr * 0.14, 0.17, z), "oak", 0.004))              # open shelves
    for x, z, r, h, m in ((-1.1, 1.53, 0.05, 0.14, "linen"), (-0.9, 1.53, 0.04, 0.2, "sage"), (-0.3, 1.53, 0.06, 0.1, "white"),
                          (0.3, 1.53, 0.045, 0.16, "sand"), (-0.6, 1.88, 0.055, 0.13, "white"), (0.1, 1.88, 0.04, 0.22, "charcoal")):
        o.append(cyl(r, h, (x, 0.17, z), m, seg=16))                                             # jars and bowls
    o.append(box((0.6, 0.06, 0.4), (0.7, 0.26, 1.55), "steel", 0.01))                            # the hood
    return piece("kitchen", o)


def fridge():
    o = [box((0.7, 0.66, 2.1), (0, 0, 0), "white", 0.008), box((0.006, 0.01, 1.2), (-0.3, -0.34, 0.75), "steel", 0.002),
         box((0.69, 0.004, 0.006), (0, -0.332, 1.35), "charcoal", 0)]
    return piece("fridge", o)


def island():
    o = cabinets(-0.9, 3, 0.6, 0, "white", 0.86, 0.8, handles=False)
    o.append(box((2.0, 0.95, 0.045), (0, 0, 0.86), "oak", 0.008))
    return piece("island", o)


def bath():
    o = []
    # the basin on its vanity, a mirror
    o += [box((0.8, 0.46, 0.5), (0, 0, 0.3), "oak", 0.006), box((0.84, 0.5, 0.03), (0, 0, 0.8), "white", 0.006),
          soft((0.46, 0.34, 0.1), (0, 0, 0.83), "white", 0.05), bar((0, 0.2, 0.83), (0, 0.2, 1.0), 0.012, "steel"),
          bar((0, 0.2, 1.0), (0, 0.08, 1.02), 0.012, "steel"), box((0.6, 0.02, 0.8), (0, 0.24, 1.15), "glass", 0.004)]
    # the toilet
    o += [soft((0.38, 0.52, 0.36), (1.0, -0.04, 0.02), "white", 0.12), soft((0.36, 0.42, 0.04), (1.0, -0.08, 0.38), "white", 0.02),
          box((0.38, 0.16, 0.42), (1.0, 0.2, 0.34), "white", 0.03)]
    # the shower: a tray, a glass screen, the head on its riser
    o += [box((0.9, 0.9, 0.05), (2.0, 0, 0), "white", 0.01), box((0.012, 0.9, 1.95), (1.55, 0, 0.05), "glass", 0.002),
          bar((2.35, 0.38, 0.05), (2.35, 0.38, 2.05), 0.012, "steel"), bar((2.35, 0.38, 2.05), (2.1, 0.2, 2.05), 0.012, "steel"),
          cyl(0.1, 0.015, (2.1, 0.2, 2.03), "steel", seg=20)]
    return piece("bath", o)


def wardrobe():
    o = [box((1.8, 0.6, 2.2), (0, 0, 0.06), "birch", 0.006), box((1.74, 0.54, 0.06), (0, 0.02, 0), "charcoal", 0.002)]
    for i in range(3):
        x = -0.6 + i * 0.6
        o.append(box((0.592, 0.02, 2.18), (x, -0.31, 0.07), "birch", 0.004))
        o.append(box((0.012, 0.014, 0.9), (x + (0.24 if i != 1 else -0.24), -0.328, 0.7), "charcoal", 0.002))
    return piece("wardrobe", o)


def desk():
    o = [box((1.3, 0.6, 0.03), (0, 0, 0.72), "oak", 0.006)]
    for x in (-0.6, 0.6):
        o += [bar((x, -0.25, 0), (x, -0.25, 0.72), 0.014, "charcoal"), bar((x, 0.25, 0), (x, 0.25, 0.72), 0.014, "charcoal"),
              bar((x, -0.25, 0.7), (x, 0.25, 0.7), 0.012, "charcoal")]
    o += [box((0.34, 0.24, 0.015), (0.2, 0.05, 0.75), "steel", 0.004), box((0.34, 0.012, 0.22), (0.2, 0.17, 0.765), "charcoal", 0.004),
          cyl(0.035, 0.09, (-0.4, 0.12, 0.75), "white", seg=16), box((0.2, 0.28, 0.02), (-0.15, -0.05, 0.75), "linen", 0.003)]
    return piece("desk", o)


def stair():
    """A straight open stair: oak treads between two charcoal stringers, a handrail; 3.0 m rise over 3.6 m."""
    n, rise, run, w = 16, 3.0 / 16, 3.6 / 16, 0.9
    o = []
    for i in range(n):
        o.append(box((run + 0.04, w, 0.04), (-1.8 + (i + 0.5) * run, 0, (i + 1) * rise - 0.04), "oak", 0.006))
    for y in (-w / 2 - 0.02, w / 2 + 0.02):
        o.append(bar((-1.8, y, 0.02), (1.8, y, 3.0 - 0.02), 0.03, "charcoal", seg=4))
    y = -w / 2 - 0.02
    o.append(bar((-1.8, y, 0.95), (1.8, y, 3.95), 0.018, "charcoal"))
    for i in range(0, n + 1, 4):
        x = -1.8 + i * run
        o.append(bar((x, y, i * rise), (x, y, i * rise + 0.95), 0.01, "charcoal"))
    return piece("stair", o)


def rug(name, w, d, material):
    return piece(name, [box((w, d, 0.014), (0, 0, 0), material, 0.006)])


def books():
    import random
    r = random.Random(4)
    o, x = [], -0.4
    while x < 0.38:
        bw, bh = 0.022 + r.random() * 0.03, 0.19 + r.random() * 0.09
        b = box((bw, 0.16 + r.random() * 0.04, bh), (x + bw / 2, 0, 0), r.choice(["linen", "sage", "sand", "charcoal", "terra", "white", "oak"]), 0.002)
        o.append(b)
        x += bw + 0.003
    return piece("books", o)


# ---------------------------------------------------------------- the crane and the truck


def lattice(o, p0, p1, w, n, r_leg, r_web, material, up=(0, 0, 1)):
    """A square lattice boom from p0 to p1, w across, n bays: four chords, zigzag webs on every face."""
    p0, p1 = Vector(p0), Vector(p1)
    ax = (p1 - p0).normalized()
    u = ax.cross(Vector(up))
    if u.length < 1e-6:
        u = Vector((1, 0, 0))
    u.normalize()
    v = ax.cross(u).normalized()
    cs = [(u * sx + v * sy) * w / 2 for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    for c in cs:
        o.append(bar(p0 + c, p1 + c, r_leg, material, seg=6))
    for i in range(n):
        a, b = p0.lerp(p1, i / n), p0.lerp(p1, (i + 1) / n)
        for k in range(4):
            c0, c1 = cs[k], cs[(k + 1) % 4]
            o.append(bar(a + c0, a + c1, r_web, material, seg=5))
            o.append(bar(a + (c0 if i % 2 else c1), b + (c1 if i % 2 else c0), r_web, material, seg=5))
    for k in range(4):
        o.append(bar(p1 + cs[k], p1 + cs[(k + 1) % 4], r_web, material, seg=5))


def crane():
    """A tower crane in the parts the page moves, 19 m to the jib: crane_mast (ballast base and lattice mast, standing on
    the ground at its axis); crane_slew (the slewing ring, cab, tower top, jib along +x and counter-jib, counterweights
    and ties, about the mast's axis at 17.5 m); crane_trolley (on the jib's underside, at its own origin); crane_hook
    (the hook block and hook, its top at its origin). The page swings the top, runs the trolley, hoists the hook and
    draws the cables between them."""
    o = []
    for x, y in ((-1.6, -1.6), (1.6, -1.6), (1.6, 1.6), (-1.6, 1.6)):
        o.append(box((1.5, 1.5, 0.5), (x, y, 0), "concrete", 0.03))
    for a, b in (((-2.2, -2.2, 0.55), (2.2, 2.2, 0.55)), ((-2.2, 2.2, 0.55), (2.2, -2.2, 0.55))):
        o.append(bar(a, b, 0.11, "steel", seg=4))
    lattice(o, (0, 0, 0.5), (0, 0, 17.5), 1.5, 12, 0.05, 0.022, "mast")
    piece("crane_mast", o)
    o = []
    o.append(cyl(1.15, 0.5, (0, 0, 17.5), "charcoal", seg=24))                                   # the slewing ring
    o.append(box((1.3, 1.5, 1.7), (1.0, -0.2, 18.0), "white", 0.04))                             # the cab
    o.append(box((0.03, 1.2, 0.9), (1.66, -0.2, 18.6), "glass", 0.004))
    lattice(o, (0, 0, 18.3), (0, 0, 23.5), 1.0, 4, 0.045, 0.02, "jib")                           # the tower top
    lattice(o, (0.5, 0, 18.6), (17.0, 0, 18.6), 1.0, 14, 0.04, 0.018, "jib", up=(0, 1, 0))        # the jib
    lattice(o, (-0.5, 0, 18.6), (-6.5, 0, 18.6), 1.0, 5, 0.04, 0.018, "jib", up=(0, 1, 0))        # the counter-jib
    for x in (-5.9, -4.9):
        o.append(box((0.8, 1.3, 1.5), (x, 0, 17.0), "concrete", 0.03))                           # the counterweights
    for p in ((16.5, 0, 19.1), (9.0, 0, 19.1), (-6.2, 0, 19.1)):
        o.append(bar((0, 0, 23.5), p, 0.025, "cable", seg=5))                                    # the ties
    piece("crane_slew", o)
    o = [box((1.0, 1.1, 0.3), (0, 0, -0.3), "charcoal", 0.02)]
    for dx in (-0.35, 0.35):
        o.append(cyl(0.09, 1.15, (dx, 0, -0.05), "steel", axis="y", seg=12))                     # its wheels on the chords
    o.append(cyl(0.16, 0.9, (0, 0, -0.42), "steel", axis="y", seg=16))                           # the rope sheave
    piece("crane_trolley", o)
    o = [box((0.5, 0.8, 0.6), (0, 0, -0.6), "terra", 0.04)]                                      # the hook block
    for dy in (-0.22, 0.22):
        o.append(cyl(0.17, 0.08, (0, dy, -0.2), "steel", axis="y", seg=18))                      # its sheaves
    o += [bar((0, 0, -0.6), (0, 0, -1.1), 0.04, "charcoal"), bar((0, 0, -1.1), (0.2, 0, -1.25), 0.04, "charcoal"),
          bar((0.2, 0, -1.25), (0.15, 0, -1.0), 0.04, "charcoal")]
    piece("crane_hook", o)


def wheel(o, x, y, r=0.5, w=0.3):
    o.append(cyl(r, w, (x, y, r), "rubber", axis="y", seg=28))
    o.append(cyl(r * 0.55, w + 0.02, (x, y, r), "steel", axis="y", seg=20))
    o.append(cyl(r * 0.2, w + 0.05, (x, y, r), "charcoal", axis="y", seg=12))


def prism(profile, y0, y1, material, bevel=0.03, seg=3):
    """A side profile [(x, z)…] (anticlockwise seen from -y) pushed across from y0 to y1, its edges bevelled."""
    bm = bmesh.new()
    vs = [bm.verts.new((x, y0, z)) for x, z in profile]
    f = bm.faces.new(vs)
    r = bmesh.ops.extrude_face_region(bm, geom=[f])
    bmesh.ops.translate(bm, vec=(0, y1 - y0, 0), verts=[v for v in r["geom"] if isinstance(v, bmesh.types.BMVert)])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    if bevel > 0:
        bmesh.ops.bevel(bm, geom=bm.edges[:], offset=bevel, segments=seg, affect="EDGES", profile=0.5)
    return obj_from(bm, "prism", material)


# The truck, in parts the page drives: all in the tractor's frame, the kingpin over the origin, the nose toward +x.
# TRUCK: where the page stands the wheels (x along, half-track y, radius), in metres.
TRUCK = {
    "steer": {"x": 3.75, "y": 1.02, "r": 0.52}, "drive": {"x": [0.3, -1.05], "y": 0.92, "r": 0.52},
    "trailer": {"x": [-12.2, -13.5, -14.8], "y": 0.98, "r": 0.4}, "cabPivot": [5.05, 1.1], "bogie": -13.5, "deck": 1.16,
}


def arc(x, r0, r1, a0, a1, y0, y1, material, z=0.52, n=14):
    """A mudguard: a band from angle a0 to a1 (degrees, 0 forward, 90 up) round a wheel at x, radii r0 to r1."""
    pts = [(x + math.cos(math.radians(a0 + (a1 - a0) * i / n)) * r1, z + math.sin(math.radians(a0 + (a1 - a0) * i / n)) * r1) for i in range(n + 1)]
    pts += [(x + math.cos(math.radians(a1 - (a1 - a0) * i / n)) * r0, z + math.sin(math.radians(a1 - (a1 - a0) * i / n)) * r0) for i in range(n + 1)]
    return prism(pts[::-1], y0, y1, material, 0.0)


def wheel_model(name, r, w, dual=False, dish=0.0):
    """A road wheel about the y axis, its outer face toward -y: tyre with shoulder lugs, a steel rim with hand holes,
    a hub and ten nuts (so its turning shows). dual: a second tyre inboard. dish: how far the rim's face sits in."""
    o = []
    ys = [0.0] + ([w + 0.03] if dual else [])
    for y0 in ys:
        bm = bmesh.new()
        prof = [(r * 0.60, -w / 2 + 0.03), (r * 0.88, -w / 2), (r * 0.975, -w / 2 + 0.025), (r, -w / 2 + 0.07), (r, w / 2 - 0.07), (r * 0.975, w / 2 - 0.025), (r * 0.88, w / 2), (r * 0.60, w / 2 - 0.03)]
        vs = [bm.verts.new((x, y + y0, 0)) for x, y in prof]
        es = [bm.edges.new((vs[i], vs[(i + 1) % len(vs)])) for i in range(len(vs))]
        bmesh.ops.spin(bm, geom=vs + es, cent=(0, 0, 0), axis=(0, 1, 0), angle=math.tau, steps=44, use_duplicate=False)
        bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=1e-5)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
        t = obj_from(bm, "tyre", "tyre", smooth=True)
        m = t.modifiers.new("e", "EDGE_SPLIT"); m.split_angle = math.radians(35)
        o.append(t)
        for k in range(22):                                                                     # shoulder lugs
            a = k / 22 * math.tau
            for sy in (-1, 1):
                b_ = box((0.07, 0.05, 0.022), (0, 0, 0), "tyre", 0.004)
                b_.matrix_world = Matrix.Translation((math.cos(a) * (r - 0.004), y0 + sy * (w / 2 - 0.045), math.sin(a) * (r - 0.004))) @ Matrix.Rotation(-a + math.pi / 2, 4, "Y") @ Matrix.Translation((0, 0, -0.011))
                o.append(b_)
    yf = -w / 2 + 0.05 + dish                                                                    # the rim's face
    o.append(cyl(r * 0.61, 0.05, (0, yf + 0.025, 0), "rim", axis="y", seg=40))
    o.append(cyl(r * 0.62, 0.03, (0, -w / 2 + 0.035, 0), "rim", axis="y", seg=40, r2=r * 0.585))  # the rim's lip
    if dish > 0.04:
        bm = bmesh.new()                                                                         # the dish's wall
        bmesh.ops.create_cone(bm, cap_ends=False, segments=40, radius1=r * 0.6, radius2=r * 0.6, depth=dish)
        bmesh.ops.rotate(bm, verts=bm.verts, matrix=Matrix.Rotation(math.pi / 2, 3, "X"))
        bmesh.ops.translate(bm, vec=(0, -w / 2 + 0.05 + dish / 2, 0), verts=bm.verts)
        bmesh.ops.reverse_faces(bm, faces=bm.faces[:])
        o.append(obj_from(bm, "dish", "rim", smooth=True))
    for k in range(8):                                                                           # hand holes
        a = k / 8 * math.tau
        o.append(cyl(r * 0.075, 0.012, (math.cos(a) * r * 0.44, yf - 0.004, math.sin(a) * r * 0.44), "tyre", axis="y", seg=14))
    hub = 0.13 if dish < 0.04 else 0.05
    o.append(cyl(r * 0.24, hub, (0, yf - hub / 2, 0), "rim", axis="y", seg=24))
    o.append(cyl(r * 0.13, 0.04, (0, yf - hub - 0.02, 0), "chassis", axis="y", seg=16))
    for k in range(10):                                                                          # the nuts
        a = k / 10 * math.tau
        o.append(cyl(0.022, 0.035, (math.cos(a) * r * 0.31, yf - 0.02, math.sin(a) * r * 0.31), "chassis", axis="y", seg=6, smooth=False))
    return piece(name, o)


def truck():
    S, D, R = TRUCK["steer"], TRUCK["drive"], TRUCK["trailer"]
    # ---------------- the chassis: rails, cross-members, axles and springs, tanks, mudguards, fifth wheel, light bar
    o = []
    for y in (-0.42, 0.42):
        o.append(box((6.9, 0.08, 0.26), (1.55, y, 0.78), "chassis", 0.008))
    for x in (-1.75, -0.4, 1.2, 2.6, 4.6):
        o.append(box((0.1, 0.84, 0.18), (x, 0, 0.8), "chassis", 0.008))
    o.append(bar((S["x"], -0.95, 0.52), (S["x"], 0.95, 0.52), 0.06, "chassis"))                  # the front axle beam
    for x in D["x"]:
        o.append(bar((x, -0.8, 0.52), (x, 0.8, 0.52), 0.09, "chassis"))
        o.append(cyl(0.2, 0.3, (x, 0, 0.52), "chassis", axis="x", seg=16))                        # the differential
    for sy in (-1, 1):
        for i in range(4):                                                                       # leaf springs
            o.append(box((1.5 - i * 0.28, 0.08, 0.022), (S["x"], sy * 0.6, 0.6 + i * 0.024), "chassis", 0.003))
        o.append(box((1.9, 0.07, 0.07), (-0.38, sy * 0.6, 0.6), "chassis", 0.01))                 # the bogie's beam
        o.append(cyl(0.34, 1.5, (1.95, sy * 0.86, 0.66), "tank", axis="x", seg=28))               # the fuel tank
        for dx in (-0.45, 0.45):
            o.append(cyl(0.348, 0.05, (1.95 + dx, sy * 0.86, 0.66), "chassis", axis="x", seg=28))  # its straps
        o.append(cyl(0.05, 0.08, (2.3, sy * 0.86, 1.0), "chassis", seg=12))                       # its cap
        o.append(arc(D["x"][0], 0.6, 0.64, 20, 160, sy * 0.92 - 0.36, sy * 0.92 + 0.36, "chassis"))    # the drive mudguards
        o.append(arc(D["x"][1], 0.6, 0.64, 20, 200, sy * 0.92 - 0.36, sy * 0.92 + 0.36, "chassis"))
        o.append(box((0.03, 0.6, 0.42), (-1.72, sy * 0.92, 0.3), "chassis", 0.004))               # mud flaps
        o.append(box((0.06, 0.34, 0.14), (-1.95, sy * 0.86, 0.72), "terra", 0.015))               # tail lamps
    o.append(box((0.08, 2.4, 0.16), (-1.93, 0, 0.7), "chassis", 0.015))                           # the light bar
    o.append(box((1.0, 0.9, 0.1), (0, 0, 1.04), "chassis", 0.02))                                 # the fifth wheel's base
    o.append(cyl(0.52, 0.07, (0, 0, 1.14), "chassis", seg=28))                                    # its plate
    o.append(box((0.9, 0.5, 0.5), (2.9, -0.86, 0.5), "chassis", 0.02))                            # the battery box
    for y in (-0.2, 0.2):
        o.append(cyl(0.13, 0.9, (1.0, y, 1.14), "tank", axis="y", seg=16))                        # air tanks
    piece("truck_chassis", o)

    # ---------------- the cab: one raked shell, glass, doors, steps, arches, bumper, lamps, visor, mirrors, stack
    o = []
    x0, x1, z0, z1 = 2.72, 5.02, 1.12, 3.72
    shell = [(x0, z0), (x1 - 0.1, z0), (x1, z0 + 0.14), (x1, 2.35), (x1 - 0.36, z1 - 0.12), (x1 - 0.55, z1), (x0, z1)]
    o.append(prism(shell, -1.24, 1.24, "cab", 0.1, 5))
    o.append(prism([(x1 + 0.012, 2.42), (x1 - 0.33, z1 - 0.2), (x1 - 0.36, z1 - 0.2), (x1 - 0.018, 2.42)], -1.1, 1.1, "tint", 0.0))   # the screen
    o.append(bar((x1 + 0.03, -0.9, 2.44), (x1 + 0.03, -0.2, 2.6), 0.012, "chassis")); o.append(bar((x1 + 0.03, 0.2, 2.44), (x1 + 0.03, 0.9, 2.6), 0.012, "chassis"))  # wipers
    o.append(prism([(x1 - 0.5, z1 - 0.02), (x1 - 0.1, z1 - 0.2), (x1 - 0.08, z1 - 0.14), (x1 - 0.5, z1 + 0.06)], -1.2, 1.2, "chassis", 0.012, 1))  # the visor
    o.append(box((0.07, 1.7, 0.62), (x1, 0, 1.5), "chassis", 0.02))                               # the grille
    for i in range(5):
        o.append(box((0.03, 1.62, 0.04), (x1 + 0.045, 0, 1.58 + i * 0.11), "rim", 0.008))
    o.append(box((0.03, 0.5, 0.1), (x1 + 0.04, 0, 2.2), "chassis", 0.01))                         # the badge plate, blank
    o.append(box((0.3, 2.5, 0.42), (x1 - 0.05, 0, 0.5), "cab", 0.07, seg=4))                      # the bumper
    o.append(box((0.06, 1.2, 0.2), (x1 + 0.11, 0, 0.6), "chassis", 0.02))
    for sy in (-1, 1):
        y = sy * 1.245
        o.append(box((0.07, 0.4, 0.2), (x1 + 0.1, sy * 0.95, 0.62), "lamp", 0.03))                # head lamps
        o.append(box((0.05, 0.12, 0.2), (x1 + 0.1, sy * 1.18, 0.62), "terra", 0.02))              # indicators
        o.append(box((1.1, 0.016, 1.0), (4.2, y, 2.38), "tint", 0.012))                           # the door glass
        o.append(box((1.24, 0.014, 2.3), (4.2, y, 1.2), "cab", 0.014))                            # the door
        o.append(box((0.18, 0.03, 0.045), (3.78, sy * 1.262, 2.2), "chassis", 0.008))             # its handle
        o.append(box((0.5, 0.016, 0.7), (3.12, y, 2.5), "tint", 0.012))                           # the sleeper's window
        o.append(bar((x1 - 0.42, sy * 1.25, 3.1), (x1 - 0.2, sy * 1.52, 3.1), 0.02, "chassis"))    # mirror arms
        o.append(bar((x1 - 0.42, sy * 1.25, 2.3), (x1 - 0.2, sy * 1.52, 2.3), 0.02, "chassis"))
        o.append(box((0.08, 0.22, 0.6), (x1 - 0.2, sy * 1.55, 2.4), "chassis", 0.03))
        o.append(arc(S["x"], 0.62, 0.72, 0, 180, y - sy * 0.17 - 0.19, y - sy * 0.17 + 0.19, "cab"))     # the wheel arch
        o.append(prism([(x0, 0.62), (S["x"] - 0.72, 0.62), (S["x"] - 0.72, z0 + 0.02), (x0, z0 + 0.02)], y - 0.03, y + 0.03, "cab", 0.012, 1))  # the skirt behind the arch
        for k in range(3):
            o.append(box((0.5, 0.24, 0.045), (x0 + 0.34, sy * 1.13, 0.5 + k * 0.26), "rim", 0.01))  # the steps
        o.append(prism([(x0 - 0.3, z0 + 0.2), (x0, z0 + 0.2), (x0, z1 - 0.05), (x0 - 0.3, z1 - 0.3)], y - 0.02, y + 0.02, "cab", 0.012, 1))   # side fairings
        o.append(cyl(0.07, 0.1, (x0 + 1.0, sy * 0.6, z1 + 0.17), "beacon", seg=14))   # beacons
    o.append(box((0.1, 1.5, 0.05), (x0 + 1.0, 0, z1 + 0.12), "chassis", 0.01))                     # the beacon bar
    for y in (-0.6, 0.6):
        o.append(bar((x0 + 1.0, y, z1), (x0 + 1.0, y, z1 + 0.14), 0.02, "chassis"))
    o.append(prism([(x0 + 0.1, z1), (x1 - 0.75, z1), (x0 + 0.1, z1 + 0.4)], -1.12, 1.12, "cab", 0.05, 3))      # the roof deflector
    o.append(bar((x0 - 0.22, 0.85, 1.0), (x0 - 0.22, 0.85, 3.55), 0.075, "tank"))                 # the exhaust stack
    o.append(cyl(0.095, 0.5, (x0 - 0.22, 0.85, 2.1), "chassis", seg=16))
    o.append(box((0.22, 0.5, 1.6), (x0 - 0.22, -0.8, 1.2), "chassis", 0.04))                      # the air intake
    piece("truck_cab", o)

    # ---------------- the low-bed trailer: gooseneck, the deck and its timber, outer rails, bogie, legs, lamps, boards
    o = []
    neck = [(-3.9, 0.86), (-3.1, 0.86), (-2.6, 1.2), (1.0, 1.2), (1.0, 1.52), (-2.9, 1.52), (-3.9, 1.12)]
    for y in (-0.6, 0.6):
        o.append(prism(neck, y - 0.13, y + 0.13, "trailer", 0.02, 2))
    o.append(box((3.6, 1.5, 0.05), (-0.8, 0, 1.52), "trailer", 0.01))                             # the neck's deck plate
    o.append(box((0.4, 0.9, 0.34), (0.6, 0, 1.57), "chassis", 0.03))                              # the hydraulic pack
    o.append(cyl(0.45, 0.06, (0, 0, 1.2 - 0.06), "chassis", seg=24))                              # the kingpin plate
    xa, xb = -3.9, -15.6
    o.append(box((xa - xb, 2.55, 0.26), ((xa + xb) / 2, 0, 0.86), "trailer", 0.02))               # the deck's frame
    n = 24
    for i in range(n):
        o.append(box(((xa - xb) / n - 0.02, 2.3, 0.04), (xb + (i + 0.5) * (xa - xb) / n, 0, 1.11), "deck", 0.005))
    for sy in (-1, 1):
        o.append(box((xa - xb, 0.09, 0.12), ((xa + xb) / 2, sy * 1.25, 1.04), "trailer", 0.012))  # the outer rail
        for i in range(13):
            o.append(box((0.12, 0.05, 0.16), (xb + 0.5 + i * 0.95, sy * 1.3, 0.92), "chassis", 0.01))  # stake pockets
        for x in (-4.2,):
            o.append(bar((x, sy * 0.9, 0.0), (x, sy * 0.9, 0.86), 0.06, "chassis"))               # landing legs
            o.append(box((0.3, 0.3, 0.03), (x, sy * 0.9, 0), "chassis", 0.005))
        for x in R["x"]:
            pass
        o.append(box((0.05, 0.36, 0.14), (xb - 0.03, sy * 0.95, 0.9), "terra", 0.012))           # tail lamps
        o.append(box((0.03, 0.42, 0.42), (xb - 0.05, sy * 1.02, 1.16), "board", 0.006))            # wide-load marker boards
        o.append(box((0.03, 0.42, 0.42), (-3.65, sy * 1.5, 1.16), "board", 0.006))
    for x in R["x"]:
        o.append(bar((x, -0.85, 0.4), (x, 0.85, 0.4), 0.08, "chassis"))
    o.append(box((3.3, 0.9, 0.2), (TRUCK["bogie"], 0, 0.62), "chassis", 0.02))                     # the bogie's frame
    o.append(box((0.1, 2.5, 0.2), (xb - 0.02, 0, 0.62), "chassis", 0.02))                           # the bumper bar
    piece("truck_trailer", o)

    wheel_model("wheel_steer", S["r"], 0.3)
    wheel_model("wheel_drive", D["r"], 0.3, dual=True, dish=0.14)
    wheel_model("wheel_trailer", R["r"], 0.26, dual=True, dish=0.11)


def truck_preview(path):
    """The truck put together as the page does, drawn from the sheet's angle (to check the model)."""
    import bpy as _b
    get = lambda n: next(o for o in PIECES if o.name == n)
    made = []
    def put(name, x, y, z, flip):
        o = get(name).copy(); link(o); o.location = (x, y, z); o.rotation_euler = (0, 0, math.pi if flip else 0); made.append(o)
    S, D, R = TRUCK["steer"], TRUCK["drive"], TRUCK["trailer"]
    for sy in (-1, 1):
        put("wheel_steer", S["x"], sy * S["y"], S["r"], sy > 0)
        for x in D["x"]: put("wheel_drive", x, sy * D["y"], D["r"], sy > 0)
        for x in R["x"]: put("wheel_trailer", x, sy * R["y"], R["r"], sy > 0)
    for n in ("truck_chassis", "truck_cab", "truck_trailer"):
        o = get(n).copy(); link(o); o.location = (0, 0, 0); made.append(o)
    for o in PIECES: o.hide_render = True
    sc = _b.context.scene
    cam = _b.data.objects.new("cam", _b.data.cameras.new("cam")); link(cam); cam.data.type = "ORTHO"; cam.data.ortho_scale = 24
    d = Vector((0.6124, -0.6124, 0.5))
    cam.location = Vector((-5, 0, 1.5)) + d * 60; cam.rotation_euler = (-d).to_track_quat("-Z", "Y").to_euler(); sc.camera = cam; cam.data.clip_end = 200
    sc.render.engine = "BLENDER_WORKBENCH"; sc.display.shading.light = "STUDIO"; sc.display.shading.color_type = "MATERIAL"; sc.display.shading.show_cavity = True; sc.display.shading.show_object_outline = True
    sc.display.shading.show_shadows = True; sc.render.resolution_x = 2000; sc.render.resolution_y = 900; sc.render.filepath = path
    sc.world = _b.data.worlds.new("w"); sc.world.color = (0.85, 0.83, 0.79); sc.render.film_transparent = False
    _b.ops.render.render(write_still=True)
    for o in made: _b.data.objects.remove(o, do_unlink=True)
    for o in PIECES: o.hide_render = False


# ---------------------------------------------------------------- the mobile crane, the escort pickup, the crawler
# (added 2026-11-29 for the crane day of 04 Set and the site access simulator of 03 Move)

def mobile_crane():
    """An all-terrain mobile crane in the parts the page moves (metres, front toward +x, origin on the ground):
    mc_carrier (five axles, the driver's cab front left, outrigger boxes front and rear, deck to 2.0 m); mc_out (one
    outrigger: its beam along +y from the box, the jack and pad at its end; the page sets four and runs them out);
    mc_turret (about the slew axis on the deck: ring, frame, counterweight at the back, the operator's cab, the boom's
    pivot at MC['pivot']); mc_boom0…3 (the telescopic boom's sections along +x from their own root, each sliding out of
    the one below; the last with the head sheaves at its tip); mc_ram, mc_rod (the luffing cylinder's barrel and rod
    along +x); mc_hook (the hook block)."""
    o = []
    L0, L1 = -7.2, 7.4
    for y in (-0.5, 0.5):
        o.append(box((L1 - L0 - 0.4, 0.22, 0.55), ((L0 + L1) / 2, y, 0.95), "chassis", 0.01))         # the rails
    o.append(box((L1 - L0, 2.7, 0.5), ((L0 + L1) / 2, 0, 1.5), "cab", 0.05))                            # the deck boxes
    for x in MC["axles"]:
        for sy in (-1, 1):
            o.append(cyl(0.62, 0.5, (x, sy * 1.0, 0.62), "rubber", axis="y", seg=28))
            o.append(cyl(0.36, 0.52, (x, sy * 1.0, 0.62), "rim", axis="y", seg=20))
            o.append(cyl(0.12, 0.56, (x, sy * 1.0, 0.62), "chassis", axis="y", seg=10))
        o.append(arc(x, 0.66, 0.72, 10, 170, -1.38, 1.38, "cab", z=0.62))                               # the arches
    # the driver's cab, front left, low and glazed
    cab = [(5.4, 1.2), (7.4, 1.2), (7.5, 2.0), (7.25, 3.15), (5.4, 3.15)]
    o.append(prism(cab, -1.35, -0.25, "cab", 0.06, 3))
    o.append(prism([(7.32, 2.1), (7.12, 3.05), (7.1, 3.05), (7.3, 2.1)], -1.3, -0.3, "tint", 0.0))
    o.append(box((1.3, 0.02, 0.8), (6.3, -1.36, 2.2), "tint", 0.008))
    # the outrigger boxes and the boom rest over the front
    for x in MC["outX"]:
        o.append(box((0.7, 2.75, 0.62), (x, 0, 0.62), "chassis", 0.02))
    o.append(box((0.3, 0.9, 0.9), (6.6, 0.45, 2.0), "chassis", 0.03))
    o.append(box((0.9, 1.0, 0.3), (6.6, 0.45, 2.85), "terra", 0.02))
    # ladders, a beacon, side lockers
    for x in (-6.2, -4.8, 2.2):
        o.append(box((0.9, 0.04, 0.6), (x, 1.37, 1.55), "chassis", 0.01))
    o.append(cyl(0.08, 0.12, (6.4, -0.8, 3.15), "beacon", seg=12))
    piece("mc_carrier", o)

    o = [box((0.44, 3.4, 0.42), (0, 1.7, 0.42), "cab", 0.03)]                                            # the beam
    o.append(box((0.1, 3.0, 0.08), (0, 1.75, 0.84), "terra", 0.01))                                    # a red stripe
    o.append(cyl(0.2, 0.9, (0, 3.25, 0.06), "chassis", seg=18))                                        # the jack
    o.append(cyl(0.11, 0.5, (0, 3.25, 0.9), "steel", seg=14))
    o.append(cyl(0.42, 0.08, (0, 3.25, 0.0), "chassis", seg=24))                                       # the pad
    piece("mc_out", o)

    o = [cyl(1.25, 0.35, (0, 0, 0), "chassis", seg=32)]                                                  # the slewing ring
    o.append(box((5.0, 2.5, 0.8), (-0.9, 0, 0.35), "cab", 0.05))                                       # the frame
    for i in range(4):
        o.append(box((1.15, 2.6, 0.42), (-3.05, 0, 1.15 + i * 0.44), "concrete", 0.03))               # counterweight slabs
    o.append(box((1.0, 2.4, 0.2), (-3.05, 0, 0.95), "chassis", 0.02))
    # the operator's cab on the right of the boom
    o.append(prism([(-0.6, 1.15), (1.45, 1.15), (1.6, 2.6), (1.3, 3.05), (-0.6, 3.05)], 0.75, 1.65, "cab", 0.06, 3))
    o.append(prism([(1.48, 1.6), (1.36, 2.95), (1.34, 2.95), (1.46, 1.6)], 0.8, 1.6, "tint", 0.0))
    o.append(box((1.4, 0.02, 0.9), (0.4, 1.66, 2.15), "tint", 0.008))
    # the boom's pivot brackets at the back, the ram's lugs at the front
    px, pz = MC["pivot"]
    for y in (-0.62, 0.62):
        o.append(prism([(px - 0.7, 1.15), (px + 0.9, 1.15), (px + 0.45, pz + 0.35), (px - 0.25, pz + 0.35)], y - 0.08, y + 0.08, "cab", 0.02, 1))
        o.append(prism([(MC["ramFoot"][0] - 0.4, 1.15), (MC["ramFoot"][0] + 0.4, 1.15), (MC["ramFoot"][0] + 0.15, MC["ramFoot"][1] + 0.3), (MC["ramFoot"][0] - 0.15, MC["ramFoot"][1] + 0.3)], y * 0.5 - 0.06, y * 0.5 + 0.06, "chassis", 0.02, 1))
    o.append(cyl(0.16, 1.5, (px, 0, pz), "steel", axis="y", seg=16))
    o.append(cyl(0.55, 0.5, (px - 0.2, -0.95, pz - 0.3), "chassis", axis="y", seg=24))                # the hoist drum
    o.append(box((0.6, 0.4, 0.5), (-2.0, -1.0, 1.15), "chassis", 0.02))
    piece("mc_turret", o)

    secs = MC["boom"]
    for i, (Lb, hgt, wid) in enumerate(secs):
        o = [box((Lb, wid, hgt), (Lb / 2, 0, -hgt / 2), "cab", 0.04)]
        o.append(box((Lb - 0.4, wid + 0.01, 0.06), (Lb / 2 + 0.1, 0, -hgt * 0.35), "terra", 0.005) if i == 0 else box((0.2, wid + 0.01, hgt * 0.6), (Lb - 0.25, 0, -hgt * 0.8), "chassis", 0.01))
        if i == 0:
            for y in (-wid / 2, wid / 2):
                o.append(prism([(-0.25, -hgt), (0.9, -hgt), (0.9, 0.0), (-0.25, 0.1)], y - 0.05 if y < 0 else y - 0.03, y + 0.03 if y < 0 else y + 0.05, "cab", 0.02, 1))
            o.append(prism([(MC["ramTop"] - 0.45, -hgt), (MC["ramTop"] + 0.45, -hgt), (MC["ramTop"] + 0.15, -hgt - 0.35), (MC["ramTop"] - 0.15, -hgt - 0.35)], -0.12, 0.12, "chassis", 0.02, 1))
        if i == len(secs) - 1:
            o.append(box((0.9, wid + 0.12, hgt + 0.3), (Lb + 0.3, 0, -hgt / 2 - 0.15), "cab", 0.05))       # the head
            for y in (-0.16, 0.0, 0.16):
                o.append(cyl(0.32, 0.08, (Lb + 0.55, y, -hgt / 2), "steel", axis="y", seg=24))           # the sheaves
            o.append(cyl(0.07, 0.12, (Lb + 0.6, 0, 0.12), "beacon", seg=10))
        piece(f"mc_boom{i}", o)

    piece("mc_ram", [cyl(0.21, 3.6, (1.8, 0, 0), "chassis", axis="x", seg=20), cyl(0.26, 0.3, (0.15, 0, 0), "chassis", axis="x", seg=20)])
    piece("mc_rod", [cyl(0.12, 3.6, (1.8, 0, 0), "steel", axis="x", seg=16), cyl(0.18, 0.25, (3.55, 0, 0), "chassis", axis="x", seg=16)])

    o = [box((0.7, 0.62, 1.0), (0, 0, -1.0), "terra", 0.05)]                                            # the hook block
    for dy in (-0.2, 0.0, 0.2):
        o.append(cyl(0.26, 0.06, (0, dy, -0.35), "steel", axis="y", seg=20))
    o.append(box((0.18, 0.66, 0.3), (0, 0, -0.3), "chassis", 0.02))
    o += [bar((0, 0, -1.0), (0, 0, -1.4), 0.06, "charcoal"), bar((0, 0, -1.4), (0.26, 0, -1.6), 0.06, "charcoal"),
          bar((0.26, 0, -1.6), (0.2, 0, -1.28), 0.06, "charcoal")]
    piece("mc_hook", o)


def escort():
    """The pilot car ahead of a wide load: a pickup with an amber light bar and an OVERSIZE LOAD board over its cab
    (lettered by the page), front toward +x, origin on the ground."""
    o = []
    o.append(box((5.6, 1.95, 0.52), (0, 0, 0.42), "cab", 0.06))                                          # the body's lower half
    o.append(prism([(-0.3, 0.97), (1.6, 0.97), (2.55, 1.05), (2.8, 0.97), (2.8, 0.9), (-0.3, 0.9)], -0.97, 0.97, "cab", 0.05, 2))
    o.append(prism([(-0.25, 0.97), (1.25, 0.97), (0.95, 1.82), (-0.2, 1.82)], -0.92, 0.92, "cab", 0.08, 3))   # the cab
    o.append(prism([(1.2, 1.05), (0.93, 1.76), (0.9, 1.76), (1.17, 1.05)], -0.86, 0.86, "tint", 0.0))
    for sy in (-1, 1):
        o.append(box((0.95, 0.02, 0.55), (0.45, sy * 0.93, 1.15), "tint", 0.008))
    o.append(box((2.4, 1.95, 0.12), (-1.6, 0, 0.97), "cab", 0.02))                                     # the bed's rails
    for sy in (-1, 1):
        o.append(box((2.4, 0.08, 0.42), (-1.6, sy * 0.94, 0.97), "cab", 0.02))
    o.append(box((0.08, 1.95, 0.42), (-2.78, 0, 0.97), "cab", 0.02))
    # (its wheels are a piece of their own, wheel_escort: the page places four, spins them and steers the front pair)
    for x in (1.75, -1.75):
        for sy in (-1, 1):
            o.append(cyl(0.44, 0.06, (x, sy * 0.955, 0.4), "charcoal", axis="y", seg=26))                  # its arch
    o.append(box((0.3, 1.5, 0.1), (0.4, 0, 1.82), "chassis", 0.02))                                    # the light bar
    for y in (-0.55, -0.2, 0.2, 0.55):
        o.append(box((0.2, 0.25, 0.1), (0.4, y, 1.92), "beacon", 0.02))
    for y in (-0.7, 0.7):
        o.append(bar((-0.3, y, 1.82), (-0.3, y, 2.25), 0.025, "chassis"))
    o.append(box((0.05, 1.9, 0.42), (-0.3, 0, 2.2), "board", 0.01))                                    # the board
    o.append(box((0.07, 1.95, 0.04), (-0.3, 0, 2.62), "beacon", 0.005))
    for sy in (-1, 1):
        o.append(box((0.06, 0.3, 0.12), (2.82, sy * 0.72, 0.75), "lamp", 0.02))
        o.append(box((0.05, 0.2, 0.14), (-2.82, sy * 0.78, 0.8), "terra", 0.02))
    piece("escort", o)
    w = [cyl(0.38, 0.26, (0, 0, 0), "rubber", axis="y", seg=26), cyl(0.23, 0.28, (0, 0, 0), "rim", axis="y", seg=20)]
    for k in range(5):
        a = k * math.tau / 5
        w.append(box((0.07, 0.29, 0.07), (math.cos(a) * 0.14, 0, math.sin(a) * 0.14 - 0.035), "charcoal", 0.01))
    piece("wheel_escort", w)


def crawler():
    """A tracked self-propelled transporter that walks a module up a slope: two rubber tracks, a low deck with a cradle,
    a power pack and a small cab at the front, front toward +x, origin on the ground."""
    o = []
    for sy in (-1, 1):
        y = sy * 1.45
        o.append(prism([(-5.4, 0.42), (-5.0, 0.0), (5.0, 0.0), (5.4, 0.42), (5.0, 0.86), (-5.0, 0.86)], y - 0.42, y + 0.42, "rubber", 0.06, 3))   # the track
        for k in range(17):
            o.append(box((0.08, 0.86, 0.05), (-4.8 + k * 0.6, y, 0.86), "tyre", 0.005))                # its grousers
        for x in (-4.9, 4.9):
            o.append(cyl(0.38, 0.9, (x, y, 0.43), "rim", axis="y", seg=22))                            # idler and sprocket
        for k in range(6):
            o.append(cyl(0.2, 0.9, (-3.6 + k * 1.45, y, 0.25), "chassis", axis="y", seg=14))           # road wheels
        o.append(box((10.2, 0.2, 0.5), (0, sy * 0.95, 0.35), "chassis", 0.02))
    o.append(box((11.4, 3.9, 0.36), (0, 0, 0.95), "trailer", 0.04))                                    # the deck
    for x in (-4.4, -1.5, 1.5, 4.4):
        o.append(box((0.5, 4.1, 0.26), (x, 0, 1.31), "chassis", 0.02))                                 # the cradle's beams
        for sy in (-1, 1):
            o.append(box((0.5, 0.25, 0.3), (x, sy * 1.95, 1.57), "terra", 0.02))
    o.append(box((1.5, 3.6, 1.1), (6.2, 0, 0.6), "cab", 0.06))                                          # the power pack
    o.append(prism([(5.7, 1.7), (6.9, 1.7), (7.0, 2.6), (5.8, 2.75)], 0.6, 1.7, "cab", 0.04, 2))
    o.append(prism([(6.88, 1.8), (6.96, 2.55), (6.94, 2.55), (6.86, 1.8)], 0.7, 1.6, "tint", 0.0))
    o.append(cyl(0.07, 0.1, (6.3, 1.15, 2.75), "beacon", seg=12))
    o.append(box((0.04, 3.4, 0.3), (6.95, 0, 0.9), "board", 0.005))
    piece("crawler", o)


# where the page stands the mobile crane's parts (metres, carrier frame): axles, outrigger boxes, the slew point on the
# deck, the boom's pivot and the luffing ram's ends in the turret's frame, the boom sections [length, height, width]
MC = {
    "axles": [5.3, 3.7, 0.4, -1.2, -2.8], "outX": [4.55, -5.6], "slew": [-2.2, 2.0],
    "pivot": [-1.7, 2.45], "ramFoot": [0.7, 0.95], "ramTop": 4.6,
    "boom": [[11.5, 1.05, 0.86], [11.0, 0.88, 0.72], [10.6, 0.74, 0.6], [10.2, 0.62, 0.5]],
}


def machines_preview(path):
    """The mobile crane put together as the page does (outriggers out, boom up and out), the escort and the crawler beside
    it, drawn from the sheet's angle (to check the models)."""
    get = lambda n: next(o for o in PIECES if o.name == n)
    made = []
    def put(name, m):
        o = get(name).copy(); link(o); o.matrix_world = m; made.append(o); return o
    T = Matrix.Translation
    put("mc_carrier", Matrix.Identity(4))
    for x in MC["outX"]:
        for sy in (-1, 1):
            put("mc_out", T((x, sy * 1.0, 0)) @ Matrix.Rotation(0 if sy > 0 else math.pi, 4, "Z") @ T((0, 2.2, 0)))
    sx, sz = MC["slew"]
    slew = T((sx, 0, sz)) @ Matrix.Rotation(math.radians(35), 4, "Z")
    put("mc_turret", slew)
    px, pz = MC["pivot"]
    luff = math.radians(52)
    root = slew @ T((px, 0, pz)) @ Matrix.Rotation(-luff, 4, "Y")
    off = 0
    for i, (Lb, hgt, wid) in enumerate(MC["boom"]):
        put(f"mc_boom{i}", root @ T((off, 0, 0)))
        off += Lb - 1.4
    # the ram from its foot on the turret to its lug under the base section
    fx, fz = MC["ramFoot"]
    foot = slew @ Vector((fx, 0, fz))
    top = root @ Vector((MC["ramTop"], 0, -MC["boom"][0][1] - 0.2))
    d = top - foot
    rot = Vector((1, 0, 0)).rotation_difference(d.normalized()).to_matrix().to_4x4()
    put("mc_ram", T(foot) @ rot)
    put("mc_rod", T(foot) @ rot @ T((d.length - 3.6, 0, 0)))
    put("escort", T((4, -8, 0)))
    put("crawler", T((-10, -9, 0)))
    for o in PIECES: o.hide_render = True
    sc = bpy.context.scene
    cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam")); link(cam); cam.data.type = "ORTHO"; cam.data.ortho_scale = 46
    dv = Vector((0.6124, -0.6124, 0.5))
    cam.location = Vector((-2, -4, 8)) + dv * 80; cam.rotation_euler = (-dv).to_track_quat("-Z", "Y").to_euler(); sc.camera = cam; cam.data.clip_end = 300
    sc.render.engine = "BLENDER_WORKBENCH"; sc.display.shading.light = "STUDIO"; sc.display.shading.color_type = "MATERIAL"; sc.display.shading.show_cavity = True; sc.display.shading.show_object_outline = True
    sc.display.shading.show_shadows = True; sc.render.resolution_x = 1800; sc.render.resolution_y = 1200; sc.render.filepath = path
    sc.world = bpy.data.worlds.new("w"); sc.world.color = (0.85, 0.83, 0.79); sc.render.film_transparent = False
    bpy.ops.render.render(write_still=True)
    for o in made: bpy.data.objects.remove(o, do_unlink=True)
    for o in PIECES: o.hide_render = False


# ---------------------------------------------------------------- planting and a car (2026-11-29, the opening's fidelity)

def lump(center, r, material, seed, sub=3, amp=0.2, squash=0.86):
    """A clump of foliage: a ball whose surface is pushed in and out by noise, so its outline and the creases where
    clumps meet read as leaves under the look's ink."""
    from mathutils import noise
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=1.0)
    off = Vector((seed * 7.31, seed * 3.17, seed * 1.73))
    for v in bm.verts:
        n = v.co.normalized()
        d = 1 + amp * noise.noise(n * 2.4 + off) + amp * 0.55 * noise.noise(n * 5.6 + off * 2) + amp * 0.25 * noise.noise(n * 11 + off * 3)
        v.co = Vector((n.x * r * d, n.y * r * d, n.z * r * d * squash)) + Vector(center)
    return obj_from(bm, "lump", material, smooth=True)


def leaves(o, cores, rnd, n, seed, size=(.19, .33)):
    """Leaf clusters over a crown's core clumps: small faceted, noisy balls on their surfaces, light toward the sky, dark
    underneath, so the crown's outline is ragged and its face broken up as foliage is."""
    for i in range(n):
        c, r = cores[rnd.randrange(len(cores))]
        d = Vector((rnd.gauss(0, 1), rnd.gauss(0, 1), rnd.gauss(.25, 1))).normalized()
        p = Vector(c) + d * r * rnd.uniform(.86, 1.06)
        t = d.z + rnd.uniform(-.35, .35)
        m = "foliage_l" if t > .45 else "foliage_d" if t < -.15 else "foliage_m"
        o.append(lump(p, r * rnd.uniform(*size), m, seed * 31 + i, sub=2, amp=.34, squash=.74))
    for l in o[-n:]:
        for poly in l.data.polygons:
            poly.use_smooth = False


def tree(name, h, crown, seed, lumps=6):
    """A broadleaf tree h tall: a trunk that leans a little and forks, a crown of core clumps covered in leaf clusters in
    three tones, standing at the origin."""
    import random
    rnd = random.Random(seed)
    o = []
    th = h * 0.3
    pts = [Vector((0, 0, 0))]
    for i in range(3):
        pts.append(pts[-1] + Vector((rnd.uniform(-.14, .14), rnd.uniform(-.14, .14), th / 3)))
    for i, r in enumerate((0.15, 0.125, 0.1)):
        o.append(bar(pts[i], pts[i + 1], r * h / 7.5, "trunk", seg=8))
    cz = h * 0.6
    for k in range(4):
        a = rnd.uniform(0, math.tau)
        o.append(bar(pts[-1], pts[-1] + Vector((math.cos(a) * crown * .5, math.sin(a) * crown * .5, h * .2)), 0.045 * h / 7.5, "trunk", seg=6))
    cores = [((0, 0, cz), crown * 0.7)]
    for i in range(lumps):
        a = rnd.uniform(0, math.tau)
        rad = crown * rnd.uniform(.4, .8)
        cores.append(((math.cos(a) * rad, math.sin(a) * rad, cz + rnd.uniform(-.42, .5) * crown * 1.5), crown * rnd.uniform(.36, .56)))
    for i, (c, r) in enumerate(cores):
        o.append(lump(c, r * .93, "foliage_d" if c[2] < cz else "foliage_m", seed * 13 + i, sub=3, amp=.14))
    leaves(o, cores, rnd, 150, seed)
    return piece(name, o)


def shrub(name, r, seed, n=3, mats=None, squash=.8):
    import random
    rnd = random.Random(seed)
    o = []
    cores = []
    for i in range(n):
        a = rnd.uniform(0, math.tau)
        d = r * rnd.uniform(0, .7) if i else 0
        rr = r * rnd.uniform(.7, 1.0)
        cores.append(((math.cos(a) * d * (1.6 if squash < .6 else 1), math.sin(a) * d * (1.6 if squash < .6 else 1), rr * .7 * squash / .8), rr))
        o.append(lump(cores[-1][0], rr * .85, "foliage_d", seed * 5 + i, sub=2, amp=.2, squash=squash))
    leaves(o, cores, rnd, 14 * n, seed, size=(.26, .42))
    return piece(name, o)


def conifer(name, h, seed):
    """A conifer in the broadleaf trees' own manner: a thin trunk, seven skirts of boughs, each a ring of flattened
    noisy clumps in two dark tones, narrowing to a tip; the skirts turned and tilted a little each their own way."""
    import random
    rnd = random.Random(seed)
    o = [bar((0, 0, 0), (0, 0, h * .86), 0.09 * h / 8, "trunk", seg=8)]
    tiers = 7
    for i in range(tiers):
        k = i / (tiers - 1)
        z = h * (.2 + .68 * k)
        r = h * (.27 - .2 * k) * rnd.uniform(.88, 1.1)
        n = 7 if i < 4 else 5
        a0 = rnd.uniform(0, math.tau)
        for j in range(n):
            a = a0 + j / n * math.tau + rnd.uniform(-.2, .2)
            m = "conifer" if (i + j) % 3 else "conifer_d"
            l = lump((math.cos(a) * r * .6, math.sin(a) * r * .6, z - r * .18 + rnd.uniform(-.06, .06) * h), r * .62, m, seed * 17 + i * 9 + j, sub=2, amp=.3, squash=.5)
            for poly in l.data.polygons:
                poly.use_smooth = False
            o.append(l)
    o.append(lump((0, 0, h * .93), h * .05, "conifer", seed + 99, sub=2, amp=.2, squash=1.6))
    return piece(name, o)


def blades(name, h, n, seed, material, width=0.055, splay=0.5, curl=0.5):
    """A tuft of leaves: n flattened tapering blades from one root, each leaning out its own way and curling over
    (an ornamental grass: thin, many, curled; a spiky plant: broad, few, stiff)."""
    import random
    rnd = random.Random(seed)
    o = []
    for i in range(n):
        hh = h * rnd.uniform(.65, 1.0)
        bm = bmesh.new()
        bmesh.ops.create_cone(bm, cap_ends=True, segments=4, radius1=1, radius2=0.08, depth=hh)
        bmesh.ops.subdivide_edges(bm, edges=[e for e in bm.edges if abs(e.verts[0].co.z - e.verts[1].co.z) > hh * .5], cuts=3)
        lean = rnd.uniform(.12, splay)
        for v in bm.verts:
            z = v.co.z + hh / 2
            k = z / hh
            v.co = Vector((v.co.x * width * (1 - .5 * k) + lean * z + curl * hh * k * k * k * .6, v.co.y * width * .22, z * (1 - curl * .25 * k * k)))
        bmesh.ops.rotate(bm, verts=bm.verts, matrix=Matrix.Rotation(i / n * math.tau + rnd.uniform(-.3, .3), 3, "Z"))
        o.append(obj_from(bm, "blade", material if i % 3 else ("foliage_m" if material == "grass" else "foliage_d"), smooth=False))
    return piece(name, o)


def car(name="car", paint="carpaint", roof=1.42, cab=(-1.45, 1.0), rake=(0.5, 0.65), length=4.5, belt=0.88):
    """A parked car lofted through stations along its length (nose toward +x): a body with tumblehome and a crowned
    roof, glass let into its sides, a raked screen and rear glass, wheels in dark arches, lamps, mirrors. cab: where the
    glasshouse starts and ends; rake: how long the rear and front glass run before the roof is at its height."""
    hl = length / 2
    xs = [-hl + i * length / 46 for i in range(47)]
    sm = lambda t: max(0.0, min(1.0, t)) ** 2 * (3 - 2 * max(0.0, min(1.0, t)))
    def station(x):
        t = max(0.0, (abs(x) - (hl - .34)) / .34)
        w = 0.9 * (1 - .05 * (x / hl) ** 4) * (1 - .3 * t * t)
        hb = belt - (.2 * sm((x - cab[1]) / (hl - cab[1])) if x > cab[1] else .07 * sm((cab[0] - x) / (hl + cab[0])) if x < cab[0] else .04 * (x - cab[0]) / (cab[1] - cab[0]))
        up = sm((x - cab[0]) / rake[0]) * sm((cab[1] - x) / rake[1])
        hr = hb + (roof - hb) * up
        wr = w * (1 - .2 * up)
        z0 = .2 + .12 * t
        return w, hb, hr, wr, z0, up
    def ring(x):
        w, hb, hr, wr, z0, up = station(x)
        half = [(w * .86, z0), (w, z0 + .16), (w, hb - .08), (w * .97, hb), (wr, hr - .05 * up), (wr * .82, hr), ]
        pts = [(x, y, z) for y, z in half] + [(x, 0, hr + .025 * up)] + [(x, -y, z) for y, z in reversed(half)] + [(x, 0, z0)]
        return pts
    bm = bmesh.new()
    rings = [[bm.verts.new(p) for p in ring(x)] for x in xs]
    n = len(rings[0])
    for a, b in zip(rings, rings[1:]):
        for k in range(n):
            bm.faces.new((a[k], a[(k + 1) % n], b[(k + 1) % n], b[k]))
    bm.faces.new(rings[0]); bm.faces.new(list(reversed(rings[-1])))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    # (recalculated, the shell may still face inward: the page then draws its far side, the wheels seen through it)
    if bm.calc_volume(signed=True) < 0:
        bmesh.ops.reverse_faces(bm, faces=bm.faces[:])
    body = obj_from(bm, "body", paint, smooth=True)
    m = body.modifiers.new("e", "EDGE_SPLIT"); m.split_angle = math.radians(38)
    o = [body]
    # the glass: the sides between belt and roof edge (a pillar left between the doors), the screen and the rear glass
    def strip(pairs, material="tint"):
        g = bmesh.new()
        vs = [(g.verts.new(p), g.verts.new(q)) for p, q in pairs]
        for (a0, a1), (b0, b1) in zip(vs, vs[1:]):
            g.faces.new((a0, b0, b1, a1))
        bmesh.ops.recalc_face_normals(g, faces=g.faces[:])
        o.append(obj_from(g, "glass", material))
    mid = (cab[0] + cab[1]) / 2 - .1
    for sy in (-1, 1):
        for x0, x1 in ((cab[0] + .12, mid - .06), (mid + .06, cab[1] - .1)):
            pr = []
            for x in [x0 + (x1 - x0) * i / 10 for i in range(11)]:
                w, hb, hr, wr, z0, up = station(x)
                if hr - hb < .16:
                    continue
                pr.append(((x, sy * (w * .97 + .012), hb + .04), (x, sy * (wr + .014), hr - .05 * up - .05)))
            if len(pr) > 1:
                strip(pr if sy > 0 else [(q, p) for p, q in pr])
    for x0, x1 in ((cab[1] - rake[1] + .04, cab[1] - .04), (cab[0] + .04, cab[0] + rake[0] - .04)):
        pr = []
        for x in [x0 + (x1 - x0) * i / 6 for i in range(7)]:
            w, hb, hr, wr, z0, up = station(x)
            pr.append(((x, -wr * .8, hr + .016), (x, wr * .8, hr + .016)))
        strip(pr)
    for x in (hl - .83, -hl + .87):
        for sy in (-1, 1):
            o.append(cyl(0.33, 0.22, (x, sy * 0.82, 0.33), "tyre", axis="y", seg=24))
            o.append(cyl(0.2, 0.24, (x, sy * 0.82, 0.33), "rim", axis="y", seg=16))
    for sy in (-1, 1):
        o.append(box((0.1, 0.34, 0.1), (hl - .12, sy * 0.56, 0.6), "lamp", 0.03))
        o.append(box((0.08, 0.36, 0.1), (-hl + .08, sy * 0.58, 0.72), "terra", 0.03))
        o.append(box((0.12, 0.16, 0.09), (cab[1] - .34, sy * 0.97, belt + .04), paint, 0.03))               # mirrors
    o.append(box((0.06, 1.2, 0.16), (hl - .03, 0, 0.3), "charcoal", 0.02)); o.append(box((0.06, 1.3, 0.14), (-hl + .03, 0, 0.32), "charcoal", 0.02))
    return piece(name, o)


# ---------------------------------------------------------------- people: scale figures with a body under their clothes


def grown(prims, material, voxel=0.011, smooth=6, tris=None):
    """Round-ended limbs ('c', a, ra, b, rb) and ellipsoids ('e', centre, (rx, ry, rz)[, pitch]) grown into one skin: a
    voxel remesh of them all, smoothed, thinned."""
    objs = []
    for p in prims:
        bm = bmesh.new()
        if p[0] == "c":
            a, ra, b, rb = Vector(p[1]), p[2], Vector(p[3]), p[4]
            d = b - a
            n = max(2, int(d.length / 0.03))
            for i in range(n + 1):
                t = i / n
                bmesh.ops.create_icosphere(bm, subdivisions=2, radius=ra + (rb - ra) * t, matrix=Matrix.Translation(a + d * t))
        else:
            c, r = Vector(p[1]), p[2]
            m = Matrix.Translation(c) @ Matrix.Rotation(p[3] if len(p) > 3 else 0, 4, "Y") @ Matrix.Diagonal((*r, 1))
            bmesh.ops.create_icosphere(bm, subdivisions=3, radius=1, matrix=m)
        objs.append(obj_from(bm, "grown", material, smooth=True))
    o = join("grown", objs)
    m = o.modifiers.new("v", "REMESH"); m.mode = "VOXEL"; m.voxel_size = voxel; m.use_smooth_shade = True
    if smooth:
        m = o.modifiers.new("s", "SMOOTH"); m.factor = 0.5; m.iterations = smooth
    if tris:
        bpy.context.view_layer.objects.active = o
        for mm in list(o.modifiers):
            bpy.ops.object.modifier_apply(modifier=mm.name)
        n = sum(len(p.vertices) - 2 for p in o.data.polygons)
        if n > tris:
            d = o.modifiers.new("d", "DECIMATE"); d.ratio = tris / n
    return o


# a pose: where each joint is (m; x forward, y to the person's left, z up): hips, chest, neck, head, then for the left and
# right side [knee, ankle], [elbow, wrist]
POSES = {
    "stand": dict(hip=(0, 0, .93), chest=(.005, 0, 1.28), neck=(.01, 0, 1.49), head=(.03, 0, 1.63),
                  legs=[[(.02, .1, .5), (-.02, .12, .09)], [(.06, -.12, .5), (.03, -.17, .09)]],
                  arms=[[(-.03, .255, 1.13), (.05, .265, .88)], [(-.02, -.255, 1.13), (.07, -.26, .88)]]),
    "tablet": dict(hip=(0, 0, .93), chest=(.01, 0, 1.28), neck=(.03, 0, 1.49), head=(.075, 0, 1.62),
                   legs=[[(.02, .1, .5), (-.03, .13, .09)], [(.06, -.11, .5), (.04, -.15, .09)]],
                   arms=[[(-.01, .25, 1.14), (.26, .13, 1.13)], [(-.01, -.25, 1.14), (.25, -.1, 1.12)]]),
    "guide": dict(hip=(0, 0, .93), chest=(.02, 0, 1.28), neck=(.03, 0, 1.49), head=(.03, 0, 1.64),
                  legs=[[(.1, .11, .52), (.12, .14, .09)], [(-.04, -.12, .5), (-.18, -.16, .1)]],
                  arms=[[(.2, .27, 1.5), (.38, .23, 1.74)], [(.22, -.26, 1.46), (.42, -.2, 1.66)]]),
    "point": dict(hip=(0, 0, .93), chest=(.0, 0, 1.28), neck=(.01, 0, 1.49), head=(.03, 0, 1.63),
                  legs=[[(.04, .1, .5), (.02, .14, .09)], [(.02, -.11, .5), (-.05, -.15, .09)]],
                  arms=[[(-.03, .25, 1.13), (.1, .21, .93)], [(.22, -.26, 1.37), (.47, -.29, 1.4)]]),
    "drill": dict(hip=(0, 0, .91), chest=(.05, 0, 1.25), neck=(.09, 0, 1.45), head=(.13, 0, 1.58),
                  legs=[[(.14, .1, .5), (.1, .13, .09)], [(-.02, -.12, .49), (-.17, -.15, .1)]],
                  arms=[[(.14, .24, 1.12), (.38, .08, 1.15)], [(.07, -.25, 1.1), (.33, -.08, 1.15)]]),
    "kneel": dict(hip=(-.06, 0, .5), chest=(.1, 0, .8), neck=(.2, 0, .99), head=(.27, 0, 1.1),
                  legs=[[(.33, .12, .5), (.27, .13, .09)], [(.12, -.11, .1), (-.3, -.12, .08)]],
                  arms=[[(.36, .22, .66), (.5, .1, .42)], [(.32, -.22, .64), (.48, -.06, .4)]]),
    "walk": dict(hip=(0, 0, .92), chest=(.03, 0, 1.27), neck=(.05, 0, 1.48), head=(.08, 0, 1.62),
                 legs=[[(.19, .09, .54), (.28, .1, .13)], [(-.03, -.09, .5), (-.3, -.1, .2)]],
                 arms=[[(-.14, .24, 1.15), (-.16, .22, .9)], [(.11, -.24, 1.15), (.26, -.2, .97)]]),
    "pocket": dict(hip=(0, 0, .93), chest=(.0, 0, 1.28), neck=(.01, 0, 1.49), head=(.02, 0, 1.63),
                   legs=[[(.01, .09, .5), (-.02, .1, .09)], [(.08, -.13, .5), (.06, -.2, .09)]],
                   arms=[[(-.08, .27, 1.15), (.04, .18, .93)], [(-.03, -.25, 1.13), (.03, -.27, .87)]]),
}


def person(name, pose, skin, top, bottom, hair=None, helmet=None, vest=False, shoe="charcoal", prop=None, height=1.75):
    """Someone standing at their feet's middle, looking along +x: a body grown from the pose, in clothes of their own."""
    J = POSES[pose]
    hip, chest, neck, head = (Vector(J[k]) for k in ("hip", "chest", "neck", "head"))
    up = (chest - hip).normalized()
    lean = math.atan2(up.x, up.z)
    sh = [chest + up * .12 + Vector((0, s * .175, 0)) for s in (1, -1)]
    hp = [hip + Vector((0, s * .085, -.02)) for s in (1, -1)]
    o = []
    # the top: chest, waist, the sleeves to the wrist
    def trunk(dx=0.0, dy=0.0, lo=.0, hi=1.0):
        # the trunk in slices from the hips to under the arms: its profile a waist between hips and chest
        prof = [(0, .112, .152), (.35, .1, .134), (.7, .114, .162), (1, .1, .15)]
        out = []
        for i in range(12):
            f = lo + (hi - lo) * i / 11
            k = next(j for j in range(3) if f <= prof[j + 1][0] + 1e-9)
            u = (f - prof[k][0]) / (prof[k + 1][0] - prof[k][0])
            u = u * u * (3 - 2 * u)
            rx, ry = (prof[k][m] + (prof[k + 1][m] - prof[k][m]) * u for m in (1, 2))
            c = (hip + up * .02).lerp(chest + up * .12, f)
            out.append(("e", c, (rx + dx, ry + dy, .075), lean))
        return out
    t = trunk() + [("c", sh[0], .064, sh[1], .064), ("c", chest + up * .13, .085, neck - up * .02, .056)]
    for s, (el, wr) in zip(sh, J["arms"]):
        el, wr = Vector(el), Vector(wr)
        t += [("c", s, .06, el, .046), ("c", el, .046, wr, .036)]
    o.append(grown(t, top, tris=1500))
    if vest:
        # a vest over it: the trunk alone, a little larger, two pale bands round it
        v = trunk(.014, .01, .08) + [("c", sh[0] * .8 + chest * .2 + up * .02, .066, sh[1] * .8 + chest * .2 + up * .02, .066)]
        o.append(grown(v, "vest", tris=900))
        for f in (-.0, -.14):
            c = chest + up * f
            bm = bmesh.new()
            bmesh.ops.create_cone(bm, cap_ends=False, segments=28, radius1=1, radius2=1, depth=.032)
            bmesh.ops.transform(bm, matrix=Matrix.Translation(c) @ Matrix.Rotation(lean, 4, "Y") @ Matrix.Diagonal((.134 if f > -.1 else .122, .176 if f > -.1 else .156, 1, 1)), verts=bm.verts)
            o.append(obj_from(bm, "band", "band", smooth=True))
    # the trousers
    b = [("e", hip, (.112, .155, .12), lean)]
    for h0, (kn, an) in zip(hp, J["legs"]):
        kn, an = Vector(kn), Vector(an)
        b += [("c", h0, .088, kn, .064), ("c", kn, .064, an + Vector((0, 0, .03)), .05)]
    o.append(grown(b, bottom, tris=1300))
    # shoes, along the shin's own turn
    for (kn, an) in J["legs"]:
        kn, an = Vector(kn), Vector(an)
        flat = an.z < .12
        toe = an + (Vector((.15, 0, -.045)) if flat else Vector((.12, 0, -.1)) if an.x < 0 else Vector((.15, 0, .02)))
        heel = an + (Vector((-.04, 0, -.04)) if flat else Vector((-.05, 0, -.02)))
        o.append(grown([("c", heel, .045, toe, .04), ("c", an, .05, heel, .045)], shoe, smooth=3, tris=260))
    # skin: head, neck, hands
    f = [("e", head, (.094, .08, .115)), ("e", head + Vector((.022, 0, -.065)), (.07, .062, .06)), ("c", neck - up * .03, .052, head - Vector((.01, 0, .06)), .05), ("e", head + Vector((.098, 0, -.015)), (.016, .014, .024))]
    f += [("e", head + Vector((-.005, s * .082, -.01)), (.02, .012, .03)) for s in (1, -1)]
    o.append(grown(f, skin, voxel=.008, smooth=3, tris=700))
    for (el, wr) in J["arms"]:
        el, wr = Vector(el), Vector(wr)
        d = (wr - el).normalized()
        o.append(grown([("c", wr, .032, wr + d * .07, .036), ("c", wr + d * .07, .034, wr + d * .12, .024)], skin, voxel=.008, smooth=2, tris=160))
    if helmet:
        # a hard hat: its shell, a ridge, the brim out to the front
        bm = bmesh.new()
        bmesh.ops.create_uvsphere(bm, u_segments=24, v_segments=14, radius=1)
        bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, 0, .05), plane_no=(0, 0, -1), clear_outer=True)
        bmesh.ops.transform(bm, matrix=Matrix.Translation(head + Vector((-.005, 0, .015))) @ Matrix.Diagonal((.128, .11, .125, 1)), verts=bm.verts)
        o.append(obj_from(bm, "hat", helmet, smooth=True))
        bm = bmesh.new()
        bmesh.ops.create_cone(bm, cap_ends=True, segments=28, radius1=1, radius2=1, depth=.014)
        bmesh.ops.transform(bm, matrix=Matrix.Translation(head + Vector((.02, 0, .024))) @ Matrix.Diagonal((.158, .12, 1, 1)), verts=bm.verts)
        o.append(obj_from(bm, "brim", helmet))
        bm = bmesh.new()
        bmesh.ops.create_uvsphere(bm, u_segments=20, v_segments=12, radius=1)
        bmesh.ops.transform(bm, matrix=Matrix.Translation(head + Vector((-.005, 0, .022))) @ Matrix.Diagonal((.13, .02, .13, 1)), verts=bm.verts)
        o.append(obj_from(bm, "ridge", helmet, smooth=True))
    elif hair:
        h = [("e", head + Vector((-.018, 0, .035)), (.099, .09, .097)), ("e", head + Vector((-.05, 0, -.02)), (.062, .084, .09))]
        if hair == "hair_b":
            h += [("e", head + Vector((-.055, 0, -.07)), (.055, .082, .1))]
        o.append(grown(h, hair, voxel=.009, smooth=3, tris=420))
    if prop == "tablet":
        w = (Vector(J["arms"][0][1]) + Vector(J["arms"][1][1])) / 2
        p = box((.02, .25, .18), (0, 0, -.09), "charcoal", .006)
        p.matrix_world = Matrix.Translation(w + Vector((.1, 0, .05))) @ Matrix.Rotation(-.75, 4, "Y")
        bpy.context.view_layer.update(); p.data.transform(p.matrix_world); p.matrix_world = Matrix.Identity(4)
        o.append(p)
    if prop == "drill":
        w = (Vector(J["arms"][0][1]) + Vector(J["arms"][1][1])) / 2 + Vector((.09, 0, .02))
        o.append(box((.2, .06, .07), (w.x, w.y, w.z), "terra", .012)); o.append(cyl(.012, .14, (w.x + .16, w.y, w.z + .035), "steel", axis="x", seg=10)); o.append(box((.05, .05, .14), (w.x - .05, w.y, w.z - .13), "charcoal", .012))
    for x in o:
        x.data.transform(Matrix.Scale(height / 1.75, 4))
    return piece(name, o)


def people():
    person("worker_a", "tablet", "skin_a", "shirt_a", "work", helmet="helmet", vest=True, prop="tablet")
    person("worker_b", "guide", "skin_b", "shirt_b", "denim", helmet="helmet", vest=True)
    person("worker_c", "kneel", "skin_a", "shirt_b", "work", helmet="helmet", vest=True)
    person("worker_d", "point", "skin_c", "shirt_a", "work", helmet="helmet", vest=True)
    person("worker_e", "drill", "skin_b", "shirt_a", "denim", helmet="helmet", vest=True, prop="drill")
    person("person_a", "stand", "skin_a", "top_cream", "denim", hair="hair_a")
    person("person_b", "walk", "skin_b", "top_rust", "chino", hair="hair_c", shoe="white")
    person("person_c", "pocket", "skin_c", "top_sage", "work", hair="hair_b")
    person("person_d", "point", "skin_a", "top_sage", "chino", hair="hair_b")
    person("person_e", "stand", "skin_c", "top_rust", "denim", hair="hair_a", height=1.24, shoe="white")


def row_preview(path, names, step=3.0, scale=22):
    """Pieces in a row, drawn from the sheet's angle (to check the models)."""
    get = lambda n: next(o for o in PIECES if o.name == n)
    made = []
    for i, nme in enumerate(names):
        c = get(nme).copy(); link(c); k = (i - (len(names) - 1) / 2) * step * .7071; c.location = (k, k, 0); c.rotation_euler = (0, 0, 1.1); made.append(c)
    for o in PIECES: o.hide_render = True
    sc = bpy.context.scene
    cam = bpy.data.objects.new("cam2", bpy.data.cameras.new("cam2")); link(cam); cam.data.type = "ORTHO"; cam.data.ortho_scale = scale
    dv = Vector((0.6124, -0.6124, 0.5))
    cam.location = Vector((0, 0, 1)) + dv * 80; cam.rotation_euler = (-dv).to_track_quat("-Z", "Y").to_euler(); sc.camera = cam; cam.data.clip_end = 300
    sc.render.engine = "BLENDER_WORKBENCH"; sc.display.shading.light = "STUDIO"; sc.display.shading.color_type = "MATERIAL"; sc.display.shading.show_cavity = True; sc.display.shading.show_object_outline = True
    sc.display.shading.show_shadows = True; sc.render.resolution_x = 2000; sc.render.resolution_y = 700; sc.render.filepath = path
    sc.world = bpy.data.worlds.new("w2"); sc.world.color = (0.85, 0.83, 0.79); sc.render.film_transparent = False
    bpy.ops.render.render(write_still=True)
    for o in made: bpy.data.objects.remove(o, do_unlink=True)
    for o in PIECES: o.hide_render = False


# ---------------------------------------------------------------- build


def build():
    reset()
    found("sofa_03", "sofa", ["sand", "sand"])
    found("modern_arm_chair_01", "armchair", ["sand", "charcoal"])
    found("mid_century_lounge_chair", "lounge", ["oak"])
    found("modern_coffee_table_01", "coffee_table")
    found("dining_chair_02", "dining_chair")
    found("round_wooden_table_02", "round_table")
    found("modern_ceiling_lamp_01", "pendant", ["charcoal", "charcoal", "lamp"])
    found("potted_plant_04", "plant_small", ["foliage"], tris=5000, scale=2.2)
    found("potted_plant_02", "plant_tall", ["white", "foliage"], tris=9000, scale=1.7)
    found("side_table_01", "side_table")
    found("bar_chair_round_01", "bar_stool", tris=4000)
    found("throw_pillows_01", "pillows", ["linen"])
    found("wooden_display_shelves_01", "shelves", ["oak"])
    found("ceramic_vase_03", "vase", ["white"])
    found("planter_box_01", "planter", ["concrete", "foliage"], tris=5000)
    found("Ottoman_01", "ottoman", ["sage"])
    bed(); kitchen(); fridge(); island(); bath(); wardrobe(); desk(); stair(); books()
    rug("rug_living", 3.0, 2.0, "cream"); rug("rug_bed", 2.6, 2.4, "sand")
    # a long dining table for six
    o = [box((2.0, 0.95, 0.04), (0, 0, 0.71), "oak", 0.008)]
    for x in (-0.9, 0.9):
        for y in (-0.38, 0.38):
            o.append(bar((x, y, 0), (x * 0.96, y * 0.95, 0.71), 0.022, "charcoal"))
    piece("dining_table", o)
    crane(); truck(); mobile_crane(); escort(); crawler()
    tree("tree_a", 7.6, 2.4, 3); tree("tree_b", 6.2, 2.0, 8, lumps=5); tree("tree_c", 9.0, 2.5, 21, lumps=7)
    shrub("shrub_a", 0.55, 2); shrub("shrub_b", 0.42, 6, n=2); shrub("shrub_c", 0.7, 9, n=4)
    conifer("conifer_a", 8.0, 1); conifer("conifer_b", 6.4, 4)
    car(); car("car_b", "carpaint2", roof=1.6, cab=(-2.0, 0.9), rake=(0.32, 0.7), belt=0.95)
    blades("grass_a", 0.95, 34, 3, "grass", width=0.1, curl=.7); blades("grass_b", 0.7, 26, 7, "grass", width=0.09, curl=.9, splay=.7)
    blades("spiky_a", 0.85, 14, 5, "blade", width=0.2, splay=.6, curl=.12); blades("spiky_b", 0.6, 12, 12, "blade", width=0.17, splay=.8, curl=.2)
    shrub("ground_a", 0.5, 14, n=4, squash=.42); shrub("ground_b", 0.36, 23, n=3, squash=.5)
    people()
    os.makedirs(OUT, exist_ok=True)
    bpy.ops.object.select_all(action="DESELECT")
    for o in PIECES:
        o.location = (0, 0, 0)
        o.select_set(True)
    path = os.path.join(OUT, "kit.glb")
    bpy.ops.export_scene.gltf(filepath=path, export_format="GLB", use_selection=True, export_apply=True, export_yup=True,
                              export_texcoords=False, export_normals=True, export_materials="EXPORT", export_cameras=False,
                              export_lights=False, export_meshopt_compression_enable=True)
    json.dump(TRUCK, open(os.path.join(OUT, 'truck.json'), 'w'), indent=1)
    json.dump(MC, open(os.path.join(OUT, 'mc.json'), 'w'), indent=1)
    tris = {o.name: sum(len(p.vertices) - 2 for p in o.data.polygons) for o in PIECES}
    print("EXPORT", path, os.path.getsize(path) // 1024, "KB", sum(tris.values()), "tris", tris)
    if '--preview' in sys.argv:
        truck_preview(sys.argv[sys.argv.index('--preview') + 1])
    if '--plants' in sys.argv:
        row_preview(sys.argv[sys.argv.index('--plants') + 1], ['car', 'car_b', 'shrub_a', 'grass_a', 'grass_b', 'spiky_a', 'spiky_b', 'ground_a', 'ground_b', 'shrub_c'], step=2.6, scale=27)
    if '--people' in sys.argv:
        row_preview(sys.argv[sys.argv.index('--people') + 1], ['worker_a', 'worker_b', 'worker_c', 'worker_d', 'worker_e', 'person_a', 'person_b', 'person_c', 'person_d', 'person_e', 'car', 'escort'], step=1.5, scale=15)
    if '--machines' in sys.argv:
        machines_preview(sys.argv[sys.argv.index('--machines') + 1])
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(ROOT, "data", "fieldhouse-kit.blend"))


build()
