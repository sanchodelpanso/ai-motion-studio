"""
Fieldhouse Homes: the kit of modelled pieces (showcases/homes/PLAN.md), built by script, in metres (x right, y back,
z up), each an object named for the page to place: its origin on the floor at the middle of its footprint.

  - found furniture from Poly Haven (CC0; fetch.py puts them in data/polyhaven): joined, thinned where heavy, their
    textures dropped for the look's flat matte colours (each material slot takes the palette colour nearest its
    texture's average, or the one named here);
  - modelled here: the bed with soft bedding, the kitchen run, island, fridge, bath, wardrobe, desk, stair; the tower
    crane; the cab-over tractor and its low-bed trailer.

Materials are named for the look (the page reads the name and gives its own matte material): linen, sand, white,
birch, oak, charcoal, steel, concrete, sage, foliage, glass, terra, lamp, rubber.

  /Applications/Blender.app/Contents/MacOS/Blender -b -P showcases/homes/blender/kit.py
"""
import math
import os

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
    """A tower crane, 19 m to the jib: ballast base, lattice mast, slewing cab, jib and counter-jib with their ties,
    the trolley and hook block on its cables (the hook hangs 9 m out, 7 m below the jib)."""
    o = []
    for x, y in ((-1.6, -1.6), (1.6, -1.6), (1.6, 1.6), (-1.6, 1.6)):
        o.append(box((1.5, 1.5, 0.5), (x, y, 0), "concrete", 0.03))
    for a, b in (((-2.2, -2.2, 0.55), (2.2, 2.2, 0.55)), ((-2.2, 2.2, 0.55), (2.2, -2.2, 0.55))):
        o.append(bar(a, b, 0.11, "steel", seg=4))
    lattice(o, (0, 0, 0.5), (0, 0, 17.5), 1.5, 12, 0.05, 0.022, "steel")
    o.append(cyl(1.15, 0.5, (0, 0, 17.5), "charcoal", seg=24))                                   # the slewing ring
    o.append(box((1.3, 1.5, 1.7), (1.0, -0.2, 18.0), "white", 0.04))                             # the cab
    o.append(box((0.03, 1.2, 0.9), (1.66, -0.2, 18.6), "glass", 0.004))
    lattice(o, (0, 0, 18.3), (0, 0, 23.5), 1.0, 4, 0.045, 0.02, "steel")                          # the tower top
    lattice(o, (0.5, 0, 18.6), (17.0, 0, 18.6), 1.0, 14, 0.04, 0.018, "steel", up=(0, 1, 0))     # the jib
    lattice(o, (-0.5, 0, 18.6), (-6.5, 0, 18.6), 1.0, 5, 0.04, 0.018, "steel", up=(0, 1, 0))     # the counter-jib
    for x in (-5.9, -4.9):
        o.append(box((0.8, 1.3, 1.5), (x, 0, 17.0), "concrete", 0.03))                           # the counterweights
    for p in ((16.5, 0, 19.1), (9.0, 0, 19.1), (-6.2, 0, 19.1)):
        o.append(bar((0, 0, 23.5), p, 0.025, "charcoal", seg=5))                                 # the ties
    o.append(box((1.0, 1.1, 0.3), (9.0, 0, 17.8), "charcoal", 0.02))                             # the trolley
    for dy in (-0.3, 0.3):
        o.append(bar((9.0, dy, 17.8), (9.0, dy, 11.6), 0.012, "charcoal", seg=5))
    o.append(box((0.5, 0.8, 0.6), (9.0, 0, 11.0), "terra", 0.04))                                # the hook block
    o += [bar((9.0, 0, 11.0), (9.0, 0, 10.5), 0.04, "charcoal"), bar((9.0, 0, 10.5), (9.2, 0, 10.35), 0.04, "charcoal"),
          bar((9.2, 0, 10.35), (9.15, 0, 10.6), 0.04, "charcoal")]
    return piece("crane", o)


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


def truck():
    """A cab-over tractor, as the sheets draw it (a tall cab with a raked screen, a roof deflector, side skirts), coupled
    to a low-bed trailer: 13.2 m of deck at 0.9 m; the nose toward +x. The page stands a module on the deck."""
    o = []
    # --- the tractor's chassis and running gear
    o.append(box((6.6, 0.86, 0.26), (9.5, 0, 0.62), "charcoal", 0.02))
    for x in (11.95, 8.85, 7.55):
        for y in (-1.06, 1.06):
            wheel(o, x, y)
        o.append(bar((x, -1.0, 0.5), (x, 1.0, 0.5), 0.07, "charcoal"))
    # --- the cab: one raked body, the screen and side glass set in, a visor, doors, handles, mirrors on arms
    cab = [(10.5, 1.0), (12.72, 1.0), (12.9, 1.2), (12.9, 2.25), (12.55, 3.7), (10.5, 3.7)]
    o.append(prism(cab, -1.24, 1.24, "white", 0.09, 4))
    o.append(prism([(12.915, 2.32), (12.60, 3.52), (12.57, 3.52), (12.885, 2.32)], -1.08, 1.08, "glass", 0.0))   # the screen
    o.append(prism([(12.62, 3.62), (12.95, 3.5), (12.95, 3.56), (12.62, 3.7)], -1.2, 1.2, "charcoal", 0.01, 1))  # the visor
    for sy in (-1, 1):
        y = sy * 1.245
        o.append(box((1.0, 0.02, 0.85), (11.95, y, 2.45), "glass", 0.01))                         # the door's window
        o.append(box((1.14, 0.014, 2.35), (11.95, y, 1.15), "white", 0.012))                      # the door, proud of the body
        o.append(box((0.16, 0.03, 0.04), (11.55, sy * 1.262, 2.2), "charcoal", 0.006))            # its handle
        o.append(bar((12.55, sy * 1.25, 2.95), (12.72, sy * 1.5, 2.95), 0.02, "charcoal"))        # the mirror's arm
        o.append(box((0.07, 0.2, 0.46), (12.72, sy * 1.52, 2.5), "charcoal", 0.03))
        o.append(prism([(11.25, 0.55), (12.6, 0.55), (12.6, 1.0), (11.25, 1.0)], y - 0.03 * sy, y + 0.03 * sy, "white", 0.01, 1))  # the arch's skirt
        for k in range(3):
            o.append(box((0.5, 0.26, 0.05), (11.0 - 0.0, sy * 1.12, 0.6 + k * 0.28), "steel", 0.012))  # the steps
        o.append(cyl(0.33, 1.3, (9.75, sy * 0.78, 0.72), "steel", axis="x", seg=24))               # the tanks
        o.append(box((2.6, 0.05, 0.5), (8.3, sy * 1.23, 0.62), "white", 0.02))                    # the side skirt
        o.append(box((0.08, 0.34, 0.22), (12.91, sy * 0.92, 1.3), "lamp", 0.03))                  # head lamps
    o.append(box((0.06, 1.5, 0.75), (12.9, 0, 1.28), "charcoal", 0.02))                           # the grille
    for i in range(6):
        o.append(box((0.03, 1.44, 0.035), (12.94, 0, 1.36 + i * 0.11), "steel", 0.006))
    o.append(box((0.24, 2.5, 0.36), (12.84, 0, 0.62), "steel", 0.06))                             # the bumper
    o.append(prism([(10.6, 3.7), (12.2, 3.7), (10.6, 4.25)], -1.15, 1.15, "white", 0.05, 3))       # the roof deflector
    for sy in (-1, 1):
        o.append(prism([(10.35, 1.2), (10.5, 1.2), (10.5, 3.9), (10.35, 3.9)], sy * 1.24 - 0.02, sy * 1.24 + 0.02, "white", 0.01, 1))  # cab extenders
    o.append(bar((10.2, 0.9, 1.0), (10.2, 0.9, 3.5), 0.07, "steel"))                              # the exhaust stack
    o.append(cyl(0.55, 0.14, (8.2, 0, 0.9), "charcoal", seg=24))                                  # the fifth wheel
    for x in (8.85, 7.55):
        for y in (-1.06, 1.06):
            o.append(prism([(x - 0.62, 1.02), (x + 0.62, 1.02), (x + 0.62, 1.07), (x - 0.62, 1.07)], y - 0.2, y + 0.2, "charcoal", 0.01, 1))
    # --- the low-bed trailer: a gooseneck over the fifth wheel dropping to the deck, its timber, rails, three axles
    neck = [(5.55, 0.34), (6.1, 0.34), (6.1, 1.04), (9.0, 1.04), (9.0, 1.34), (5.55, 1.34)]
    for y in (-0.55, 0.55):
        o.append(prism(neck, y - 0.12, y + 0.12, "charcoal", 0.02, 2))
    o.append(box((3.0, 1.3, 0.05), (7.5, 0, 1.34), "steel", 0.01))
    o.append(box((13.2, 2.55, 0.26), (-1.0, 0, 0.62), "charcoal", 0.02))
    for i in range(22):
        o.append(box((0.57, 2.32, 0.04), (-7.3 + i * 0.6, 0, 0.88), "oak", 0.004))
    for y in (-1.25, 1.25):
        o.append(box((13.2, 0.07, 0.1), (-1.0, y, 0.86), "steel", 0.012))
        for i in range(12):
            o.append(box((0.1, 0.05, 0.14), (-7.0 + i * 1.1, y * 1.03, 0.7), "steel", 0.01))       # stake pockets
    for x in (-6.4, -5.1, -3.8):
        for y in (-1.0, 1.0):
            wheel(o, x, y, r=0.4, w=0.52)
        o.append(prism([(x - 0.56, 0.9), (x + 0.56, 0.9), (x + 0.56, 0.94), (x - 0.56, 0.94)], -1.27, 1.27, "charcoal", 0.0))
    o.append(box((0.12, 2.5, 0.32), (-7.62, 0, 0.48), "charcoal", 0.02))
    for y in (-0.95, 0.95):
        o.append(box((0.04, 0.32, 0.14), (-7.7, y, 0.56), "terra", 0.01))
    for x in (4.9, 5.3):
        o.append(bar((x, -0.9, 0.0), (x, -0.9, 0.5), 0.05, "steel"))                              # the landing legs
        o.append(bar((x, 0.9, 0.0), (x, 0.9, 0.5), 0.05, "steel"))
    return piece("truck", o)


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
    crane(); truck()
    os.makedirs(OUT, exist_ok=True)
    bpy.ops.object.select_all(action="DESELECT")
    for o in PIECES:
        o.location = (0, 0, 0)
        o.select_set(True)
    path = os.path.join(OUT, "kit.glb")
    bpy.ops.export_scene.gltf(filepath=path, export_format="GLB", use_selection=True, export_apply=True, export_yup=True,
                              export_texcoords=False, export_normals=True, export_materials="EXPORT", export_cameras=False,
                              export_lights=False, export_meshopt_compression_enable=True)
    tris = {o.name: sum(len(p.vertices) - 2 for p in o.data.polygons) for o in PIECES}
    print("EXPORT", path, os.path.getsize(path) // 1024, "KB", sum(tris.values()), "tris", tris)
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(ROOT, "data", "fieldhouse-kit.blend"))


build()
