"""
The RAM video's oven, built from scratch in Blender (2026-11-16, the creator: "get closer with the oven to the details
on the image", then "as close to image as possible … 90% reference match", sheet B1 with F4's gauge). Run through the
round trip's runner, which saves ram-oven.blend, exports the GLB the app plays and renders a Cycles preview:
  /Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup --python scripts/model-trip/blender_model.py -- blender/models/ram-oven

Sheet B1's oven, measured off the sheet: nearly as tall as it is wide (.92 w with its lid), .80 w deep; a matte
charcoal powder-coat body with well rounded edges under a thick lid slab that overhangs it a little; on the front a
raised door with a wide bevelled frame round a rounded window onto the lit cavity, a slim upright handle at the door's
right, a drawer panel under the door with a slot at its top; at the right a control column: a square dark display in a
bezel, three small buttons (the last red, F4), F4's cream gauge with its red zone, B1's latch; vent slots low at the
front of both sides; screws near the top. Built at w = 600 mm (the part scales it to its width).

The layout is fractions: x of the width from the left edge, y of the body's height (feet and lid apart) down from the
body's top. storyboards/motion/why-ai-is-eating-all-the-worlds-ram/parts/oven/oven.js keeps the same numbers (its
LAYOUT) for the code-built oven and for what it lays over the model (the months on the display, the light's spill), and
scripts/ram-takes.mjs keeps the oven's height and the shelf the trays slide along (OVEN). Change all three together.
Positions here are written in three.js axes (x right, y up, z toward the front) and turned into Blender's (x, -z, y) by B().
Named for the part: oven-door (an empty on the hinge line, rest = shut; the part turns it about x), oven-needle (an
empty at the gauge's centre, pointing up at rest; turned about z), oven-display (the screen the part prints the months
on). Materials the part drives: oven-glow-* (the cavity's light, emissive), oven-glass.
"""
import math

import bmesh
import bpy
import numpy as np
from mathutils import Vector

PREVIEW = {"orbit": ([-20, 255, 0], -24, 9, 1750, 26),
           "studio": {"paper": "#e9dcc2", "key": 3.0, "key_yaw": -38, "key_pitch": 52, "room": .7, "softbox": 2.2}}

W = 600.0
H = W * .92              # feet, body and lid
D = W * .80
FEET = W * .006
LID = H * .095
HS = H - LID - FEET      # the body under the lid
TOPB = FEET + HS         # the body's top
FRONT = D / 2


def X(f):
    return -W / 2 + f * W


def Y(f):
    return TOPB - f * HS


# the layout (fractions; oven.js LAYOUT has the same): door, window, cavity opening, handle, drawer, control column
DOOR = (.10, .775, .045, .77)           # x0, x1, y0 (top), y1 (bottom)
WIN = (.16, .725, .11, .655)
CAV = (.13, .755, .09, .70)
SHELF = .52                             # the shelf the trays slide along (a lit baking sheet), seen through the window
HANDLE = (.75, .25, .50)
DRAWER = (.11, .775, .795, .95)
COL = (.80, .965)
DISP = (.815, .955, .03, .23)
BUTTONS = .28
GAUGE = (.43, .056)                     # its centre (y) and radius (of w)
LATCH = (.585, .665)
DEP = D * .78
COLL = None


def B(x, y, z):
    return Vector((x, -z, y))


def link(o):
    COLL.objects.link(o)
    return o


def mat(name, base, rough=.5, metal=0.0, coat=0.0, emit=None, emit_tex=None, strength=1.0, alpha=1.0, tex=None):
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    p = nt.nodes.get("Principled BSDF")
    p.inputs["Base Color"].default_value = lin(base)
    p.inputs["Roughness"].default_value = rough
    p.inputs["Metallic"].default_value = metal
    if coat:
        p.inputs["Coat Weight"].default_value = coat
        p.inputs["Coat Roughness"].default_value = .4
    if tex is not None:
        t = nt.nodes.new("ShaderNodeTexImage"); t.image = tex
        nt.links.new(t.outputs["Color"], p.inputs["Base Color"])
    if emit or emit_tex is not None:
        p.inputs["Emission Strength"].default_value = strength
        if emit_tex is not None:
            t = nt.nodes.new("ShaderNodeTexImage"); t.image = emit_tex
            nt.links.new(t.outputs["Color"], p.inputs["Emission Color"])
        else:
            p.inputs["Emission Color"].default_value = lin(emit)
    if alpha < 1:
        p.inputs["Alpha"].default_value = alpha
        for attr, val in (("blend_method", "BLEND"), ("surface_render_method", "BLENDED")):
            try:
                setattr(m, attr, val)
            except Exception:
                pass
    return m


def lin(h):
    h = h.lstrip("#")
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return [x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c] + [1.0]


def image(name, w, h, rgba):
    img = bpy.data.images.new(name, w, h, alpha=True)
    img.pixels.foreach_set(np.ascontiguousarray(rgba, dtype=np.float32).ravel())
    img.pack()
    return img


def smooth(o, angle=35):
    bpy.context.view_layer.objects.active = o
    for x in bpy.context.selected_objects:
        x.select_set(False)
    o.select_set(True)
    try:
        bpy.ops.object.shade_smooth_by_angle(angle=math.radians(angle))
    except Exception:
        bpy.ops.object.shade_smooth()


def apply_mods(o):
    bpy.context.view_layer.objects.active = o
    for m in list(o.modifiers):
        bpy.ops.object.modifier_apply(modifier=m.name)


def box(name, x0, x1, y0, y1, z0, z1, material=None, bevel=0.0, seg=3, parent=None, apply=False):
    """A box between those planes (three.js axes), its edges bevelled."""
    me = bpy.data.meshes.new(name)
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1.0); bm.to_mesh(me); bm.free()
    o = link(bpy.data.objects.new(name, me))
    c = B((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)
    for v in me.vertices:
        v.co = Vector((v.co.x * abs(x1 - x0), v.co.y * abs(z1 - z0), v.co.z * abs(y1 - y0))) + c
    if bevel:
        b = o.modifiers.new("bevel", "BEVEL"); b.width = bevel; b.segments = seg; b.limit_method = "ANGLE"
        if apply:
            apply_mods(o)
    if material:
        me.materials.append(material)
    smooth(o)
    if parent:
        o.parent = parent
    return o


def cyl(name, x, y, z, r, depth, axis="y", material=None, verts=32, bevel=0.0, parent=None):
    """A cylinder centred at (x, y, z) (three.js), its axis along three's x, y or z."""
    me = bpy.data.meshes.new(name)
    bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=verts, radius1=r, radius2=r, depth=depth); bm.to_mesh(me); bm.free()
    o = link(bpy.data.objects.new(name, me))
    rot = {"y": (0, 0, 0), "z": (math.pi / 2, 0, 0), "x": (0, math.pi / 2, 0)}[axis]   # Blender: a cone stands along its z = three's y
    o.rotation_euler = rot
    o.location = B(x, y, z)
    if bevel:
        b = o.modifiers.new("bevel", "BEVEL"); b.width = bevel; b.segments = 2; b.limit_method = "ANGLE"
    if material:
        me.materials.append(material)
    smooth(o, 40)
    if parent:
        o.parent = parent
    return o


def quad(name, pts, uvs, material, parent=None):
    """One face through four points (three.js), with these uvs."""
    me = bpy.data.meshes.new(name)
    bm = bmesh.new()
    vs = [bm.verts.new(B(*p)) for p in pts]
    f = bm.faces.new(vs)
    uv = bm.loops.layers.uv.new()
    for loop, t in zip(f.loops, uvs):
        loop[uv].uv = t
    bm.to_mesh(me); bm.free()
    o = link(bpy.data.objects.new(name, me))
    me.materials.append(material)
    if parent:
        o.parent = parent
    return o


def cut(target, cutter):
    m = target.modifiers.new("cut", "BOOLEAN"); m.operation = "DIFFERENCE"; m.object = cutter; m.solver = "EXACT"
    apply_mods(target)
    bpy.data.objects.remove(cutter, do_unlink=True)


def rrect_plate(name, w, h, r, t, hole=None, material=None, bevel=0.0, parent=None):
    """A rounded-rectangle plate w × h (in the xy plane of three.js, facing +z), t thick, from z 0 to t, with an optional
    rounded hole (hw, hh, hr, dx, dy): the door's frame."""
    def outline(bm, ww, hh, rr, dx=0.0, dy=0.0, n=8):
        pts = []
        for cx, cy, a0 in ((ww / 2 - rr, hh / 2 - rr, 0), (-ww / 2 + rr, hh / 2 - rr, 90), (-ww / 2 + rr, -hh / 2 + rr, 180), (ww / 2 - rr, -hh / 2 + rr, 270)):
            for i in range(n + 1):
                a = math.radians(a0 + 90 * i / n)
                pts.append((cx + math.cos(a) * rr + dx, cy + math.sin(a) * rr + dy))
        return pts
    me = bpy.data.meshes.new(name)
    bm = bmesh.new()
    outer = outline(bm, w, h, r)
    if hole:
        hw, hh, hr, dx, dy = hole
        inner = outline(bm, hw, hh, hr, dx, dy)
        # a ring of quads between the outer and inner outlines (same count), front and back, then the walls
        def ring(z):
            return [bm.verts.new(B(x, y, z)) for x, y in outer], [bm.verts.new(B(x, y, z)) for x, y in inner]
        fo, fi = ring(t); bo, bi = ring(0.0)
        n = len(outer)
        for i in range(n):
            j = (i + 1) % n
            bm.faces.new([fo[i], fo[j], fi[j], fi[i]])
            bm.faces.new([bo[j], bo[i], bi[i], bi[j]])
            bm.faces.new([bo[i], bo[j], fo[j], fo[i]])
            bm.faces.new([bi[j], bi[i], fi[i], fi[j]])
    else:
        f = [bm.verts.new(B(x, y, t)) for x, y in outer]; b_ = [bm.verts.new(B(x, y, 0.0)) for x, y in outer]
        bm.faces.new(f); bm.faces.new(list(reversed(b_)))
        n = len(outer)
        for i in range(n):
            j = (i + 1) % n
            bm.faces.new([b_[i], b_[j], f[j], f[i]])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me); bm.free()
    o = link(bpy.data.objects.new(name, me))
    if bevel:
        b = o.modifiers.new("bevel", "BEVEL"); b.width = bevel; b.segments = 3; b.limit_method = "ANGLE"; b.angle_limit = math.radians(50)
    if material:
        me.materials.append(material)
    smooth(o, 50)
    if parent:
        o.parent = parent
    return o


def empty(name, x, y, z, parent=None):
    o = link(bpy.data.objects.new(name, None))
    o.empty_display_size = 20
    o.location = B(x, y, z)
    if parent:
        o.parent = parent
    return o


# ── the textures (numpy) ──
def gradient_tex(name, stops, w=64, h=256, edges=.35, horizontal=False, spot=None, grain=0.0):
    """A light gradient for a cavity wall: stops [(t, '#hex')] from the bottom (0) to the top (1); its side edges darker."""
    t = np.linspace(0, 1, h)[:, None]
    cols = np.array([lin(c)[:3] for _, c in stops]); ts = np.array([s for s, _ in stops])
    rgb = np.stack([np.interp(t[:, 0], ts, cols[:, k]) for k in range(3)], axis=1)[:, None, :].repeat(w, axis=1)
    if edges:
        u = np.linspace(0, 1, w)[None, :]
        e = 1 - edges * np.clip(1 - np.minimum(u, 1 - u) / .18, 0, 1)
        rgb = rgb * e[..., None]
    if grain:
        # fired clay: a soft mottle and fine dark specks, so the walls read as clay, not painted metal
        rng = np.random.default_rng(len(name))
        n = rng.random((h // 8 + 2, w // 8 + 2))
        n = np.kron(n, np.ones((8, 8)))[:h, :w]
        n = (n + np.roll(n, 4, 0) + np.roll(n, 4, 1) + np.roll(np.roll(n, 4, 0), 4, 1)) / 4
        speck = (rng.random((h, w)) > .985) * .22
        rgb = rgb * (1 + (n[..., None] - .5) * .16 * grain - speck[..., None] * grain)
    if spot:
        # a hot spot (u, v, radius, '#hex', strength): the element's light pooling near one corner (sheet B1: top left)
        su, sv, sr, sc, ss = spot
        u, v = np.linspace(0, 1, w)[None, :], np.linspace(0, 1, h)[:, None]
        f = np.clip(1 - np.hypot(u - su, (v - sv) * h / w * .5) / sr, 0, 1) ** 2 * ss
        rgb = rgb * (1 - f[..., None]) + np.array(lin(sc)[:3])[None, None, :] * f[..., None]
    if horizontal:
        rgb = rgb.transpose(1, 0, 2)
    a = np.ones(rgb.shape[:2] + (1,))
    return image(name, rgb.shape[1], rgb.shape[0], np.concatenate([rgb, a], axis=2))


def dial_tex(name, n=512):
    """The gauge's face (sheet F4): cream, ticks round 270°, a red zone past .62 of the sweep."""
    y, x = np.mgrid[0:n, 0:n]
    u, v = (x + .5) / n * 2 - 1, (y + .5) / n * 2 - 1
    r, a = np.hypot(u, v), np.degrees(np.arctan2(v, u))
    rgb = np.ones((n, n, 3)) * np.array(lin("#f2ead8")[:3])
    f = ((225 - a) % 360) / 270                                      # the sweep's fraction from the minimum
    red = (r > .66) & (r < .84) & (f >= .62) & (f <= 1.0)
    rgb[red] = np.array(lin("#d23a2a")[:3]) * .95 + rgb[red] * .05
    for i in range(21):
        fa = 225 - 270 * i / 20
        da = np.abs(((a - fa) + 180) % 360 - 180)
        big = i % 5 == 0
        tick = (da < (2.6 if big else 1.5)) & (r > (.62 if big else .7)) & (r < .86)
        rgb[tick] = np.array(lin("#1d1a17")[:3])
    rgb[r > .97] = np.array(lin("#c9ccd0")[:3])
    return image(name, n, n, np.concatenate([rgb, np.ones((n, n, 1))], axis=2))




def build(MT):
    global COLL
    COLL = bpy.context.scene.collection
    # the materials (sheet B1: a warm charcoal powder coat, a little sheen; a dark glossy display; dark gaskets)
    powder = mat("oven-powder", "#57534d", rough=.6, coat=.1)
    dark = mat("oven-dark", "#1b1a19", rough=.6)
    rubber = mat("oven-rubber", "#151414", rough=.85)
    screen = mat("oven-screen", "#121213", rough=.1, coat=1.0)
    button = mat("oven-button", "#34322f", rough=.45)
    red = mat("oven-button-red", "#b23a2c", rough=.4)
    alu = mat("oven-alu", "#c9ccd0", rough=.28, metal=1.0)
    glass = mat("oven-glass", "#e9d2a8", rough=.04, alpha=.12)
    needle_m = mat("oven-needle-red", "#d23a2a", rough=.4)
    # (sheet B1's cavity: near-white under the element, gold to amber walls, a lit floor)
    wall_t = gradient_tex("oven-glow-wall-tex", [(0, "#c27f3c"), (.42, "#f0bc6c"), (.76, "#fde3aa"), (1, "#fffaea")], edges=.32, w=128, grain=.25)
    ceil_t = gradient_tex("oven-glow-ceiling-tex", [(0, "#ffe9bb"), (.5, "#fffdf6"), (1, "#ffe9bb")], edges=.1, w=128, grain=.25)
    floor_t = gradient_tex("oven-glow-floor-tex", [(0, "#b07a3c"), (1, "#efcb8e")], edges=.2, w=128, grain=.25)
    back_t = gradient_tex("oven-glow-back-tex", [(0, "#c27f3c"), (.42, "#f0bc6c"), (.76, "#fde3aa"), (1, "#fffaea")], w=128, edges=.3, spot=(.18, .92, .75, "#fffbea", .9), grain=.25)
    left_t = gradient_tex("oven-glow-left-tex", [(0, "#c9863e"), (.42, "#f3c272"), (.76, "#fee8b4"), (1, "#fffcf2")], w=128, edges=.2, spot=(.85, .9, .8, "#fffdf4", .85), grain=.25)
    glow_wall = mat("oven-glow-wall", "#1c140d", rough=.7, emit_tex=wall_t, strength=1.6)
    glow_back = mat("oven-glow-back", "#1c140d", rough=.7, emit_tex=back_t, strength=1.6)
    glow_left = mat("oven-glow-left", "#1c140d", rough=.7, emit_tex=left_t, strength=1.6)
    glow_ceil = mat("oven-glow-ceiling", "#1c140d", rough=.7, emit_tex=ceil_t, strength=1.8)
    glow_floor = mat("oven-glow-floor", "#1c140d", rough=.7, emit_tex=floor_t, strength=1.4)
    face_m = mat("oven-dial-face", "#f2ead8", rough=.45, tex=dial_tex("oven-dial-tex"))

    root = empty("oven", 0, 0, 0)
    for sx in (-1, 1):
        for sz in (-1, 1):
            cyl("oven-foot", sx * (W / 2 - W * .06), FEET / 2, sz * (D / 2 - W * .06), W * .022, FEET, material=rubber, bevel=1.0, parent=root)
    # ── the body: a box with well rounded edges; the cavity opening, the drawer's recess and the side vents cut in ──
    body = box("oven-body", -W / 2, W / 2, FEET, TOPB, -D / 2, D / 2, powder, bevel=W * .018, seg=6, apply=True)
    cx0, cx1, cy0, cy1 = X(CAV[0]), X(CAV[1]), Y(CAV[3]), Y(CAV[2])
    cut(body, box("cavity-cut", cx0, cx1, cy0, cy1, FRONT - DEP, FRONT + 40))
    for s in (-1, 1):
        for i in range(8):
            yy = FEET + HS * .09 + i * HS * .034
            cut(body, box("vent-cut", s * W / 2 - 4, s * W / 2 + 4, yy, yy + HS * .014, FRONT - D * .44, FRONT - D * .14, bevel=1.4, apply=True))
    b2 = body.modifiers.new("edge", "BEVEL"); b2.width = 1.8; b2.segments = 2; b2.limit_method = "ANGLE"; b2.angle_limit = math.radians(40)
    smooth(body, 40)
    body.parent = root
    # ── the lid: a thick slab overhanging the body a little, its edges rounded, a shadow line under it ──
    # (sheet B1, the creator 2026-11-16 "make top of oven similar to image ref") a flat slab with a crisp front band,
    # barely overhanging, its edges only eased; a dark seam line between it and the body
    ov = W * .007
    box("oven-lid", -W / 2 - ov, W / 2 + ov, TOPB + 2.5, H, -D / 2 - ov, D / 2 + ov, powder, bevel=2.6, seg=2, parent=root)
    box("oven-lid-seam", -W / 2 + 3, W / 2 - 3, TOPB - .5, TOPB + 2.6, -D / 2 + 3, D / 2 - 3, dark, parent=root)
    for s in (-1, 1):
        for zz in (FRONT - 24, -D / 2 + 24, FRONT - D * .5):
            cyl("oven-screw", s * (W / 2 + .3), TOPB - 18, zz, 3.2, 1.6, axis="x", material=button, verts=16, parent=root)
    # ── the drawer panel under the door, raised, with its slot ──
    dx0, dx1, dy0, dy1 = X(DRAWER[0]), X(DRAWER[1]), Y(DRAWER[3]), Y(DRAWER[2])
    drw = rrect_plate("oven-drawer", dx1 - dx0, dy1 - dy0, W * .018, 7.0, material=powder, bevel=2.6, parent=root)
    drw.location = B((dx0 + dx1) / 2, (dy0 + dy1) / 2, FRONT - 1.0)
    sy = dy1 - (dy1 - dy0) * .2
    box("oven-drawer-slot", (dx0 + dx1) / 2 - W * .12, (dx0 + dx1) / 2 + W * .12, sy - 2.6, sy + 2.6, FRONT + 4.5, FRONT + 6.4, dark, bevel=1.2, parent=root)
    # ── the cavity, lit from within like a clay kiln: five glowing walls of fired clay, clay ledges on the side walls,
    # a clay slab the trays slide along ──
    x0, x1, y0, y1, z0, z1 = cx0 + 1.2, cx1 - 1.2, cy0 + 1.2, cy1 - 1.2, FRONT - DEP + 1.2, FRONT
    quad("oven-glow-back", [(x0, y0, z0), (x1, y0, z0), (x1, y1, z0), (x0, y1, z0)], [(0, 0), (1, 0), (1, 1), (0, 1)], glow_back, root)
    quad("oven-glow-left", [(x0, y0, z1), (x0, y0, z0), (x0, y1, z0), (x0, y1, z1)], [(0, 0), (1, 0), (1, 1), (0, 1)], glow_left, root)
    quad("oven-glow-right", [(x1, y0, z0), (x1, y0, z1), (x1, y1, z1), (x1, y1, z0)], [(0, 0), (1, 0), (1, 1), (0, 1)], glow_wall, root)
    quad("oven-glow-top", [(x0, y1, z0), (x1, y1, z0), (x1, y1, z1), (x0, y1, z1)], [(0, 0), (1, 0), (1, 1), (0, 1)], glow_ceil, root)
    quad("oven-glow-floor", [(x0, y0, z1), (x1, y0, z1), (x1, y0, z0), (x0, y0, z0)], [(0, 1), (1, 1), (1, 0), (0, 0)], glow_floor, root)
    # (the creator 2026-11-16: "insides without metal frame but something like clay oven") moulded clay: ledges
    # along the side walls ending in round knobs at the front (sheet B1's right wall), and a thick clay slab for a
    # shelf the trays slide along; all of it glows with the cavity
    clay_t = gradient_tex("oven-glow-clay-tex", [(0, "#dda258"), (1, "#fde2aa")], w=128, edges=0, grain=.25)
    glow_clay = mat("oven-glow-clay", "#2a1a0e", rough=.85, emit_tex=clay_t, strength=1.4)
    zc, zl = (z0 + z1 - 6) / 2, (z1 - 6) - z0
    for f in (.20, .31, .42):
        yy = Y(f)
        for xx in (x0 + 2, x1 - 2):
            cyl("oven-ledge", xx, yy, zc, 4.8, zl, axis="z", material=glow_clay, verts=16, parent=root)
            cyl("oven-ledge-knob", xx + (4 if xx < (x0 + x1) / 2 else -4), yy, z1 - 10, 6.2, 6.0, axis="x", material=glow_clay, verts=20, bevel=2.5, parent=root)
    shelf_y = Y(SHELF)
    shelf_t = gradient_tex("oven-glow-shelf-tex", [(0, "#e3ad5e"), (1, "#fde6ad")], w=128, edges=.12, grain=.25)
    glow_shelf = mat("oven-glow-shelf", "#2a1c10", rough=.85, emit_tex=shelf_t, strength=1.2)
    box("oven-glow-shelf", x0 + 1, x1 - 1, shelf_y - 11, shelf_y, z0 + 2, z1 - 8, glow_shelf, bevel=3.5, seg=3, parent=root)
    for xx in (x0 + 2, x1 - 2):
        cyl("oven-ledge", xx, shelf_y - 15, zc, 6.5, zl, axis="z", material=glow_clay, verts=16, parent=root)
    # ── the door, hinged at its foot (the part turns oven-door about x): a raised bevelled frame round the window, a
    # dark gasket, tinted glass, the upright handle at its right ──
    ddx0, ddx1, ddy0, ddy1 = X(DOOR[0]), X(DOOR[1]), Y(DOOR[3]), Y(DOOR[2])
    dw, dh, dcx = ddx1 - ddx0, ddy1 - ddy0, (ddx0 + ddx1) / 2
    hinge = empty("oven-door", dcx, ddy0, FRONT + .5, parent=root)
    wx0, wx1, wy0, wy1 = X(WIN[0]), X(WIN[1]), Y(WIN[3]), Y(WIN[2])
    ww, wh, wr = wx1 - wx0, wy1 - wy0, W * .026
    hdx, hdy = (wx0 + wx1) / 2 - dcx, (wy0 + wy1) / 2 - (ddy0 + dh / 2)
    frame = rrect_plate("oven-door-frame", dw, dh, W * .03, 14.0, hole=(ww, wh, wr, hdx, hdy), material=powder, bevel=4.0, parent=hinge)
    frame.location = B(0, dh / 2, 0)
    gasket = rrect_plate("oven-door-gasket", ww + W * .02, wh + W * .02, wr + W * .01, 2.0, hole=(ww, wh, wr, 0.0, 0.0), material=dark, parent=hinge)
    gasket.location = B(hdx, dh / 2 + hdy, 13.5)
    g = quad("oven-glass", [(-ww / 2, -wh / 2, 0), (ww / 2, -wh / 2, 0), (ww / 2, wh / 2, 0), (-ww / 2, wh / 2, 0)], [(0, 0), (1, 0), (1, 1), (0, 1)], glass, hinge)
    g.location = B(hdx, dh / 2 + hdy, 7.0)
    hx, hy0, hy1 = X(HANDLE[0]) - dcx, Y(HANDLE[2]) - ddy0, Y(HANDLE[1]) - ddy0
    cyl("oven-handle", hx, (hy0 + hy1) / 2, 27, W * .0095, hy1 - hy0, axis="y", material=dark, verts=20, bevel=1.0, parent=hinge)
    for yy in (hy0 + 6, hy1 - 6):
        cyl("oven-handle-post", hx, yy, 20, W * .006, 14, axis="z", material=dark, verts=14, parent=hinge)
    # ── the control column: the display, three buttons (the last red), the gauge, the latch ──
    pcx, pw = (X(COL[0]) + X(COL[1])) / 2, X(COL[1]) - X(COL[0])
    qx0, qx1, qy0, qy1 = X(DISP[0]), X(DISP[1]), Y(DISP[3]), Y(DISP[2])
    bez = rrect_plate("oven-display-bezel", qx1 - qx0, qy1 - qy0, 6.0, 4.0, material=button, bevel=1.6, parent=root)
    bez.location = B((qx0 + qx1) / 2, (qy0 + qy1) / 2, FRONT - 1.0)
    quad("oven-display", [(-(qx1 - qx0) / 2 + 6, -(qy1 - qy0) / 2 + 6, 0), ((qx1 - qx0) / 2 - 6, -(qy1 - qy0) / 2 + 6, 0), ((qx1 - qx0) / 2 - 6, (qy1 - qy0) / 2 - 6, 0), (-(qx1 - qx0) / 2 + 6, (qy1 - qy0) / 2 - 6, 0)],
         [(0, 0), (1, 0), (1, 1), (0, 1)], screen, root).location = B((qx0 + qx1) / 2, (qy0 + qy1) / 2, FRONT + 3.2)
    by = Y(BUTTONS)
    for i in range(3):
        bx = pcx + (i - 1) * pw * .27
        b = rrect_plate("oven-button", pw * .18, pw * .13, 2.5, 4.5, material=red if i == 2 else button, bevel=1.2, parent=root)
        b.location = B(bx, by, FRONT - .5)
    gy, dr = Y(GAUGE[0]), W * GAUGE[1]
    bpy.ops.mesh.primitive_torus_add(major_radius=dr * 1.02, minor_radius=dr * .08, major_segments=64, minor_segments=12, location=B(pcx, gy, FRONT + 2.4))
    ring = bpy.context.active_object; ring.name = "oven-dial-bezel"; ring.rotation_euler = (math.pi / 2, 0, 0); ring.data.materials.append(alu); smooth(ring); ring.parent = root
    face = cyl("oven-dial-face", pcx, gy, FRONT + 1.4, dr, 2.0, axis="z", material=face_m, verts=64, parent=root)
    me = face.data
    uv = me.uv_layers.new(name="UVMap") if not me.uv_layers else me.uv_layers[0]
    for poly in me.polygons:
        for li in poly.loop_indices:
            co = me.vertices[me.loops[li].vertex_index].co
            uv.data[li].uv = (co.x / (2 * dr) + .5, co.y / (2 * dr) + .5)
    needle = empty("oven-needle", pcx, gy, FRONT + 3.6, parent=root)
    box("oven-needle-arm", -dr * .035, dr * .035, -dr * .08, dr * .78, -.6, .6, needle_m, parent=needle)
    cyl("oven-dial-cap", 0, 0, .8, dr * .12, 3.0, axis="z", material=button, verts=24, bevel=.6, parent=needle)
    ly0, ly1 = Y(LATCH[1]), Y(LATCH[0])
    lat = rrect_plate("oven-latch", pw * .3, ly1 - ly0, 3.0, 5.0, material=button, bevel=1.2, parent=root)
    lat.location = B(pcx, (ly0 + ly1) / 2, FRONT - .5)
    for s in (-1, 1):
        box("oven-latch-slot", pcx + s * pw * .055 - 1.6, pcx + s * pw * .055 + 1.6, ly0 + 7, ly1 - 7, FRONT + 4.2, FRONT + 5.0, dark, parent=root)
    for o in list(COLL.objects):
        if o.parent is None and o is not root and o.type in ("MESH", "EMPTY") and not o.get("studio"):
            o.parent = root
