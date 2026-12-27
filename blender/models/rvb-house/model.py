"""
The rent-vs-buy hero house (board rent-vs-buy, look cardboard), modelled in the open Blender through its MCP add-on with
the data API only (bmesh, modifiers, materials; no operators), 2026-12-14. The same size and openings as the look's code
house (library/looks3d/cardboard: HOUSE), so the lit card and the rooms behind the windows line up:
  W 100, D 90, walls 82, roof peak 42 above, card 4 thick; windows (x, y, w, h) in the front wall: (0, 95, 26, 22) in the
  gable, (-18, 40, 42, 34) the big window with a cross, (25, 64, 16, 16); the door (25, 19.5, 17, 36).
Units are the look's (1 = 1 mm of the model, Blender metres hold the same numbers); three.js (x, y, z) is Blender
(x, -z, y), so the front faces -y. What it adds over the code house: bevelled card edges, real cardboard roof slabs (two
face sheets and a fluted core you see at the gable ends), window and door frames, corner strips, a ridge cap, a chimney.
Parts (names the pair part looks for): shell, roof, frames, chimney. Cutters are studio objects (not exported).
  run in the open Blender: the add-on's execute_code with this file's text, then save_blend(path)
"""
import math

import bmesh
import bpy

W, D, WALL, PEAK, T = 100.0, 90.0, 82.0, 42.0, 4.0
WINDOWS = [(0, 95, 26, 22, False), (-18, 40, 42, 34, True), (25, 64, 16, 16, False)]
DOOR = (25, 19.5, 17, 36)
COL = "rvb-house"


def mat(name, rgb, rough=0.95):
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes.get("Principled BSDF")
    b.inputs["Base Color"].default_value = (*rgb, 1)
    b.inputs["Roughness"].default_value = rough
    return m


def srgb(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c)


def obj(name, bm, coll, material=None):
    me = bpy.data.meshes.get(name) or bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    me.update()
    o = bpy.data.objects.get(name)
    if o is None:
        o = bpy.data.objects.new(name, me)
        coll.objects.link(o)
    o.data = me
    if material:
        me.materials.clear()
        me.materials.append(material)
    for p in me.polygons:
        p.use_smooth = False
    return o


def box(bm, cx, cy, cz, sx, sy, sz, rz=0.0, ry=0.0):
    """A box centred at (cx, cy, cz) in Blender axes, sized (sx, sy, sz), turned rz about z then ry about y."""
    r = bmesh.ops.create_cube(bm, size=1.0)
    vs = r["verts"]
    for v in vs:
        x, y, z = v.co.x * sx, v.co.y * sy, v.co.z * sz
        if ry:
            x, z = x * math.cos(ry) + z * math.sin(ry), -x * math.sin(ry) + z * math.cos(ry)
        if rz:
            x, y = x * math.cos(rz) - y * math.sin(rz), x * math.sin(rz) + y * math.cos(rz)
        v.co = (x + cx, y + cy, z + cz)
    return vs


def build():
    coll = bpy.data.collections.get(COL) or bpy.data.collections.new(COL)
    scene = bpy.data.scenes.get(COL) or bpy.data.scenes.new(COL)
    if coll.name not in scene.collection.children:
        scene.collection.children.link(coll)
    for o in list(coll.objects):
        bpy.data.objects.remove(o, do_unlink=True)
    card, edge, ink = mat("rvb-card", srgb("#ddd0be")), mat("rvb-card-edge", srgb("#c7b59c")), mat("rvb-door", srgb("#33251b"), 0.8)

    # the shell: the house's volume (a pentagon prism), hollowed by Solidify inward, the openings cut by a Boolean
    bm = bmesh.new()
    prof = [(-W / 2, 0), (W / 2, 0), (W / 2, WALL), (0, WALL + PEAK), (-W / 2, WALL)]
    front = [bm.verts.new((x, -D / 2, z)) for x, z in prof]
    back = [bm.verts.new((x, D / 2, z)) for x, z in prof]
    bm.faces.new(front[::-1])
    bm.faces.new(back)
    for i in range(5):
        j = (i + 1) % 5
        bm.faces.new((front[i], front[j], back[j], back[i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    shell = obj("shell", bm, coll, card)
    sol = shell.modifiers.new("card", "SOLIDIFY")
    sol.thickness, sol.offset, sol.use_even_offset = T, -1.0, True

    bm = bmesh.new()
    for x, z, w, h, _ in WINDOWS:
        box(bm, x, -D / 2, z, w, T * 4, h)
    dx, dz, dw, dh = DOOR
    box(bm, dx, -D / 2, dz, dw, T * 4, dh)
    cut = obj("cutters", bm, coll)
    cut.display_type, cut.hide_render, cut["studio"] = "WIRE", True, True
    boo = shell.modifiers.new("openings", "BOOLEAN")
    boo.operation, boo.object, boo.solver = "DIFFERENCE", cut, "EXACT"
    bev = shell.modifiers.new("edges", "BEVEL")
    bev.width, bev.segments, bev.limit_method = 0.5, 2, "ANGLE"
    shell.modifiers.new("normals", "WEIGHTED_NORMAL").keep_sharp = True

    # the roof: two cardboard slabs a side (top sheet, fluted core, bottom sheet), overhanging the walls and gables
    run, drop = W / 2 + 7, PEAK + 6
    ang, slope, length = math.atan2(drop, run), math.hypot(run, drop), D + 12
    bm = bmesh.new()
    flute = bmesh.new()
    for s in (-1, 1):
        cx, cz = s * run / 2, WALL + PEAK - drop / 2 + 2.4
        nx, nz = s * math.sin(ang), math.cos(ang)   # the slab's outward normal (x, z)
        for off, th in ((1.35, 0.7), (-1.35, 0.7)):
            box(bm, cx + nx * off, 0, cz + nz * off, slope, length, th, ry=s * ang)
        # the fluted core: a sine-wave sheet between the faces, its waves running down the slope
        n_wave, amp = 28, 0.9
        verts = []
        for i in range(n_wave * 4 + 1):
            u = -slope / 2 + slope * i / (n_wave * 4)
            w = amp * math.sin(i * math.pi / 2)
            row = []
            for y in (-length / 2, length / 2):
                lx = u * math.cos(ang) * s + nx * w
                lz = -u * math.sin(ang) + nz * w
                row.append(flute.verts.new((cx + lx, y, cz + lz)))
            verts.append(row)
        for a, b in zip(verts, verts[1:]):
            flute.faces.new((a[0], b[0], b[1], a[1]))
    roof = obj("roof", bm, coll, card)
    rb = roof.modifiers.new("edges", "BEVEL")
    rb.width, rb.segments = 0.25, 1
    core = obj("roof-core", flute, coll, edge)
    cs = core.modifiers.new("card", "SOLIDIFY")
    cs.thickness = 0.35
    # ridge cap: a folded strip over the peak
    bm = bmesh.new()
    for s in (-1, 1):
        box(bm, s * 3.2, 0, WALL + PEAK + 5.1, 7.5, length + 1, 0.9, ry=s * ang)
    ridge = obj("ridge", bm, coll, card)

    # frames round each opening, sills, a door frame and step, corner strips, a chimney
    bm = bmesh.new()
    fy = -D / 2 - 0.9
    for x, z, w, h, cross in WINDOWS:
        for zz in (z - h / 2 - 1.2, z + h / 2 + 1.2):
            box(bm, x, fy, zz, w + 4.8, 1.8, 2.4)
        for xx in (x - w / 2 - 1.2, x + w / 2 + 1.2):
            box(bm, xx, fy, z, 2.4, 1.8, h)
        box(bm, x, -D / 2 - 2.5, z - h / 2 - 2.6, w + 7, 5, 2.2)   # the sill
        if cross:
            box(bm, x, -D / 2 + T / 2, z, 2, 2, h)
            box(bm, x, -D / 2 + T / 2, z + h * .18, w, 2, 2)
    box(bm, dx, fy, dz + dh / 2 + 1.4, dw + 5, 1.8, 2.8)
    for xx in (dx - dw / 2 - 1.3, dx + dw / 2 + 1.3):
        box(bm, xx, fy, dz, 2.6, 1.8, dh)
    box(bm, dx, -D / 2 - 7, 1.75, 30, 14, 3.5)   # the step
    for xx in (-W / 2 - 0.6, W / 2 + 0.6):
        for yy in (-D / 2 - 0.6, D / 2 + 0.6):
            box(bm, xx, yy, WALL / 2, 3.2, 3.2, WALL)
    frames = obj("frames", bm, coll, card)
    fb = frames.modifiers.new("edges", "BEVEL")
    fb.width, fb.segments = 0.3, 1

    bm = bmesh.new()
    cxh, cyh = W / 2 - 22, D / 4
    zt = WALL + PEAK * (1 - (cxh + 5) / (W / 2)) + 20
    box(bm, cxh, cyh, (WALL + zt) / 2 + 6, 13, 13, zt - WALL)
    box(bm, cxh, cyh, zt + 7.5, 16, 16, 2.6)
    chim = obj("chimney", bm, coll, card)
    chb = chim.modifiers.new("edges", "BEVEL")
    chb.width, chb.segments = 0.4, 1

    # the door leaf, set into its opening
    bm = bmesh.new()
    box(bm, dx, -D / 2 + T * .7, dz, dw, 1.2, dh)
    obj("door", bm, coll, ink)
    return {"objects": [o.name for o in coll.objects], "scene": scene.name}


def save_blend(path):
    """The model's scene to its own .blend (data API: libraries.write, so the open file is untouched)."""
    scene = bpy.data.scenes[COL]
    bpy.data.libraries.write(path, {scene}, path_remap="RELATIVE_ALL", fake_user=True)
    return path


result = build()
