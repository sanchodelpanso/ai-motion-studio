"""
The Oak & Linen room in Blender, from layout.json: shell with door openings, black steel doors, sheer curtains, the
oak kitchen (tiles, marble top, hood), the tall block, sideboard, dining set, coffee table, lamps, art, rug, and the
generated objects; lit by a garden HDRI through the doors; framed by the hero camera. Every surface has a material key;
looks.json maps keys to PBR looks (or "gray" renders them flat, for lining the camera up with the picture).

  Blender -b --factory-startup --python room.py -- run.json
run.json: {"layout": "layout.json", "looks": "looks.json" | "gray", "out": "renders/x.png", "samples": 64,
           "scale": 0.5, "device": "CPU", "blend": "renders/x.blend", "skip": ["generated"], "overlay": false}
"""
import json
import math
import os
import sys

import bmesh
import bpy
from mathutils import Vector

KIT = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, KIT)
import blib  # noqa: E402
from paths import HDRI  # noqa: E402

RUN = os.path.abspath(sys.argv[sys.argv.index("--") + 1])
HERE = os.path.dirname(RUN)           # the board's work folder: layout, looks, models and renders are relative to it
run = json.load(open(RUN))
lay = json.load(open(os.path.join(HERE, run.get("layout", "layout.json"))))
gray = run.get("looks", "gray") == "gray"
looks = {} if gray else json.load(open(os.path.join(HERE, run["looks"])))
skip = set(run.get("skip", []))
for o in list(bpy.data.objects):
    bpy.data.objects.remove(o, do_unlink=True)
scene = bpy.context.scene
_mats = {}

GRAY = {"floor": "#b89a78", "plaster": "#e6ddd2", "ceiling": "#efe9e2", "oak": "#c9a57a", "oak_dark": "#8a6a48",
        "tile": "#d9cdb9", "marble": "#202020", "steel": "#151515", "glass": "#ffffff", "linen": "#efe6d8",
        "boucle": "#cdbfae", "walnut": "#4a3426", "walnut_dark": "#3a2c24", "opal": "#fff6e8", "rug": "#cbbca6",
        "paper": "#e8e0d2", "canvas": "#b49576", "hood": "#e2d6c4", "ceramic": "#e9e2d6", "leather": "#9b8572"}


def mat(key):
    if key in _mats:
        return _mats[key]
    if key == "glass":
        m = glass()                              # glass stays glass, or no daylight gets in
    elif gray or key not in looks:
        m = blib.flat(key, GRAY.get(key, "#bbbbbb"))
        if key == "opal":
            m = opal(looks.get("opal", {}).get("strength", 4) if not gray else 0)
    else:
        lk = looks[key]
        m = {"glass": glass, "opal": lambda: opal(lk.get("strength", 4)), "tiles": lambda: tiles(lk),
             "linen": lambda: sheer(lk), "steel": lambda: metal(lk), "canvas": lambda: canvas(lk)}.get(
            lk.get("kind"), lambda: blib.pbr(key, lk["id"], lk))()
    _mats[key] = m
    return m


def glass():
    m, n, _ = blib.new_material("glass")
    b = n["Principled BSDF"]
    b.inputs["Transmission Weight"].default_value = 1
    b.inputs["Roughness"].default_value = 0.02
    b.inputs["IOR"].default_value = 1.5
    return m


def opal(strength):
    m, n, l = blib.new_material("opal")
    b = n["Principled BSDF"]
    b.inputs["Base Color"].default_value = (1, 0.97, 0.92, 1)
    b.inputs["Subsurface Weight"].default_value = 0.6
    b.inputs["Roughness"].default_value = 0.35
    b.inputs["Emission Color"].default_value = (1, 0.78, 0.52, 1)
    b.inputs["Emission Strength"].default_value = strength
    return m


def metal(lk):
    m, n, _ = blib.new_material("steel")
    b = n["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*blib.hex_linear(lk.get("color", "#1a1a1a")), 1)
    b.inputs["Metallic"].default_value = lk.get("metallic", 0.7)
    b.inputs["Roughness"].default_value = lk.get("roughness", 0.38)
    return m


def tiles(lk):
    """Stacked vertical glazed tiles with dark grout: Blender's brick texture with no offset, a little tone per tile."""
    m, n, l = blib.new_material("tiles")
    b = n["Principled BSDF"]
    tc, br = n.new("ShaderNodeTexCoord"), n.new("ShaderNodeTexBrick")
    mp = n.new("ShaderNodeMapping")
    mp.inputs["Rotation"].default_value = (math.radians(90), 0, 0)      # the wall's x-z plane onto the texture's x-y
    l.new(tc.outputs["Object"], mp.inputs["Vector"])
    l.new(mp.outputs["Vector"], br.inputs["Vector"])
    br.offset, br.squash, br.offset_frequency = 0.0, 1.0, 1
    br.inputs["Scale"].default_value = 1.0
    br.inputs["Brick Width"].default_value = lk.get("tile_w", 0.048)
    br.inputs["Row Height"].default_value = lk.get("tile_h", 0.29)
    br.inputs["Mortar Size"].default_value = lk.get("grout", 0.0035)
    br.inputs["Mortar Smooth"].default_value = 0.3
    br.inputs["Color1"].default_value = (*blib.hex_linear(lk.get("color", "#dccfba")), 1)
    br.inputs["Color2"].default_value = (*blib.hex_linear(lk.get("color2", "#d2c4ae")), 1)
    br.inputs["Mortar"].default_value = (*blib.hex_linear(lk.get("grout_color", "#2a2420")), 1)
    l.new(br.outputs["Color"], b.inputs["Base Color"])
    b.inputs["Roughness"].default_value = lk.get("roughness", 0.22)
    bump = n.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value, bump.inputs["Distance"].default_value = 0.8, 0.002
    inv = n.new("ShaderNodeMath")
    inv.operation = "SUBTRACT"
    inv.inputs[0].default_value = 1
    l.new(br.outputs["Fac"], inv.inputs[1])
    l.new(inv.outputs[0], bump.inputs["Height"])
    l.new(bump.outputs["Normal"], b.inputs["Normal"])
    return m


def sheer(lk):
    """Sheer linen: the weave from a fabric set, translucent and partly see-through, glowing where daylight comes through."""
    m = blib.pbr("linen", lk["id"], lk)
    n, l = m.node_tree.nodes, m.node_tree.links
    b = n["Principled BSDF"]
    b.inputs["Transmission Weight"].default_value = lk.get("transmission", 0.35)
    b.inputs["Subsurface Weight"].default_value = 0.0
    b.inputs["Alpha"].default_value = lk.get("alpha", 0.55)
    return m


def canvas(lk):
    m, n, l = blib.new_material("canvas")
    t = n.new("ShaderNodeTexImage")
    t.image = bpy.data.images.load(os.path.join(HERE, lk["image"]))
    l.new(t.outputs["Color"], n["Principled BSDF"].inputs["Base Color"])
    n["Principled BSDF"].inputs["Roughness"].default_value = 0.85
    return m


# ------------------------------------------------------------------------------------------------------- geometry
def obj(name, me, key=None):
    o = bpy.data.objects.new(name, me)
    scene.collection.objects.link(o)
    if key:
        me.materials.append(mat(key))
    return o


def box(name, x0, x1, y0, y1, z0, z1, key, bevel=0.0, segments=2):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts:
        v.co.x = x0 + (v.co.x + 0.5) * (x1 - x0)
        v.co.y = y0 + (v.co.y + 0.5) * (y1 - y0)
        v.co.z = z0 + (v.co.z + 0.5) * (z1 - z0)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    o = obj(name, me, key)
    if bevel:
        mod = o.modifiers.new("bevel", "BEVEL")
        mod.width, mod.segments, mod.limit_method = bevel, segments, "ANGLE"
        mod.harden_normals = False
        for p in me.polygons:
            p.use_smooth = True
    return o


def cyl(name, x, y, z0, z1, r, key, verts=48, bevel=0.0, r_top=None):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=verts, radius1=r, radius2=r if r_top is None else r_top, depth=z1 - z0)
    bmesh.ops.translate(bm, verts=bm.verts, vec=(x, y, (z0 + z1) / 2))
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    for p in me.polygons:
        p.use_smooth = True
    o = obj(name, me, key)
    if bevel:
        mod = o.modifiers.new("bevel", "BEVEL")
        mod.width, mod.segments, mod.limit_method = bevel, 3, "ANGLE"
    return o


def rod(name, pts, r, key):
    """A tube through points (lamp arms, chair frames)."""
    cu = bpy.data.curves.new(name, "CURVE")
    cu.dimensions = "3D"
    cu.bevel_depth, cu.bevel_resolution = r, 4
    sp = cu.splines.new("POLY")
    sp.points.add(len(pts) - 1)
    for p, c in zip(sp.points, pts):
        p.co = (*c, 1)
    o = bpy.data.objects.new(name, cu)
    scene.collection.objects.link(o)
    cu.materials.append(mat(key))
    return o


def sphere(name, x, y, z, r, key):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=48, v_segments=24, radius=r)
    bmesh.ops.translate(bm, verts=bm.verts, vec=(x, y, z))
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    for p in me.polygons:
        p.use_smooth = True
    return obj(name, me, key)


def group(name, objs, at=(0, 0, 0), rot=0):
    e = bpy.data.objects.new(name, None)
    scene.collection.objects.link(e)
    for o in objs:
        o.parent = e
    e.location = at
    e.rotation_euler.z = math.radians(rot)
    return e


R = lay["room"]
W, D, H, T, DH = R["W"], R["D"], R["H"], R["T"], R["door_h"]
hx, hy = W / 2, D / 2

# ------------------------------------------------------------------------------------------------------------ shell
AL = lay.get("alcove", {"x": [-hx, -hx], "back_y": hy})
ax0, ax1, ay = AL["x"][0], AL["x"][1], AL["back_y"]
box("floor", -hx - T, hx + T, -hy - T, max(hy, ay) + T, -0.05, 0, "floor")
box("ceiling", -hx - T, hx + T, -hy - T, max(hy, ay) + T, H, H + 0.1, "ceiling")
bd, rd = R["back_door"], R["right_door"]
# back wall, with its door opening; left of the alcove's end it steps back to the kitchen wall
box("back_l", ax1, bd[0], hy, hy + T, 0, H, "plaster")
box("back_r", bd[1], hx + T, hy, hy + T, 0, H, "plaster")
box("back_lintel", bd[0], bd[1], hy, hy + T, DH, H, "plaster")
if ay > hy:
    box("alcove_back", -hx - T, ax1 + T, ay, ay + T, 0, H, "plaster")
    box("alcove_side", ax1, ax1 + T, hy, ay, 0, H, "plaster")
# right wall, with its door opening
box("right_f", hx, hx + T, -hy - T, rd[0], 0, H, "plaster")
box("right_b", hx, hx + T, rd[1], hy, 0, H, "plaster")
box("right_lintel", hx, hx + T, rd[0], rd[1], DH, H, "plaster")
box("left", -hx - T, -hx, -hy - T, max(hy, ay) + T, 0, H, "plaster")
box("front", -hx - T, hx + T, -hy - T, -hy, 0, H, "plaster")
for nm, (x0, x1, y0, y1) in {"sk_back_l": (ax1, bd[0], hy - 0.012, hy), "sk_back_r": (bd[1], hx, hy - 0.012, hy),
                              "sk_right": (hx - 0.012, hx, -hy, rd[0])}.items():
    box(nm, x0, x1, y0, y1, 0, 0.09, "plaster")
# downlights: small discs in the ceiling
for i, x in enumerate([-3.2, -1.2, 0.8, 2.8]):
    for j, y in enumerate([-1.6, 1.4]):
        cyl(f"downlight_{i}{j}", x, y, H - 0.004, H, 0.04, "opal", verts=24)


def door(name, a, b, wall):
    """A black steel double glass door filling an opening from a to b along the wall ('back' or 'right')."""
    parts, ft, fd, mw = [], 0.05, 0.06, 0.035
    w, c = b - a, (a + b) / 2
    def place(u0, u1, z0, z1, key, d=fd):
        if wall == "back":
            return box(f"{name}_{len(parts)}", u0, u1, hy + 0.07 - d / 2, hy + 0.07 + d / 2, z0, z1, key)
        return box(f"{name}_{len(parts)}", hx + 0.07 - d / 2, hx + 0.07 + d / 2, u0, u1, z0, z1, key)
    for u0, u1, z0, z1 in [(a, a + ft, 0, DH), (b - ft, b, 0, DH), (a, b, DH - ft, DH), (a, b, 0, 0.03),
                           (c - mw / 2, c + mw / 2, 0.03, DH - ft)]:
        parts.append(place(u0, u1, z0, z1, "steel"))
    for u0, u1 in [(a + ft, c - mw / 2), (c + mw / 2, b - ft)]:
        parts.append(place(u0, u1, 0.03, DH - ft, "glass", d=0.008))
    return parts


door("door_back", bd[0], bd[1], "back")
door("door_right", rd[0], rd[1], "right")


def curtain(name, a, b, wall, gather=1.8):
    """A pleated sheer panel hanging from the ceiling track along the wall, from a to b."""
    n_folds = max(3, int((b - a) * gather / 0.12))
    bm = bmesh.new()
    cols = n_folds * 8 + 1
    amp = 0.035
    rows = []
    for zi, z in enumerate((0.015, H - 0.03)):
        row = []
        for i in range(cols):
            u = a + (b - a) * i / (cols - 1)
            off = amp * math.sin(i / 8 * 2 * math.pi) + (0.01 * math.sin(i / 3.1) if zi == 0 else 0)
            co = (u, hy - 0.16 + off, z) if wall == "back" else (hx - 0.16 + off, u, z)
            row.append(bm.verts.new(co))
        rows.append(row)
    for i in range(cols - 1):
        bm.faces.new((rows[0][i], rows[0][i + 1], rows[1][i + 1], rows[1][i]))
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    for p in me.polygons:
        p.use_smooth = True
    return obj(name, me, "linen")


CU = lay.get("curtains", {"back": [[bd[0] - 0.55, bd[0] + 0.25], [bd[1] - 0.15, hx - 0.05]],
                          "right": [[rd[1] - 0.2, hy - 0.05], [rd[0] - 0.65, rd[0] + 0.2]]})
for wall_name, spans in CU.items():
    for i, (a, b) in enumerate(spans):
        curtain(f"curtain_{wall_name}{i}", a, b, wall_name)
box("track_back", min(a for a, _ in CU["back"]) - 0.05, hx - 0.02, hy - 0.18, hy - 0.15, H - 0.02, H, "steel")
box("track_right", hx - 0.18, hx - 0.15, min(a for a, _ in CU["right"]) - 0.05, hy - 0.02, H - 0.02, H, "steel")

# ---------------------------------------------------------------------------------------------------------- kitchen
K = lay["kitchen"]
kx0, kx1, kd, top, pl = K["x"][0], K["x"][1], K["depth"], K["counter"], K["plinth"]
hy_room = hy
hy = K.get("back_y", hy)            # the kitchen stands against the alcove's wall
ky0 = hy - kd
box("k_plinth", kx0, kx1, ky0 + 0.06, hy, 0, pl, "oak_dark")
box("k_body", kx0, kx1, ky0 + 0.02, hy, pl, top - 0.03, "oak")
n_doors = max(2, round((kx1 - kx0) / 0.6))
dw = (kx1 - kx0) / n_doors
for i in range(n_doors):
    box(f"k_door{i}", kx0 + i * dw + 0.0015, kx0 + (i + 1) * dw - 0.0015, ky0, ky0 + 0.02, pl + 0.003, top - 0.034, "oak", bevel=0.001)
box("k_top", kx0, kx1, ky0 - 0.01, hy, top - 0.03, top, "marble", bevel=0.002)
box("k_tiles", kx0, kx1, hy - 0.008, hy, top, H, "tile")
hd = K["hood"]
box("k_hood", hd["x"] - hd["w"] / 2, hd["x"] + hd["w"] / 2, hy - hd["d"], hy - 0.008, hd["z"][0], hd["z"][1], "hood", bevel=0.17, segments=12)
box("k_hob", K["hob_x"] - 0.3, K["hob_x"] + 0.3, ky0 + 0.07, ky0 + 0.55, top, top + 0.004, "marble")
box("k_sink", K["sink_x"] - 0.27, K["sink_x"] + 0.27, ky0 + 0.1, ky0 + 0.48, top - 0.001, top + 0.001, "steel")
rod("k_tap", [(K["sink_x"], hy - 0.07, top), (K["sink_x"], hy - 0.07, top + 0.32), (K["sink_x"], hy - 0.2, top + 0.34),
              (K["sink_x"], hy - 0.25, top + 0.22)], 0.012, "steel")
cyl("k_kettle", -1.0, hy - 0.2, top, top + 0.2, 0.075, "steel", r_top=0.06, bevel=0.01)

# ------------------------------------------------------------------------------------------------------- tall block
hy = hy_room
TB = lay["tall"]
tx0, tx1, th = TB["x"][0], TB["x"][1], TB["h"]
ty0, ty1 = TB["y"]
black = "glass_black" if "glass_black" in looks else "marble"
box("t_plinth", tx0 + 0.06, tx1, ty0 + 0.06, ty1, 0, pl, "oak_dark")
box("t_body", tx0 + 0.02, tx1, ty0, ty1, pl, th, "oak")
# its doors face the kitchen (the left face); the end facing the room is one oak panel
oy0, oy1 = TB["oven_y"]
cols = [(ty0, oy0), (oy0, oy1), (oy1, ty1)]
for ci, (c0, c1) in enumerate(cols):
    for nm, z0, z1 in ((("low", pl, 0.86), ("high", 1.9, th)) if ci == 1 else (("full", pl, th),)):
        box(f"t_door{ci}{nm}", tx0, tx0 + 0.02, c0 + 0.0015, c1 - 0.0015, z0 + 0.003, z1 - 0.003, "oak", bevel=0.001)
box("t_oven", tx0 - 0.005, tx0 + 0.02, oy0 + 0.02, oy1 - 0.02, 0.88, 1.46, black)
box("t_micro", tx0 - 0.005, tx0 + 0.02, oy0 + 0.02, oy1 - 0.02, 1.48, 1.88, black)
box("t_end", tx0, tx1, ty0 - 0.02, ty0, pl + 0.003, th - 0.003, "oak", bevel=0.001)

# ------------------------------------------------------------------------------------------------------- furniture
S = lay["sideboard"]
sw, sd, sh = S["size"]
sb = [box("sb_plinth", -sw / 2 + 0.04, sw / 2 - 0.04, -sd / 2 + 0.04, sd / 2, 0, 0.08, "oak_dark"),
      box("sb_body", -sw / 2, sw / 2, -sd / 2, sd / 2, 0.08, sh - 0.22, "oak", bevel=0.002),
      box("sb_top", -sw / 2, sw / 2, -sd / 2, sd / 2, sh - 0.025, sh, "oak", bevel=0.002),
      box("sb_shelf_back", -sw / 2 + 0.02, sw / 2 - 0.02, sd / 2 - 0.02, sd / 2, sh - 0.22, sh - 0.025, "oak"),
      box("sb_side_l", -sw / 2, -sw / 2 + 0.02, -sd / 2, sd / 2, sh - 0.22, sh - 0.025, "oak"),
      box("sb_side_r", sw / 2 - 0.02, sw / 2, -sd / 2, sd / 2, sh - 0.22, sh - 0.025, "oak"),
      box("sb_shelf", -sw / 2, sw / 2, -sd / 2, sd / 2, sh - 0.24, sh - 0.22, "oak")]
for i in range(3):
    sb.append(box(f"sb_door{i}", -sw / 2 + i * sw / 3 + 0.002, -sw / 2 + (i + 1) * sw / 3 - 0.002, -sd / 2 - 0.018, -sd / 2,
                  0.085, sh - 0.245, "oak", bevel=0.001))
for i, (bx, n) in enumerate(((-0.55, 3), (0.1, 4))):
    for k in range(n):
        sb.append(box(f"sb_book{i}{k}", bx, bx + 0.28 - 0.02 * k, -0.12, 0.12, sh - 0.22 + k * 0.035, sh - 0.22 + (k + 1) * 0.035 - 0.003, "paper"))
group("sideboard", sb, (*S["at"], 0), S["rot"])

A = lay["art"]
aw, ah = A["size"]
art = [box("art_frame", -aw / 2, aw / 2, -0.015, 0.015, -ah / 2, ah / 2, "oak", bevel=0.003),
       box("art_canvas", -aw / 2 + 0.03, aw / 2 - 0.03, -0.02, -0.014, -ah / 2 + 0.03, ah / 2 - 0.03, "canvas")]
group("art", art, tuple(A["at"]), A["rot"])

DT = lay["dining_table"]
tw, tdp, tht = DT["size"]
tbl = [box("dt_top", -tw / 2, tw / 2, -tdp / 2, tdp / 2, tht - 0.04, tht, "oak", bevel=0.006)]
for sx in (-1, 1):
    for sy in (-1, 1):
        lx, ly = sx * (tw / 2 - 0.22), sy * 0.2
        tbl.append(rod(f"dt_leg{sx}{sy}", [(lx + sx * 0.06, ly + sy * 0.12, 0.0), (lx, ly, tht - 0.04)], 0.024, "oak"))
    tbl.append(box(f"dt_rail{sx}", sx * (tw / 2 - 0.27), sx * (tw / 2 - 0.17), -0.36, 0.36, tht - 0.09, tht - 0.04, "oak", bevel=0.005))
group("dining_table", tbl, (*DT["at"], 0), 0)


def dining_chair(name):
    p = [box(f"{name}_seat", -0.235, 0.235, -0.23, 0.23, 0.42, 0.47, "leather", bevel=0.02, segments=4)]
    for sx in (-1, 1):
        p.append(rod(f"{name}_legf{sx}", [(sx * 0.21, -0.2, 0), (sx * 0.2, -0.19, 0.42)], 0.0105, "steel"))
        p.append(rod(f"{name}_legb{sx}", [(sx * 0.21, 0.22, 0), (sx * 0.2, 0.2, 0.42), (sx * 0.2, 0.24, 0.86)], 0.0105, "steel"))
    bm = bmesh.new()   # a curved plywood back
    segs, verts = 24, []
    for i in range(segs + 1):
        t = i / segs - 0.5
        x, y = t * 0.44, 0.235 + 0.06 * (t * 2) ** 2
        verts.append([bm.verts.new((x, y, 0.6)), bm.verts.new((x, y, 0.88))])
    for i in range(segs):
        bm.faces.new((verts[i][0], verts[i + 1][0], verts[i + 1][1], verts[i][1]))
    me = bpy.data.meshes.new(f"{name}_back")
    bm.to_mesh(me)
    bm.free()
    for poly in me.polygons:
        poly.use_smooth = True
    back = obj(f"{name}_back", me, "walnut")
    sol = back.modifiers.new("ply", "SOLIDIFY")
    sol.thickness = 0.012
    bev = back.modifiers.new("soft", "BEVEL")
    bev.width, bev.segments = 0.004, 2
    p.append(back)
    return p


for i, (x, y, r) in enumerate(lay["dining_chairs"]):
    group(f"dining_chair{i}", dining_chair(f"dc{i}"), (x, y, 0), r)

CT = lay["coffee_table"]
ct = [cyl("ct_top", 0, 0, CT["h"] - 0.05, CT["h"], CT["r"], "walnut_dark", verts=96, bevel=0.01)]
for k in range(4):
    a = math.radians(45 + 90 * k)
    ct.append(cyl(f"ct_leg{k}", math.cos(a) * CT["r"] * 0.55, math.sin(a) * CT["r"] * 0.55, 0, CT["h"] - 0.05, 0.075, "walnut_dark", bevel=0.01))
ct.append(box("ct_book1", -0.12, 0.16, -0.08, 0.12, CT["h"], CT["h"] + 0.03, "paper"))
ct.append(box("ct_book2", -0.1, 0.14, -0.06, 0.1, CT["h"] + 0.03, CT["h"] + 0.055, "canvas"))
group("coffee_table", ct, (*CT["at"], 0), 0)

def soft(o, levels=2):
    """Upholstery softness: a subdivision over the bevelled block."""
    sub = o.modifiers.new("soft", "SUBSURF")
    sub.levels = sub.render_levels = levels
    return o


def sofa(name, w, d, h):
    """A low modern three-seat: thin black legs, base, arms, back, two seat and two back cushions, and throw pillows."""
    leg_h, arm_w, base_top = 0.12, 0.2, 0.40
    p = []
    for sx in (-1, 1):
        for sy in (-1, 1):
            p.append(cyl(f"{name}_leg{sx}{sy}", sx * (w / 2 - 0.12), sy * (d / 2 - 0.1), 0, leg_h + 0.01, 0.011, "steel", verts=16))
    p.append(soft(box(f"{name}_base", -w / 2, w / 2, -d / 2, d / 2, leg_h, base_top - 0.1, "boucle", bevel=0.035, segments=4), 1))
    for sx in (-1, 1):
        x0, x1 = (w / 2 - arm_w, w / 2) if sx > 0 else (-w / 2, -w / 2 + arm_w)
        p.append(soft(box(f"{name}_arm{sx}", x0, x1, -d / 2, d / 2, leg_h, 0.62, "boucle", bevel=0.07, segments=5)))
    p.append(soft(box(f"{name}_back", -w / 2 + arm_w - 0.01, w / 2 - arm_w + 0.01, d / 2 - 0.2, d / 2, leg_h, h - 0.02, "boucle", bevel=0.07, segments=5)))
    cw = (w - 2 * arm_w) / 2
    for i in range(2):
        x0 = -w / 2 + arm_w + i * cw
        p.append(soft(box(f"{name}_seat{i}", x0 + 0.005, x0 + cw - 0.005, -d / 2 + 0.01, d / 2 - 0.2, base_top - 0.1, base_top + 0.04, "boucle", bevel=0.06, segments=5)))
        bc = soft(box(f"{name}_backc{i}", x0 + 0.01, x0 + cw - 0.01, d / 2 - 0.4, d / 2 - 0.2, base_top + 0.03, h + 0.02, "boucle", bevel=0.08, segments=5))
        p.append(bc)
    for nm, x, size, key, tilt in ((f"{name}_pillow_rust", 0.25, 0.46, "velvet", 12), (f"{name}_pillow_beige", 0.55, 0.5, "boucle_pillow", -6)):
        pl_ = soft(box(nm, -size / 2, size / 2, -0.07, 0.07, -size / 2, size / 2, key, bevel=0.06, segments=4), 2)
        pl_.location = (x, d / 2 - 0.42, base_top + 0.04 + size / 2 - 0.04)
        pl_.rotation_euler = (math.radians(-14), 0, math.radians(tilt))
        p.append(pl_)
    return p


def pampas(name, x, y, z0, h=1.1):
    """A ribbed ceramic vase with pampas plumes fanned in a V: stems as thin tubes, plumes as hair grown from
    elongated emitters (TRELLIS turns wispy things into flat cards, so these are built)."""
    vh, vr = 0.32, 0.065
    bm = bmesh.new()
    segs, rows = 96, 12
    ring = []
    for j in range(rows + 1):
        z = vh * j / rows
        r = vr * (0.94 + 0.06 * math.sin(math.pi * j / rows))
        rib = lambda i: r + 0.004 * max(0, math.cos(i / segs * 2 * math.pi * 24))
        ring.append([bm.verts.new((rib(i) * math.cos(i / segs * 2 * math.pi), rib(i) * math.sin(i / segs * 2 * math.pi), z))
                     for i in range(segs)])
    for j in range(rows):
        for i in range(segs):
            bm.faces.new((ring[j][i], ring[j][(i + 1) % segs], ring[j + 1][(i + 1) % segs], ring[j + 1][i]))
    bm.faces.new(list(reversed(ring[0])))
    me = bpy.data.meshes.new(f"{name}_vase")
    bm.to_mesh(me)
    bm.free()
    for p in me.polygons:
        p.use_smooth = True
    vase = obj(f"{name}_vase", me, "ceramic")
    vase.location = (x, y, z0)
    hair_m, hn, hl = blib.new_material(f"{name}_plume")
    hb = hn["Principled BSDF"]
    hb.inputs["Base Color"].default_value = (*blib.hex_linear("#cfb592"), 1)
    hb.inputs["Roughness"].default_value = 0.6
    _mats[f"{name}_plume"] = hair_m
    for k, (tilt, turn, length) in enumerate(((-24, 10, 0.42), (22, -8, 0.46), (-6, 40, 0.36), (8, 200, 0.3))):
        t, a = math.radians(tilt), math.radians(turn)
        base = Vector((x, y, z0 + vh - 0.02))
        top = base + Vector((math.sin(t) * math.cos(a), math.sin(t) * math.sin(a), math.cos(t))) * (h - vh - length * 0.6)
        rod(f"{name}_stem{k}", [tuple(base), tuple(base + (top - base) * 0.5 + Vector((0, 0, 0.02))), tuple(top)], 0.003, "paper")
        # the plume: hundreds of fine strands leaving the stem's last stretch, curving out and up
        axis = (top - base).normalized()
        side = axis.cross(Vector((0, 0, 1)) if abs(axis.z) < 0.99 else Vector((1, 0, 0))).normalized()
        up2 = axis.cross(side)
        cu = bpy.data.curves.new(f"{name}_plume{k}", "CURVE")
        cu.dimensions, cu.bevel_depth, cu.bevel_resolution = "3D", 0.0007, 0
        import random
        rnd = random.Random(k * 31 + 7)
        for n in range(2600):
            tt = rnd.random()
            root = top - axis * length * 0.15 + axis * length * tt
            ang = rnd.random() * 2 * math.pi
            spread = (0.02 + 0.075 * math.sin(math.pi * min(1, tt * 1.05))) * (0.55 + 0.45 * rnd.random())
            outdir = (side * math.cos(ang) + up2 * math.sin(ang) * 0.7)
            mid = root + outdir * spread * 0.55 + axis * spread * 0.5
            tip = root + outdir * spread + axis * spread * 1.1 + Vector((0, 0, -0.004))
            sp = cu.splines.new("POLY")
            sp.points.add(2)
            for p, c in zip(sp.points, (root, mid, tip)):
                p.co = (*c, 1)
        plume = bpy.data.objects.new(f"{name}_plume{k}", cu)
        scene.collection.objects.link(plume)
        cu.materials.append(hair_m)
    return vase


if "pampas" in lay:
    PA = lay["pampas"]
    z_on = {"table": lay["dining_table"]["size"][2], "counter": top}.get(PA.get("on"), 0)
    pampas("pampas", PA["at"][0], PA["at"][1], z_on, PA.get("h", 1.1))

if "sofa" in lay:
    SF = lay["sofa"]
    group("sofa", sofa("sf", *SF["size"]), (*SF["at"], 0), SF["rot"])

RG = lay["rug"]
rug = box("rug", -RG["size"][0] / 2, RG["size"][0] / 2, -RG["size"][1] / 2, RG["size"][1] / 2, 0, 0.012, "rug", bevel=0.004)
rug.location = (*RG["at"], 0)
rug.rotation_euler.z = math.radians(RG.get("rot", 0))

# ------------------------------------------------------------------------------------------------------------ lamps
P = lay["pendant"]
px, py = P["at"]
rod("pendant_rod", [(px + 0.5, py, H), (px + 0.5, py, P["globe_z"] + 0.85), (px - 0.05, py, P["globe_z"] + 0.35),
                    (px - 0.05, py, P["globe_z"] + P["globe_r"])], 0.009, "steel")
sphere("pendant_globe", px - 0.05, py, P["globe_z"], P["globe_r"], "opal")
for i, (x, y, z) in enumerate(lay["sconces"]):        # y: the wall they are fixed to
    cyl(f"sconce{i}_plate", x, y - 0.015, z - 0.04, z + 0.04, 0.036, "steel")
    rod(f"sconce{i}_arm", [(x, y - 0.01, z), (x, y - 0.1, z)], 0.008, "steel")
    sphere(f"sconce{i}_globe", x, y - 0.16, z - 0.01, 0.07, "opal")
WL = lay["wall_lamp"]
wx, wy, wz = WL["at"]
cyl("wl_plate", wx, wy, wz - 0.05, wz + 0.05, 0.05, "steel")
rod("wl_arm", [(wx, wy - 0.02, wz), (wx + 0.08, wy - 0.25, wz + 0.25), (wx + 0.45, wy - 0.45, wz + 0.35), (wx + 0.6, wy - 0.5, wz + 0.3)], 0.008, "steel")
cyl("wl_shade", wx + 0.62, wy - 0.5, wz + 0.16, wz + 0.3, 0.16, "steel", r_top=0.02)
rod("wl_cord", [(wx, wy - 0.01, wz - 0.05), (wx + 0.02, wy - 0.02, 0.6), (wx + 0.03, wy - 0.02, 0.0)], 0.003, "steel")

# ----------------------------------------------------------------------------------------------- generated objects
if "generated" not in skip:
    for name, g in lay["generated"].items():
        path = run.get("models", {}).get(name)
        w, d, hgt = g["size"]
        z0 = {"counter": top, "table": lay["dining_table"]["size"][2]}.get(g.get("on"), 0)
        if not path or not os.path.exists(os.path.join(HERE, path)):
            box(f"{name}_proxy", g["at"][0] - w / 2, g["at"][0] + w / 2, g["at"][1] - d / 2, g["at"][1] + d / 2, z0, z0 + hgt, "boucle", bevel=0.05)
            continue
        import asset
        o = asset.place(os.path.join(HERE, path), name, g, looks.get("generated", {}).get(name, {}), mat, z0)

# ----------------------------------------------------------------------------------------------------- light, camera
world = bpy.data.worlds.new("world")
scene.world = world
try:
    world.use_nodes = True
except AttributeError:
    pass
wn, wl = world.node_tree.nodes, world.node_tree.links
hdri = run.get("hdri", {"file": "tiergarten_4k.hdr", "strength": 1.5, "rotate_deg": 0})
env = wn.new("ShaderNodeTexEnvironment")
hdri_path = hdri["file"] if os.path.isabs(hdri["file"]) else next(p for p in (os.path.join(HERE, hdri["file"]), os.path.join(HDRI, os.path.basename(hdri["file"]))) if os.path.exists(p))
env.image = bpy.data.images.load(hdri_path)
wtc, wmp = wn.new("ShaderNodeTexCoord"), wn.new("ShaderNodeMapping")
wmp.inputs["Rotation"].default_value = (0, 0, math.radians(hdri.get("rotate_deg", 0)))
wl.new(wtc.outputs["Generated"], wmp.inputs["Vector"])
wl.new(wmp.outputs["Vector"], env.inputs["Vector"])
wl.new(env.outputs["Color"], wn["Background"].inputs["Color"])
wn["Background"].inputs["Strength"].default_value = hdri.get("strength", 1.5)
# portals in the door openings guide Cycles' samples toward the daylight
for nm, (cx, cy, sx, sy, rotz) in {"portal_back": ((bd[0] + bd[1]) / 2, hy + 0.2, bd[1] - bd[0], DH, 0),
                                   "portal_right": (hx + 0.2, (rd[0] + rd[1]) / 2, rd[1] - rd[0], DH, -90)}.items():
    lt = bpy.data.lights.new(nm, "AREA")
    lt.shape, lt.size, lt.size_y = "RECTANGLE", sx, sy
    try:
        lt.cycles.is_portal = True
    except AttributeError:
        pass
    po = bpy.data.objects.new(nm, lt)
    po.location = (cx, cy, DH / 2)
    po.rotation_euler = (math.radians(-90), 0, math.radians(rotz))   # -Z into the room
    scene.collection.objects.link(po)
    if run.get("window_fill"):
        # sky light pouring in: an area light just outside the opening, facing in, unseen by the camera and in glass
        fl = bpy.data.lights.new(nm + "_fill", "AREA")
        fl.shape, fl.size, fl.size_y = "RECTANGLE", sx, sy
        fl.energy = run["window_fill"] * sx * sy
        fl.color = run.get("window_fill_color", (0.97, 0.98, 1.0))
        fo = bpy.data.objects.new(nm + "_fill", fl)
        out = 0.6
        fo.location = (cx, cy + out, DH / 2) if rotz == 0 else (cx + out, cy, DH / 2)
        fo.rotation_euler = (math.radians(-90), 0, math.radians(rotz))      # area lights shine along local -Z: into the room
        fo.visible_camera = False
        fo.visible_glossy = False
        fo.visible_transmission = False    # seen through the door glass otherwise
        scene.collection.objects.link(fo)
for k, l in enumerate(run.get("lamps", [])):
    lt = bpy.data.lights.new(f"lamp{k}", "POINT")
    lt.energy, lt.shadow_soft_size = l["watts"], l.get("radius", 0.1)
    lt.color = l.get("color", (1, 0.8, 0.6))
    lo = bpy.data.objects.new(f"lamp{k}", lt)
    lo.location = l["at"]
    scene.collection.objects.link(lo)

C = run.get("camera", lay["camera"])
cam = bpy.data.objects.new("camera", bpy.data.cameras.new("camera"))
cam.data.sensor_fit = "VERTICAL"
cam.data.sensor_height = 24
cam.data.lens = 12 / math.tan(math.radians(C["vfov"]) / 2)
cam.location = C["eye"]
cam.rotation_euler = (Vector(C["target"]) - Vector(C["eye"])).to_track_quat("-Z", "Y").to_euler()
cam.data.shift_x, cam.data.shift_y = C.get("shift", [0, 0])
scene.collection.objects.link(cam)
scene.camera = cam

scene.render.engine = "CYCLES"
prefs = bpy.context.preferences.addons["cycles"].preferences
prefs.compute_device_type = "METAL"
prefs.get_devices()
for dev in prefs.devices:
    dev.use = True
scene.cycles.device = run.get("device", "GPU")
scene.cycles.samples = run.get("samples", 64)
scene.cycles.use_adaptive_sampling = True
scene.cycles.adaptive_threshold = run.get("noise", 0.02)
scene.cycles.use_denoising = True
scene.cycles.max_bounces = run.get("bounces", 8)
scene.cycles.diffuse_bounces = run.get("diffuse_bounces", 5)
scene.cycles.transparent_max_bounces = 16
sc = run.get("scale", 0.5)
scene.render.resolution_x, scene.render.resolution_y = int(C["w"] * sc), int(C["h"] * sc)
scene.view_settings.view_transform = "AgX"
scene.view_settings.look = run.get("look", "None")
scene.view_settings.exposure = run.get("exposure", 0)
if run.get("gltf"):
    # the room as GLB models for the app's 3D engine (export_gltf.py), instead of a render
    import export_gltf
    export_gltf.apply(scene, run, looks, mat, HERE)
    raise SystemExit(0)
scene.render.filepath = os.path.join(HERE, run["out"])
if run.get("anim"):
    import anim
    anim.apply(scene, run)
    if run["anim"].get("engine"):
        scene.render.engine = run["anim"]["engine"]
    scene.render.image_settings.file_format = "PNG"
    scene.render.filepath = os.path.join(HERE, run["out"], "")
    if run.get("blend"):
        bpy.ops.wm.save_as_mainfile(filepath=os.path.join(HERE, run["blend"]))
    fr = run["anim"].get("frames")
    if fr:
        scene.frame_start, scene.frame_end = fr
    bpy.ops.render.render(animation=True)
    print("ROOM rendered frames", run["out"])
else:
    if run.get("blend"):
        bpy.ops.wm.save_as_mainfile(filepath=os.path.join(HERE, run["blend"]))
    if run.get("render", True):
        bpy.ops.render.render(write_still=True)
        print("ROOM rendered", run["out"])
    else:
        print("ROOM built")             # "render": false: build only (an agent's shot renders through the take pipeline)
