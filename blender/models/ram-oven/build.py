"""
The RAM video's oven, built from scratch in Blender (2026-11-16, the creator: "get closer with the oven to the details
on the image", sheet B1 / F3 / F4). Run through the round trip's runner, which saves ram-oven.blend, exports the GLB the
app plays and renders a Cycles preview:
  /Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup --python scripts/model-trip/blender_model.py -- blender/models/ram-oven

Built at the oven part's own proportions for w = 600 mm (the part scales it to its width): the body .72 w tall with its
lid, .74 w deep, on feet .022 w; the cavity, the door and the controls exactly where the code oven puts them, so the
takes (trays and wafers through the door) still line up. Positions here are written in three.js axes (x right, y up,
z toward the front) and turned into Blender's (x, -z, y) by B().
Named for the part: oven-door (an empty on the hinge line, rest = shut; the part turns it about x), oven-needle (an
empty at the gauge's centre, pointing up at rest; turned about z), oven-display (the screen the part prints the months
on). Materials the part drives: oven-glow-* (the cavity's light, emissive), oven-glass.
"""
import math

import bmesh
import bpy
import numpy as np
from mathutils import Vector

PREVIEW = {"orbit": ([-30, 230, 0], -22, 12, 1500, 26),
           "studio": {"paper": "#e9dcc2", "key": 3.0, "key_yaw": -38, "key_pitch": 52, "room": .7, "softbox": 2.2}}

W = 600.0
H = W * .72              # the body with its lid
D = W * .74
FEET = W * .022
LID = H * .05
HS = H - LID             # the body under the lid
M_ = W * .045            # the cavity's left margin
DW, DH, TOP = W * .64, H * .70, H * .12
DEP = D * .8
CX = -W / 2 + M_ + DW / 2
CY = FEET + H - TOP - DH / 2
FRONT = D / 2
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
    rounded hole (hw, hh, hr, dy): the door's frame."""
    def outline(bm, ww, hh, rr, dy=0.0, n=8):
        pts = []
        for cx, cy, a0 in ((ww / 2 - rr, hh / 2 - rr, 0), (-ww / 2 + rr, hh / 2 - rr, 90), (-ww / 2 + rr, -hh / 2 + rr, 180), (ww / 2 - rr, -hh / 2 + rr, 270)):
            for i in range(n + 1):
                a = math.radians(a0 + 90 * i / n)
                pts.append((cx + math.cos(a) * rr, cy + math.sin(a) * rr + dy))
        return pts
    me = bpy.data.meshes.new(name)
    bm = bmesh.new()
    outer = outline(bm, w, h, r)
    if hole:
        hw, hh, hr, dy = hole
        inner = outline(bm, hw, hh, hr, dy)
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
def gradient_tex(name, stops, w=64, h=256, edges=.35, horizontal=False):
    """A light gradient for a cavity wall: stops [(t, '#hex')] from the bottom (0) to the top (1); its side edges darker."""
    t = np.linspace(0, 1, h)[:, None]
    cols = np.array([lin(c)[:3] for _, c in stops]); ts = np.array([s for s, _ in stops])
    rgb = np.stack([np.interp(t[:, 0], ts, cols[:, k]) for k in range(3)], axis=1)[:, None, :].repeat(w, axis=1)
    if edges:
        u = np.linspace(0, 1, w)[None, :]
        e = 1 - edges * np.clip(1 - np.minimum(u, 1 - u) / .18, 0, 1)
        rgb = rgb * e[..., None]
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
    # the materials
    powder = mat("oven-powder", "#3c3a37", rough=.58, metal=.08, coat=.12)
    dark = mat("oven-dark", "#1a1918", rough=.6)
    rubber = mat("oven-rubber", "#151414", rough=.85)
    screen = mat("oven-screen", "#0c0b0b", rough=.12, coat=.6)
    button = mat("oven-button", "#2e2c2a", rough=.42, metal=.1)
    alu = mat("oven-alu", "#c9ccd0", rough=.28, metal=1.0)
    glass = mat("oven-glass", "#2a1c12", rough=.04, alpha=.2)
    needle_m = mat("oven-needle-red", "#d23a2a", rough=.4)
    # (sheet B1's cavity: warm yellow-white under the element, cream-gold walls, a lit floor, not orange)
    wall_t = gradient_tex("oven-glow-wall-tex", [(0, "#d49b57"), (.55, "#f6cf8f"), (1, "#fff2d6")], edges=.28)
    ceil_t = gradient_tex("oven-glow-ceiling-tex", [(0, "#ffe8bd"), (.5, "#fffbf2"), (1, "#ffe8bd")], edges=.15)
    floor_t = gradient_tex("oven-glow-floor-tex", [(0, "#c98a4c"), (1, "#f4cc8e")], edges=.2)
    glow_wall = mat("oven-glow-wall", "#1c140d", rough=.7, emit_tex=wall_t, strength=1.6)
    glow_ceil = mat("oven-glow-ceiling", "#1c140d", rough=.7, emit_tex=ceil_t, strength=1.8)
    glow_floor = mat("oven-glow-floor", "#1c140d", rough=.7, emit_tex=floor_t, strength=1.4)
    glow_metal = mat("oven-glow-metal", "#a8885e", rough=.32, metal=.6, emit="#f9d79c", strength=.4)
    face_m = mat("oven-dial-face", "#f2ead8", rough=.45, tex=dial_tex("oven-dial-tex"))

    root = empty("oven", 0, 0, 0)
    # feet
    for sx in (-1, 1):
        for sz in (-1, 1):
            cyl("oven-foot", sx * (W / 2 - W * .07), FEET / 2, sz * (D / 2 - W * .07), W * .026, FEET, material=rubber, bevel=1.5, parent=root)
    # the body: a box with rounded edges, the cavity cut into its front, a shallow drawer recess and vent slots
    body = box("oven-body", -W / 2, W / 2, FEET, FEET + HS, -D / 2, D / 2, powder, bevel=W * .022, seg=5, apply=True)
    cut(body, box("cavity-cut", CX - DW / 2, CX + DW / 2, CY - DH / 2, CY + DH / 2, FRONT - DEP, FRONT + 20))
    doorW, doorH, hingeY = DW + W * .06, DH + W * .05, CY - DH / 2 - W * .012
    strip_top = hingeY - W * .014
    cut(body, box("drawer-cut", CX - doorW / 2, CX + doorW / 2, FEET + W * .05, strip_top, FRONT - 2.2, FRONT + 20, bevel=2.5, apply=True))
    for s in (-1, 1):
        for i in range(7):
            yy = FEET + H * .1 + i * H * .045
            cut(body, box("vent-cut", s * W / 2 - 3, s * W / 2 + 3, yy, yy + H * .016, D * .08 - D * .17, D * .08 + D * .17, bevel=1.2, apply=True))
    b2 = body.modifiers.new("edge", "BEVEL"); b2.width = 1.6; b2.segments = 2; b2.limit_method = "ANGLE"; b2.angle_limit = math.radians(40)
    smooth(body, 40)
    body.parent = root
    # the drawer's face in its recess, and its slot
    box("oven-drawer", CX - doorW / 2 + 2, CX + doorW / 2 - 2, FEET + W * .05 + 2, strip_top - 2, FRONT - 2.4, FRONT - .6, powder, bevel=2.5, parent=root)
    box("oven-drawer-slot", CX - doorW * .15, CX + doorW * .15, (FEET + W * .05 + strip_top) / 2 - 2.5, (FEET + W * .05 + strip_top) / 2 + 2.5, FRONT - .8, FRONT + .4, dark, bevel=1.2, parent=root)
    # the lid: a slab overhanging a little, its edges well rounded
    box("oven-lid", -W / 2 - W * .007, W / 2 + W * .007, FEET + HS, FEET + H, -D / 2 - W * .007, D / 2 + W * .007, powder, bevel=LID * .42, seg=5, parent=root)
    # screws on the sides near the top
    for s in (-1, 1):
        for zz in (-D / 2 + 26, D / 2 - 26):
            cyl("oven-screw", s * (W / 2 + .4), FEET + HS - 20, zz, 3.4, 1.6, axis="x", material=button, verts=16, parent=root)
    # ── the cavity, lit from within ──
    x0, x1, y0, y1, z0, z1 = CX - DW / 2 + 1.2, CX + DW / 2 - 1.2, CY - DH / 2 + 1.2, CY + DH / 2 - 1.2, FRONT - DEP + 1.2, FRONT
    quad("oven-glow-back", [(x0, y0, z0), (x1, y0, z0), (x1, y1, z0), (x0, y1, z0)], [(0, 0), (1, 0), (1, 1), (0, 1)], glow_wall, root)
    quad("oven-glow-left", [(x0, y0, z1), (x0, y0, z0), (x0, y1, z0), (x0, y1, z1)], [(0, 0), (1, 0), (1, 1), (0, 1)], glow_wall, root)
    quad("oven-glow-right", [(x1, y0, z0), (x1, y0, z1), (x1, y1, z1), (x1, y1, z0)], [(0, 0), (1, 0), (1, 1), (0, 1)], glow_wall, root)
    quad("oven-glow-top", [(x0, y1, z0), (x1, y1, z0), (x1, y1, z1), (x0, y1, z1)], [(0, 0), (1, 0), (1, 1), (0, 1)], glow_ceil, root)
    quad("oven-glow-floor", [(x0, y0, z1), (x1, y0, z1), (x1, y0, z0), (x0, y0, z0)], [(0, 1), (1, 1), (1, 0), (0, 0)], glow_floor, root)
    rod = max(1.2, W * .0035)
    for i in range(4):
        yy = CY - DH * .34 + i * DH * .22
        for xx in (x0 + 4, x1 - 4):
            cyl("oven-rail", xx, yy, (z0 + 6 + z1 - 3) / 2, rod * 1.2, (z1 - 3) - (z0 + 6), axis="z", material=glow_metal, verts=12, parent=root)
    shelf_y = CY - DH / 2 + DH * .06
    for i in range(11):
        xx = CX - DW / 2 + 8 + i * (DW - 16) / 10
        cyl("oven-shelf-rod", xx, shelf_y, (z0 + 8 + z1 - 6) / 2, rod * .8, (z1 - 6) - (z0 + 8), axis="z", material=glow_metal, verts=10, parent=root)
    for zz in (z0 + 10, FRONT - DEP / 2, z1 - 8):
        cyl("oven-shelf-cross", CX, shelf_y + rod, zz, rod, DW - 10, axis="x", material=glow_metal, verts=10, parent=root)
    # ── the door, hinged at its foot (the part turns oven-door about x) ──
    hinge = empty("oven-door", CX, hingeY, FRONT + .5, parent=root)
    ww, wh, wr = DW - W * .025, DH - W * .035, W * .03
    holeDy = (CY - hingeY) - doorH / 2
    frame = rrect_plate("oven-door-frame", doorW, doorH, W * .028, 12.0, hole=(ww, wh, wr, holeDy), material=powder, bevel=3.2, parent=hinge)
    frame.location = B(0, doorH / 2, 0)
    gasket = rrect_plate("oven-door-gasket", ww + W * .022, wh + W * .022, wr + W * .011, 1.6, hole=(ww, wh, wr, 0.0), material=dark, parent=hinge)
    gasket.location = B(0, doorH / 2 + holeDy, 12.4)
    g = quad("oven-glass", [(-ww / 2, -wh / 2, 0), (ww / 2, -wh / 2, 0), (ww / 2, wh / 2, 0), (-ww / 2, wh / 2, 0)], [(0, 0), (1, 0), (1, 1), (0, 1)], glass, hinge)
    g.location = B(0, doorH / 2 + holeDy, 6.5)
    hy = doorH - W * .03
    cyl("oven-handle", 0, hy, 25, W * .0085, doorW * .62, axis="x", material=dark, verts=20, bevel=1.0, parent=hinge)
    for s in (-1, 1):
        cyl("oven-handle-post", s * doorW * .28, hy, 18, W * .006, 14, axis="z", material=dark, verts=14, parent=hinge)
    # ── the control column: display, three round buttons, the gauge, two buttons ──
    px0 = -W / 2 + M_ + DW + M_ * .9
    pw = W / 2 - M_ * .9 - px0
    pcx = px0 + pw / 2
    dy = CY + DH * .3
    box("oven-display-bezel", pcx - pw * .43, pcx + pw * .43, dy - pw * .21, dy + pw * .21, FRONT - 1, FRONT + 2.2, button, bevel=2.0, parent=root)
    quad("oven-display", [(-pw * .37, -pw * .15, 0), (pw * .37, -pw * .15, 0), (pw * .37, pw * .15, 0), (-pw * .37, pw * .15, 0)], [(0, 0), (1, 0), (1, 1), (0, 1)], screen, root).location = B(pcx, dy, FRONT + 2.35)
    for i in range(3):
        cyl("oven-button", pcx + (i - 1) * pw * .24, CY + DH * .14, FRONT + 1.6, pw * .055, 4.0, axis="z", material=button, verts=24, bevel=.8, parent=root)
    gy, dr = CY - DH * .1, pw * .36
    bpy.ops.mesh.primitive_torus_add(major_radius=dr * 1.02, minor_radius=dr * .075, major_segments=64, minor_segments=12, location=B(pcx, gy, FRONT + 2.4))
    ring = bpy.context.active_object; ring.name = "oven-dial-bezel"; ring.rotation_euler = (math.pi / 2, 0, 0); ring.data.materials.append(alu); smooth(ring); ring.parent = root
    face = cyl("oven-dial-face", pcx, gy, FRONT + 1.4, dr, 2.0, axis="z", material=face_m, verts=64, parent=root)
    # the face's texture on its front cap only: planar uvs from x and three's y
    me = face.data
    uv = me.uv_layers.new(name="UVMap") if not me.uv_layers else me.uv_layers[0]
    for poly in me.polygons:
        for li in poly.loop_indices:
            co = me.vertices[me.loops[li].vertex_index].co
            uv.data[li].uv = (co.x / (2 * dr) + .5, co.y / (2 * dr) + .5)
    needle = empty("oven-needle", pcx, gy, FRONT + 3.6, parent=root)
    nb = box("oven-needle-arm", -dr * .035, dr * .035, -dr * .08, dr * .78, -.6, .6, needle_m, parent=needle)
    cyl("oven-dial-cap", 0, 0, .8, dr * .12, 3.0, axis="z", material=button, verts=24, bevel=.6, parent=needle)
    for i in (-1, 1):
        box("oven-button-wide", pcx + i * pw * .18 - pw * .13, pcx + i * pw * .18 + pw * .13, CY - DH * .42, CY - DH * .42 + pw * .12, FRONT - 1, FRONT + 2.5, button, bevel=1.0, parent=root)
    # names of every object kept for the part; the parented objects sit at their parents' frames already
    for o in list(COLL.objects):
        if o.parent is None and o is not root and o.type in ("MESH", "EMPTY") and not o.get("studio"):
            o.parent = root
