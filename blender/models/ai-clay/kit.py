"""
The AI app video's clay kit (2026-11-19, the creator: "creating models with blender tools … much higher fidelity and
export them back to web view"; docs/ai-app-million-users/style-rules.md). Abstract matte clay forms with well-rounded
edges and names cut into their tops as real geometry (not painted). Each model's build.py calls these. Built in mm
(1 Blender unit = 1 mm), three.js axes turned to Blender's by the runner's export (y up).
"""
import math

import bpy
import bmesh


def hexrgb(h):
    h = h.lstrip('#'); c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c) + (1.0,)


def clay(name, hexcol, rough=.82, tile=1.0, strength=.8):
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = hexrgb(hexcol); b.inputs['Roughness'].default_value = rough
    # (the creator: "less reflective, closer to pottery clay") dry, matte
    if 'Specular IOR Level' in b.inputs: b.inputs['Specular IOR Level'].default_value = .08
    b.inputs['Roughness'].default_value = max(rough, .95)
    # (2026-11-19) the clay's surface: the baked normal map (bake_normal.py), tiled, faint, so it travels in the GLB
    import os
    # (2026-11-19, the creator's tile pictures) the pressed-clay map (make_press.py: thumb dents, creases, a dusty grain),
    # seamless, on UVs projected at 120 mm a tile (set_mat), so every piece shows the same size of finger marks
    nm = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'clay-press.png')
    if os.path.exists(nm):
        N, L = m.node_tree.nodes, m.node_tree.links
        uv = N.new('ShaderNodeTexCoord'); mp = N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (tile, tile, tile)
        it = N.new('ShaderNodeTexImage'); it.image = bpy.data.images.load(nm, check_existing=True); it.image.colorspace_settings.name = 'Non-Color'
        nmap = N.new('ShaderNodeNormalMap'); nmap.inputs['Strength'].default_value = strength
        L.new(uv.outputs['UV'], mp.inputs['Vector']); L.new(mp.outputs['Vector'], it.inputs['Vector']); L.new(it.outputs['Color'], nmap.inputs['Color']); L.new(nmap.outputs['Normal'], b.inputs['Normal'])
    return m


def rounded_box(name, w, h, d, radius, segs=8):
    """a box standing on z = 0 (Blender up), centred, every edge rounded by radius"""
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0, h / 2))
    o = bpy.context.active_object; o.name = name; o.scale = (w, d, h); bpy.ops.object.transform_apply(scale=True)
    bv = o.modifiers.new('round', 'BEVEL'); bv.width = radius; bv.segments = segs; bv.limit_method = 'NONE'; bv.profile = .5
    bpy.ops.object.modifier_apply(modifier='round')
    for f in o.data.polygons: f.use_smooth = True
    return o


def rounded_cylinder(name, r, h, radius, segs=6, verts=96):
    bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=h, vertices=verts, location=(0, 0, h / 2))
    o = bpy.context.active_object; o.name = name
    bv = o.modifiers.new('round', 'BEVEL'); bv.width = radius; bv.segments = segs; bv.limit_method = 'ANGLE'; bv.angle_limit = math.radians(40)
    bpy.ops.object.modifier_apply(modifier='round')
    for f in o.data.polygons: f.use_smooth = True
    return o


def _cutter_text(text, size, x, y, z, depth, font=None, align='CENTER'):
    bpy.ops.object.text_add(location=(x, y, z))
    t = bpy.context.active_object; t.data.body = text; t.data.size = size; t.data.align_x = align; t.data.align_y = 'CENTER'
    if font: t.data.font = font
    t.data.extrude = depth; t.data.resolution_u = 6
    bpy.ops.object.convert(target='MESH')
    return bpy.context.active_object


def _cutter_lines(segments, width, depth, z):
    """polylines in the top plane as a solid cutter: [(x0, y0, x1, y1), …] each a bar width wide"""
    bm = bmesh.new()
    for (x0, y0, x1, y1) in segments:
        dx, dy = x1 - x0, y1 - y0; L = math.hypot(dx, dy) or 1; nx, ny = -dy / L * width / 2, dx / L * width / 2
        ex, ey = dx / L * width / 2, dy / L * width / 2
        pts = [(x0 - ex + nx, y0 - ey + ny), (x1 + ex + nx, y1 + ey + ny), (x1 + ex - nx, y1 + ey - ny), (x0 - ex - nx, y0 - ey - ny)]
        vb = [bm.verts.new((px, py, z - depth)) for px, py in pts]; vt = [bm.verts.new((px, py, z + depth)) for px, py in pts]
        bm.faces.new(vb[::-1]); bm.faces.new(vt)
        for i in range(4): bm.faces.new((vb[i], vb[(i + 1) % 4], vt[(i + 1) % 4], vt[i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new('cutter'); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new('cutter', me); bpy.context.collection.objects.link(o)
    return o


def icon_segments(kind, cx, cy, s):
    """a line icon as segments in the top plane, centred (cx, cy), s across (the look's COL.icon, in 3D)"""
    h = s / 2; seg = []
    def rect(x0, y0, x1, y1): seg.extend([(x0, y0, x1, y0), (x1, y0, x1, y1), (x1, y1, x0, y1), (x0, y1, x0, y0)])
    def arc(ax, ay, rx, ry, a0, a1, n=20):
        for i in range(n): t0 = a0 + (a1 - a0) * i / n; t1 = a0 + (a1 - a0) * (i + 1) / n; seg.append((ax + rx * math.cos(t0), ay + ry * math.sin(t0), ax + rx * math.cos(t1), ay + ry * math.sin(t1)))
    if kind == 'server': rect(cx - h, cy - h * .8, cx + h, cy + h * .8); seg.append((cx - h, cy + h * .4, cx + h, cy + h * .4))
    elif kind == 'db': arc(cx, cy + h * .6, h * .8, h * .26, 0, 2 * math.pi, 32); arc(cx, cy - h * .6, h * .8, h * .26, math.pi, 2 * math.pi, 16); seg += [(cx - h * .8, cy + h * .6, cx - h * .8, cy - h * .6), (cx + h * .8, cy + h * .6, cx + h * .8, cy - h * .6)]
    elif kind == 'bucket': arc(cx, cy + h * .6, h * .85, h * .25, 0, 2 * math.pi, 32); seg += [(cx - h * .85, cy + h * .6, cx - h * .6, cy - h * .75), (cx - h * .6, cy - h * .75, cx + h * .6, cy - h * .75), (cx + h * .6, cy - h * .75, cx + h * .85, cy + h * .6)]
    elif kind == 'globe': arc(cx, cy, h * .8, h * .8, 0, 2 * math.pi, 40); arc(cx, cy, h * .35, h * .8, 0, 2 * math.pi, 32); seg.append((cx - h * .8, cy, cx + h * .8, cy))
    elif kind == 'bolt': seg += [(cx + h * .2, cy + h * .8, cx - h * .3, cy), (cx - h * .3, cy, cx + h * .25, cy), (cx + h * .25, cy, cx - h * .2, cy - h * .8)]
    return seg


def engrave_top(o, top_z, label=None, icon=None, size=1.0, depth=1.6, line=None, font=None, label_y=None, icon_y=None, label_size=None, label_x=0, align='CENTER', solver='EXACT'):
    """cut a name and a line icon into the top face at top_z: boolean difference, real geometry"""
    cutters = []
    s = size
    if icon:
        lw = line or s * 4.0
        cutters.append(_cutter_lines(icon_segments(icon, 0, icon_y if icon_y is not None else s * 14, s * 40), lw, depth, top_z))
    if label:
        cutters.append(_cutter_text(label, label_size or s * 15, label_x, label_y if label_y is not None else -s * 16, top_z - depth, depth * 2, font, align))
    for c in cutters:
        bm = o.modifiers.new('cut', 'BOOLEAN'); bm.operation = 'DIFFERENCE'; bm.object = c; bm.solver = solver; bm.use_self = solver == 'EXACT'
        bpy.context.view_layer.objects.active = o; bpy.ops.object.modifier_apply(modifier='cut')
        bpy.data.objects.remove(c, do_unlink=True)
    # smooth by angle: the clay's rounded edges smooth, the cut walls crisp (a smooth-shaded boolean smears into ramps)
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
    try: bpy.ops.object.shade_auto_smooth(angle=math.radians(30))
    except Exception:
        try: bpy.ops.object.shade_smooth_by_angle(angle=math.radians(30))
        except Exception: pass
    return o


def font(path='/System/Library/Fonts/Supplemental/Arial.ttf'):
    try: return bpy.data.fonts.load(path)
    except Exception: return None


def lathe(name, profile, verts=96):
    """a solid of revolution from a profile [(r, z), …] (Blender z up), smooth"""
    bm = bmesh.new()
    rings = []
    for (r, z) in profile:
        ring = [bm.verts.new((r * math.cos(2 * math.pi * i / verts), r * math.sin(2 * math.pi * i / verts), z)) for i in range(verts)]
        rings.append(ring)
    for a, b in zip(rings, rings[1:]):
        for i in range(verts): bm.faces.new((a[i], a[(i + 1) % verts], b[(i + 1) % verts], b[i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
    for f in o.data.polygons: f.use_smooth = True
    return o


def svg_cutter(path, size, x, y, z, depth):
    """an SVG logo (the board's asset) as a solid cutter in the top plane, size across, centred at (x, y)"""
    before = set(bpy.data.objects)
    try: bpy.ops.wm.svg_import(filepath=path)
    except Exception:
        try: bpy.ops.import_curve.svg(filepath=path)
        except Exception as e: print('svg import failed', e); return None
    new = [o for o in bpy.data.objects if o not in before and o.type == 'CURVE']
    if not new: return None
    bpy.ops.object.select_all(action='DESELECT')
    for o in new: o.select_set(True); o.data.extrude = 1.0
    bpy.context.view_layer.objects.active = new[0]
    bpy.ops.object.convert(target='MESH'); bpy.ops.object.join() if len(new) > 1 else None
    c = bpy.context.active_object
    bpy.ops.object.origin_set(type='ORIGIN_GEOMETRY', center='BOUNDS')
    dx, dy = c.dimensions.x or 1, c.dimensions.y or 1
    s = size / max(dx, dy); c.scale = (s, s, depth * 2 / max(c.dimensions.z or 1, 1e-4) * (1 / s) * s)
    bpy.ops.object.transform_apply(scale=True)
    c.location = (x, y, z); bpy.ops.object.transform_apply(location=True)
    return c


def cut(o, cutter):
    if cutter is None: return o
    bmd = o.modifiers.new('cut', 'BOOLEAN'); bmd.operation = 'DIFFERENCE'; bmd.object = cutter; bmd.solver = 'EXACT'; bmd.use_self = True
    bpy.context.view_layer.objects.active = o; bpy.ops.object.modifier_apply(modifier='cut')
    bpy.data.objects.remove(cutter, do_unlink=True)
    return o


def smooth_angle(o, deg=30):
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
    try: bpy.ops.object.shade_auto_smooth(angle=math.radians(deg))
    except Exception:
        try: bpy.ops.object.shade_smooth_by_angle(angle=math.radians(deg))
        except Exception: pass


def bold():
    return font('/System/Library/Fonts/Supplemental/Arial Bold.ttf')


def set_mat(o, m):
    """one material on every face (a boolean leaves the cutter's slots behind: the clay would land in an unused one)"""
    o.data.materials.clear(); o.data.materials.append(m)
    for f in o.data.polygons: f.material_index = 0
    press_uv(o)


TILE_MM = 120.0


def press_uv(o, size=TILE_MM):
    """UVs by box projection at one tile per `size` mm (a remesh or boolean leaves none): the pressed-clay map tiles at
    the same real size on every piece"""
    bpy.ops.object.mode_set(mode='OBJECT') if bpy.context.object and bpy.context.object.mode != 'OBJECT' else None
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
    if not o.data.uv_layers: o.data.uv_layers.new(name='UVMap')
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.cube_project(cube_size=size, correct_aspect=True, clip_to_bounds=False, scale_to_bounds=False)
    bpy.ops.object.mode_set(mode='OBJECT')


def handmade(o, size, amt=.042, seed=0, mode='box', lean=.02, top=.45, voxel=None, centre=None, zoff=0.0):
    """(2026-11-19, the creator: "shape like hand made with uneven surfaces") a form pressed by hand: the mesh remeshed
    dense, then pushed by low noise (big soft lumps, a finer ripple), the top leaning a little and never quite level.
    mode 'box' pushes out from the centre; 'radial' only sideways (cylinders, lathes: parts stacked on one axis, a lid
    on a body, keep meeting at the same ring). The top face is pushed less (top), so engraving cut afterwards stays
    readable. Call before engrave_top. centre: the noise's origin in the form's own space; zoff: where the form will
    stand (a lid built at z 0 and placed on its body samples the body's noise at its real height)."""
    from mathutils import Vector, noise
    import random
    rnd = random.Random(seed)
    vs = voxel or size / 48
    rm = o.modifiers.new('dense', 'REMESH'); rm.mode = 'VOXEL'; rm.voxel_size = vs; rm.use_smooth_shade = True
    bpy.context.view_layer.objects.active = o; bpy.ops.object.modifier_apply(modifier='dense')
    zs = [v.co.z for v in o.data.vertices]; z0, z1 = min(zs), max(zs); H = max(1e-3, z1 - z0)
    c = Vector(centre) if centre else Vector((0, 0, (z0 + z1) / 2))
    xs = [v.co.x for v in o.data.vertices]; ys = [v.co.y for v in o.data.vertices]
    hx, hy, hz = max(1e-3, (max(xs) - min(xs)) / 2), max(1e-3, (max(ys) - min(ys)) / 2), H / 2
    off = Vector((rnd.uniform(0, 100), rnd.uniform(0, 100), rnd.uniform(0, 100)))
    off2 = Vector((rnd.uniform(0, 100), rnd.uniform(0, 100), rnd.uniform(0, 100)))
    sx, sy = rnd.uniform(-1, 1) * lean * size, rnd.uniform(-1, 1) * lean * size
    tilt = (rnd.uniform(-1, 1) * .85 * lean, rnd.uniform(-1, 1) * .85 * lean)
    f1, f2 = 1.6 / size, 4.5 / size
    for v in o.data.vertices:
        p = v.co.copy()
        if mode == 'radial':
            d = Vector((p.x - c.x, p.y - c.y, 0)); r = d.length
            n = d / r if r > 1e-6 else Vector((0, 0, 0)); fall = min(1.0, r / (size * .35))
        else:
            d = p - c; n = d.normalized() if d.length > 1e-6 else Vector((0, 0, 1)); fall = 1.0
            # the top face by the form's own proportions (a wide flat block's whole top, not just its middle)
            b = Vector((d.x / hx, d.y / hy, d.z / hz)); bz = b.z / b.length if b.length > 1e-6 else 1
            if bz > .7: fall = top + (1 - top) * max(0, 1 - (bz - .7) / .2)
        q = p + Vector((0, 0, zoff))
        k = noise.noise(q * f1 + off) * .8 + noise.noise(q * f2 + off2) * .2
        p += n * (k * amt * size * fall)
        h = (p.z - z0) / H                          # 0 at the base, 1 at the top: the base stays on the desk
        p.x += sx * h; p.y += sy * h
        p.z += (p.x * tilt[0] + p.y * tilt[1]) * h
        v.co = p
    for f in o.data.polygons: f.use_smooth = True
    return o


def _raise(o, m, top_z, height, sink, soft=.6):
    """fit a solid m to stand from top_z - sink to top_z + height, soften its edges, and join it to o (boolean union)"""
    bpy.ops.object.select_all(action='DESELECT'); m.select_set(True); bpy.context.view_layer.objects.active = m
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    zs = [v.co.z for v in m.data.vertices]; z0, z1 = min(zs), max(zs); k = (height + sink) / max(1e-4, z1 - z0)
    for v in m.data.vertices: v.co.z = top_z - sink + (v.co.z - z0) * k
    if soft:
        bv = m.modifiers.new('soft', 'BEVEL'); bv.width = soft; bv.segments = 2; bv.limit_method = 'ANGLE'; bv.angle_limit = math.radians(40)
        try: bpy.ops.object.modifier_apply(modifier='soft')
        except Exception: m.modifiers.clear()
    u = o.modifiers.new('raise', 'BOOLEAN'); u.operation = 'UNION'; u.object = m; u.solver = 'EXACT'; u.use_self = True
    bpy.context.view_layer.objects.active = o; bpy.ops.object.modifier_apply(modifier='raise')
    bpy.data.objects.remove(m, do_unlink=True)


def emboss_top(o, top_z, label=None, svg=None, logo_size=80, logo_y=18, label_size=20, label_y=-48, font=None, height=2.6, sink=1.6, icon=None, icon_size=40, icon_y=14, line=4.0):
    """(2026-11-19, the creator: "logos extruded, not intruded") a logo and a name standing up out of the top as raised
    clay, their edges softened, joined to the piece"""
    if svg:
        m = svg_cutter(svg, logo_size, 0, logo_y, top_z, 2.0)
        if m: _raise(o, m, top_z, height, sink)
    if icon:   # a line icon (icon_segments) raised as bars
        _raise(o, _cutter_lines(icon_segments(icon, 0, icon_y, icon_size), line, 2.0, top_z), top_z, height, sink, soft=.5)
    if label:
        t = _cutter_text(label, label_size, 0, label_y, top_z, 2.0, font)
        _raise(o, t, top_z, height * .8, sink, soft=.35)
    smooth_angle(o, 30)
    return o


# ── (2026-11-26, the creator's reference set: the gate arches, the queue belt, the map's pieces) more forms ──
def prism(name, pts, depth, bevel=6.0, segs=5):
    """a profile [(x, z), …] in the front plane (counter-clockwise), extruded depth along y (centred), edges rounded"""
    bm = bmesh.new()
    a = [bm.verts.new((x, -depth / 2, z)) for x, z in pts]; b = [bm.verts.new((x, depth / 2, z)) for x, z in pts]
    n = len(pts)
    bm.faces.new(a); bm.faces.new(list(reversed(b)))
    for i in range(n): bm.faces.new((a[i], b[i], b[(i + 1) % n], a[(i + 1) % n]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
    bpy.context.view_layer.objects.active = o
    if bevel > 0:
        bv = o.modifiers.new('round', 'BEVEL'); bv.width = bevel; bv.segments = segs; bv.limit_method = 'ANGLE'; bv.angle_limit = math.radians(50)
        bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.ops.object.modifier_apply(modifier='round')
    for f in o.data.polygons: f.use_smooth = True
    return o


def arch_profile(wo, wi, h, n=20):
    """an arch '∩' in the front plane: half widths outside wo / inside wi, h high (legs straight, a round top)"""
    zo, zi = h - wo, h - wo
    out = [(wo, 0)] + [(wo * math.cos(math.pi * k / n), zo + wo * math.sin(math.pi * k / n)) for k in range(n + 1)] + [(-wo, 0)]
    inn = [(-wi, 0)] + [(-wi * math.cos(math.pi * k / n), zi + wi * math.sin(math.pi * k / n)) for k in range(n + 1)] + [(wi, 0)]
    return out + inn


def wrap_text(o, text, radius, zc, size=24, height=2.4, sink=1.4, font=None, y=0.0, soft=.3, mat=None):
    """a name raised out of a round top (an arch's): the letters laid flat, then bent over the cylinder of `radius`
    about the y axis whose centre line is at height zc, and joined to o"""
    t = _cutter_text(text, size, 0, y, 0, 1.0, font)
    bpy.ops.object.select_all(action='DESELECT'); t.select_set(True); bpy.context.view_layer.objects.active = t
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    zs = [v.co.z for v in t.data.vertices]; z0, z1 = min(zs), max(zs)
    for v in t.data.vertices:
        up = -sink + (v.co.z - z0) / max(1e-4, z1 - z0) * (height + sink); a = v.co.x / radius
        v.co.x = (radius + up) * math.sin(a); v.co.z = zc + (radius + up) * math.cos(a)
    if mat is not None:   # its own darker clay, a part of the piece (read from the front, Blender -y)
        t.name = o.name + '-name'; set_mat(t, mat); t.parent = o; t.matrix_parent_inverse.identity()
        for f in t.data.polygons: f.use_smooth = False
        return t
    if soft:
        bv = t.modifiers.new('soft', 'BEVEL'); bv.width = soft; bv.segments = 2; bv.limit_method = 'ANGLE'; bv.angle_limit = math.radians(40)
        try: bpy.ops.object.modifier_apply(modifier='soft')
        except Exception: t.modifiers.clear()
    u = o.modifiers.new('raise', 'BOOLEAN'); u.operation = 'UNION'; u.object = t; u.solver = 'EXACT'; u.use_self = True
    bpy.context.view_layer.objects.active = o; bpy.ops.object.modifier_apply(modifier='raise')
    bpy.data.objects.remove(t, do_unlink=True)
    return o


def front_text(o, text, y_front, z, size=20, height=2.2, sink=1.4, font=None, x=0.0, soft=.3, mat=None):
    """a name raised out of the front face (Blender -y, the side turned to the camera) at height z"""
    t = _cutter_text(text, size, 0, 0, 0, 1.0, font)
    bpy.ops.object.select_all(action='DESELECT'); t.select_set(True); bpy.context.view_layer.objects.active = t
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    zs = [v.co.z for v in t.data.vertices]; z0, z1 = min(zs), max(zs)
    for v in t.data.vertices:
        out = -sink + (v.co.z - z0) / max(1e-4, z1 - z0) * (height + sink); px, py = v.co.x, v.co.y
        v.co.x = x + px; v.co.y = y_front - out; v.co.z = z + py
    if mat is not None:   # its own darker clay, a part of the piece
        t.name = o.name + '-name'; set_mat(t, mat); t.parent = o; t.matrix_parent_inverse.identity()
        return t
    if soft:
        bv = t.modifiers.new('soft', 'BEVEL'); bv.width = soft; bv.segments = 2; bv.limit_method = 'ANGLE'; bv.angle_limit = math.radians(40)
        try: bpy.ops.object.modifier_apply(modifier='soft')
        except Exception: t.modifiers.clear()
    u = o.modifiers.new('raise', 'BOOLEAN'); u.operation = 'UNION'; u.object = t; u.solver = 'EXACT'; u.use_self = True
    bpy.context.view_layer.objects.active = o; bpy.ops.object.modifier_apply(modifier='raise')
    bpy.data.objects.remove(t, do_unlink=True)
    return o


def studio_preview(orbit):
    return {"orbit": orbit, "studio": {"paper": "#e9e6df", "key": 2.2, "key_yaw": -40, "key_pitch": 60, "room": .45, "softbox": 1.6}}


def arch(name, label, col='#b87560', wo=74.0, wi=40.0, h=150.0, depth=66.0, seed=3):
    """a gate arch (the creator's WHO? / ALLOWED? picture): thick hand-made clay, its question raised on the round top"""
    o = prism(name, arch_profile(wo, wi, h), depth, bevel=9.0, segs=6)
    handmade(o, 2 * wo, amt=.016, seed=seed, lean=.006, top=1.0)
    smooth_angle(o, 34)
    set_mat(o, clay(f'{name}-clay', col))
    wrap_text(o, label, wo, h - wo, size=32 if len(label) < 6 else 21, height=2.0, font=bold(), mat=clay(f'{name}-ink', '#4a2c22', rough=.9))
    for x in bpy.context.scene.objects: x.select_set(x.type == 'MESH')
    return o


def stadium(w, d, n=18):
    """a plan outline [(x, y), …]: a w × d rectangle with fully round ends (counter-clockwise)"""
    r = d / 2; a = w / 2 - r
    return [(a + r * math.cos(-math.pi / 2 + math.pi * k / n), r * math.sin(-math.pi / 2 + math.pi * k / n)) for k in range(n + 1)] + \
           [(-a + r * math.cos(math.pi / 2 + math.pi * k / n), r * math.sin(math.pi / 2 + math.pi * k / n)) for k in range(n + 1)]


def plate(name, outline, h, bevel=6.0, segs=5, z=0.0):
    """a plan outline [(x, y), …] raised h from z (a slab of any plan shape), its edges rounded"""
    bm = bmesh.new()
    a = [bm.verts.new((x, y, z)) for x, y in outline]; b = [bm.verts.new((x, y, z + h)) for x, y in outline]
    n = len(outline)
    bm.faces.new(list(reversed(a))); bm.faces.new(b)
    for i in range(n): bm.faces.new((a[i], a[(i + 1) % n], b[(i + 1) % n], b[i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
    bpy.context.view_layer.objects.active = o
    if bevel > 0:
        bv = o.modifiers.new('round', 'BEVEL'); bv.width = bevel; bv.segments = segs; bv.limit_method = 'ANGLE'; bv.angle_limit = math.radians(50)
        bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.ops.object.modifier_apply(modifier='round')
    for f in o.data.polygons: f.use_smooth = True
    return o


def child(o, parent):
    o.parent = parent; o.matrix_parent_inverse.identity(); return o


def select_all_meshes():
    for x in bpy.context.scene.objects: x.select_set(x.type == 'MESH')
