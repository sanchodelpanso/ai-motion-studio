"""Statistics for Finance: the series' 3D kit (docs/statistics-for-finance/toolkit.md).

One place for the props' colours, materials and shapes, and for the sunlit alabaster studio they are lit in. Every model
of the series (blender/models/sff-*/build.py) is built from here, so a change of tone or finish reaches all of them.

Units: 1 unit = 1 px of the 1920 x 1080 frame at the home scale (the signature sphere is 70 across its radius, a ball 10).
Blender's z is up; a model stands on z = 0 with its origin at its foot, facing -y (towards a camera in front).
Light comes from the upper left of a page seen from above (from -x, +y), as in the 2D look's ground.
"""
import math

import bmesh
import bpy
from mathutils import Vector

# ---- the colour roles (series-plan.md), as the 2D look names them, and the 3D tones made from them ----
P = {
    'paper': '#F3EFE6', 'slip': '#FAF7F2', 'ink': '#14171F', 'obsidian': '#111622',
    'cobalt': '#1E4D8C', 'teal': '#2E7D6B', 'stone': '#9A958C', 'crimson': '#C2272D', 'ivory': '#F2EFE9',
}
# A lit object reads darker than its paint on its shade side, so the paints are a step brighter than the flat roles:
# the mean of a lit ball then sits on the role's colour (checked against the 2D look's swatches in the toolkit sheet).
TONE = {
    'cobalt': '#21529F', 'teal': '#6FA69C', 'stone': '#ACA69B', 'crimson': '#A51F2B', 'ivory': '#E4DED0',
    'ink': '#23262E', 'jet': '#0D0D0E', 'tealPale': '#8FC2B6', 'cobaltNight': '#4A80C4', 'burgundy': '#8E1A26',
}
SERIF_BOLD = '/System/Library/Fonts/Supplemental/Georgia Bold.ttf'


def lin(hex_col):
    h = hex_col.lstrip('#')
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c) + (1.0,)


# ------------------------------------------------- materials -------------------------------------------------
def _new(name):
    m = bpy.data.materials.get(name)
    if m is not None:
        return m, None
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree
    bsdf = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    return m, bsdf


def _set(bsdf, **kw):
    names = {'base': 'Base Color', 'rough': 'Roughness', 'metal': 'Metallic', 'coat': 'Coat Weight', 'coat_rough': 'Coat Roughness',
             'spec': 'Specular IOR Level', 'sheen': 'Sheen Weight', 'ior': 'IOR', 'transmission': 'Transmission Weight', 'sss': 'Subsurface Weight'}
    for k, v in kw.items():
        if v is None:
            continue
        bsdf.inputs[names[k]].default_value = lin(v) if isinstance(v, str) else v


def _mottle(m, bsdf, base, amount=.05, scale=.06, bump=.0, bump_scale=1.2):
    """A hand-made surface: the paint a little uneven (so a rolling ball is seen to roll) and, with `bump`, a fine grain.
    Object coordinates, so it turns with the object. Procedural: Blender only (the GLB carries the flat paint)."""
    nt = m.node_tree
    tc = nt.nodes.new('ShaderNodeTexCoord')
    n = nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = scale; n.inputs['Detail'].default_value = 3
    nt.links.new(tc.outputs['Object'], n.inputs['Vector'])
    # (the noise sits within about .42 – .58: this range uses the whole of `amount`)
    ramp = nt.nodes.new('ShaderNodeMapRange'); ramp.inputs['From Min'].default_value = .42; ramp.inputs['From Max'].default_value = .58
    ramp.inputs['To Min'].default_value = 1 - amount; ramp.inputs['To Max'].default_value = 1 + amount
    nt.links.new(n.outputs['Fac'], ramp.inputs['Value'])
    mix = nt.nodes.new('ShaderNodeMix'); mix.data_type = 'RGBA'; mix.blend_type = 'MULTIPLY'; mix.inputs['Factor'].default_value = 1
    mix.inputs['A'].default_value = lin(base)
    nt.links.new(ramp.outputs['Result'], mix.inputs['B'])
    nt.links.new(mix.outputs['Result'], bsdf.inputs['Base Color'])
    if bump:
        n2 = nt.nodes.new('ShaderNodeTexNoise'); n2.inputs['Scale'].default_value = bump_scale; n2.inputs['Detail'].default_value = 2
        nt.links.new(tc.outputs['Object'], n2.inputs['Vector'])
        b = nt.nodes.new('ShaderNodeBump'); b.inputs['Strength'].default_value = bump; b.inputs['Distance'].default_value = .4
        nt.links.new(n2.outputs['Fac'], b.inputs['Height'])
        nt.links.new(b.outputs['Normal'], bsdf.inputs['Normal'])


def ceramic(tone='cobalt', mottle=.05):
    """Matte glazed ceramic: the signature sphere, the balls, the figurines, the slider's knob. A broad soft highlight,
    no mirror reflections."""
    col = TONE.get(tone, tone)
    # (one material per tone and unevenness: the sphere's glaze is more uneven than a ball's)
    m, bsdf = _new(f'sff-ceramic-{tone}' + ('' if mottle == .05 else f'-m{round(mottle * 100)}'))
    if bsdf:
        # (jet shows every reflection: a quieter glaze, or the room's panels cross it as hard streaks)
        _set(bsdf, base=col, rough=.5 if tone != 'jet' else .62, coat=.42 if tone != 'jet' else .14, coat_rough=.2 if tone != 'jet' else .45, spec=.4 if tone != 'jet' else .3)
        _mottle(m, bsdf, col, amount=mottle, scale=.03 if mottle > .06 else .045)
    return m


def card(tone='stone', rough=.86):
    """Matte card stock: day tiles, the paper arrows, the starburst. Flat colour with the faintest tooth."""
    col = TONE.get(tone, tone)
    m, bsdf = _new(f'sff-card-{tone}')
    if bsdf:
        _set(bsdf, base=col, rough=rough, spec=.25)
        _mottle(m, bsdf, col, amount=.025, scale=.25, bump=.06, bump_scale=3.5)
    return m


def paper(tone='paper', name=None, fibres=True):
    """The alabaster page and the slips: uncoated stock with a soft tooth and sparse long fibres."""
    col = P.get(tone, tone)
    m, bsdf = _new(name or f'sff-paper-{tone}')
    if not bsdf:
        return m
    _set(bsdf, base=col, rough=.93, spec=.2, sheen=.08)
    nt = m.node_tree
    tc = nt.nodes.new('ShaderNodeTexCoord')
    grain = nt.nodes.new('ShaderNodeTexNoise'); grain.inputs['Scale'].default_value = .9; grain.inputs['Detail'].default_value = 4
    nt.links.new(tc.outputs['Object'], grain.inputs['Vector'])
    bump = nt.nodes.new('ShaderNodeBump'); bump.inputs['Strength'].default_value = .05; bump.inputs['Distance'].default_value = .5
    nt.links.new(grain.outputs['Fac'], bump.inputs['Height'])
    nt.links.new(bump.outputs['Normal'], bsdf.inputs['Normal'])
    mix = nt.nodes.new('ShaderNodeMix'); mix.data_type = 'RGBA'; mix.blend_type = 'MULTIPLY'; mix.inputs['Factor'].default_value = 1
    mix.inputs['A'].default_value = lin(col)
    # cloudiness: +-1.5 %
    cloud = nt.nodes.new('ShaderNodeTexNoise'); cloud.inputs['Scale'].default_value = .012; cloud.inputs['Detail'].default_value = 5
    nt.links.new(tc.outputs['Object'], cloud.inputs['Vector'])
    cr = nt.nodes.new('ShaderNodeMapRange'); cr.inputs['From Min'].default_value = .3; cr.inputs['From Max'].default_value = .7
    cr.inputs['To Min'].default_value = .975; cr.inputs['To Max'].default_value = 1.01
    nt.links.new(cloud.outputs['Fac'], cr.inputs['Value'])
    last = cr.outputs['Result']
    if fibres:
        # fibres: thin dark threads where a warped wave crosses a narrow band
        warp = nt.nodes.new('ShaderNodeTexNoise'); warp.inputs['Scale'].default_value = .006; warp.inputs['Detail'].default_value = 2
        nt.links.new(tc.outputs['Object'], warp.inputs['Vector'])
        vor = nt.nodes.new('ShaderNodeTexVoronoi'); vor.feature = 'DISTANCE_TO_EDGE'; vor.inputs['Scale'].default_value = .012
        add = nt.nodes.new('ShaderNodeVectorMath'); add.operation = 'ADD'
        sc = nt.nodes.new('ShaderNodeVectorMath'); sc.operation = 'SCALE'; sc.inputs['Scale'].default_value = 160
        nt.links.new(warp.outputs['Color'], sc.inputs[0])
        nt.links.new(tc.outputs['Object'], add.inputs[0]); nt.links.new(sc.outputs['Vector'], add.inputs[1])
        nt.links.new(add.outputs['Vector'], vor.inputs['Vector'])
        # keep only some cells' edges, so the threads are sparse and short
        pick = nt.nodes.new('ShaderNodeTexNoise'); pick.inputs['Scale'].default_value = .02; pick.inputs['Detail'].default_value = 0
        nt.links.new(tc.outputs['Object'], pick.inputs['Vector'])
        pr = nt.nodes.new('ShaderNodeMapRange'); pr.inputs['From Min'].default_value = .56; pr.inputs['From Max'].default_value = .6
        nt.links.new(pick.outputs['Fac'], pr.inputs['Value'])
        edge = nt.nodes.new('ShaderNodeMapRange'); edge.inputs['From Min'].default_value = .0; edge.inputs['From Max'].default_value = .012
        edge.inputs['To Min'].default_value = 1; edge.inputs['To Max'].default_value = 0
        nt.links.new(vor.outputs['Distance'], edge.inputs['Value'])
        both = nt.nodes.new('ShaderNodeMath'); both.operation = 'MULTIPLY'
        nt.links.new(edge.outputs['Result'], both.inputs[0]); nt.links.new(pr.outputs['Result'], both.inputs[1])
        dark = nt.nodes.new('ShaderNodeMapRange'); dark.inputs['To Min'].default_value = 1; dark.inputs['To Max'].default_value = .93
        nt.links.new(both.outputs['Value'], dark.inputs['Value'])
        mul = nt.nodes.new('ShaderNodeMath'); mul.operation = 'MULTIPLY'
        nt.links.new(last, mul.inputs[0]); nt.links.new(dark.outputs['Result'], mul.inputs[1])
        last = mul.outputs['Value']
    nt.links.new(last, mix.inputs['B'])
    nt.links.new(mix.outputs['Result'], bsdf.inputs['Base Color'])
    return m


def metal(name='nickel', col='#CFCAC0', rough=.34, cavity=0.0):
    """Brushed nickel-silver (the coin) or steel (nails, needles). cavity: how far its recesses darken (a struck coin's
    relief reads by its dark field edges, not by reflections)."""
    m, bsdf = _new(f'sff-metal-{name}')
    if bsdf:
        _set(bsdf, base=col, rough=rough, metal=1.0)
        nt = m.node_tree
        if cavity:
            ao = nt.nodes.new('ShaderNodeAmbientOcclusion'); ao.inputs['Distance'].default_value = 3.0; ao.samples = 16
            ao.inputs['Color'].default_value = lin(col)
            gm = nt.nodes.new('ShaderNodeMath'); gm.operation = 'POWER'; gm.inputs[1].default_value = cavity
            nt.links.new(ao.outputs['AO'], gm.inputs[0])
            mx = nt.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.inputs['A'].default_value = lin('#3A3731'); mx.inputs['B'].default_value = lin(col)
            nt.links.new(gm.outputs['Value'], mx.inputs['Factor'])
            nt.links.new(mx.outputs['Result'], bsdf.inputs['Base Color'])
        tc = nt.nodes.new('ShaderNodeTexCoord')
        n = nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = .5; n.inputs['Detail'].default_value = 5
        nt.links.new(tc.outputs['Object'], n.inputs['Vector'])
        r = nt.nodes.new('ShaderNodeMapRange'); r.inputs['To Min'].default_value = rough - .07; r.inputs['To Max'].default_value = rough + .1
        nt.links.new(n.outputs['Fac'], r.inputs['Value']); nt.links.new(r.outputs['Result'], bsdf.inputs['Roughness'])
    return m


def lacquer(tone='crimson'):
    """Glossy lacquered wood: the rubber stamp's mount and handle, a pin's head."""
    col = TONE.get(tone, tone)
    m, bsdf = _new(f'sff-lacquer-{tone}')
    if bsdf:
        _set(bsdf, base=col, rough=.46, coat=.34, coat_rough=.22, spec=.4)
    return m


def rubber(col='#7A1519'):
    m, bsdf = _new('sff-rubber')
    if bsdf:
        _set(bsdf, base=col, rough=.8, spec=.2)
    return m


def satin(tone='#0F2F8F'):
    """Satin ribbon: a soft sheen that runs along the band, no mirror reflections (the title's ribbon)."""
    col = TONE.get(tone, tone)
    m, bsdf = _new(f'sff-satin-{tone}')
    if bsdf:
        _set(bsdf, base=col, rough=.24, sheen=.2, spec=.7, coat=.85, coat_rough=.1)
    return m


def glass(name='lens'):
    """Clear glass for a lens lying on the page. Its shadow is the pale one glass throws (most of the light goes
    through), not a solid's: shadow rays pass it nearly whole."""
    m, bsdf = _new(f'sff-glass-{name}')
    if bsdf:
        _set(bsdf, base='#F3F7F5', rough=.012, transmission=1.0, ior=1.5, spec=.5)
        nt = m.node_tree
        out = next(n for n in nt.nodes if n.type == 'OUTPUT_MATERIAL')
        lp = nt.nodes.new('ShaderNodeLightPath'); tr = nt.nodes.new('ShaderNodeBsdfTransparent'); tr.inputs['Color'].default_value = (.74, .74, .72, 1)
        mix = nt.nodes.new('ShaderNodeMixShader')
        nt.links.new(lp.outputs['Is Shadow Ray'], mix.inputs['Fac'])
        nt.links.new(bsdf.outputs['BSDF'], mix.inputs[1]); nt.links.new(tr.outputs['BSDF'], mix.inputs[2])
        nt.links.new(mix.outputs['Shader'], out.inputs['Surface'])
    return m


def brass():
    """Brushed brass, the grain along the rule's length (the desk's ruler)."""
    m, bsdf = _new('sff-metal-brass')
    if bsdf:
        _set(bsdf, base='#C9A656', rough=.3, metal=1.0)
        nt = m.node_tree
        tc = nt.nodes.new('ShaderNodeTexCoord'); mp = nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (.004, 1.2, 1.2)
        n = nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 1.0; n.inputs['Detail'].default_value = 8
        nt.links.new(tc.outputs['Object'], mp.inputs['Vector']); nt.links.new(mp.outputs['Vector'], n.inputs['Vector'])
        r = nt.nodes.new('ShaderNodeMapRange'); r.inputs['To Min'].default_value = .22; r.inputs['To Max'].default_value = .46
        nt.links.new(n.outputs['Fac'], r.inputs['Value']); nt.links.new(r.outputs['Result'], bsdf.inputs['Roughness'])
        b = nt.nodes.new('ShaderNodeBump'); b.inputs['Strength'].default_value = .12; b.inputs['Distance'].default_value = .6
        nt.links.new(n.outputs['Fac'], b.inputs['Height']); nt.links.new(b.outputs['Normal'], bsdf.inputs['Normal'])
    return m


def travertine():
    """The desk under the page: pale honed travertine, faint long bands and a few pits."""
    m, bsdf = _new('sff-travertine')
    if not bsdf:
        return m
    _set(bsdf, rough=.55, spec=.4)
    nt = m.node_tree
    tc = nt.nodes.new('ShaderNodeTexCoord')
    mp = nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (.0012, .011, .011); mp.inputs['Rotation'].default_value = (0, 0, math.radians(8))
    nt.links.new(tc.outputs['Object'], mp.inputs['Vector'])
    n = nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 1; n.inputs['Detail'].default_value = 6; n.inputs['Roughness'].default_value = .62
    nt.links.new(mp.outputs['Vector'], n.inputs['Vector'])
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    ramp.color_ramp.elements[0].position = .36; ramp.color_ramp.elements[0].color = lin('#CDBFA8')
    ramp.color_ramp.elements[1].position = .6; ramp.color_ramp.elements[1].color = lin('#E9E1D2')
    nt.links.new(n.outputs['Fac'], ramp.inputs['Fac'])
    nt.links.new(ramp.outputs['Color'], bsdf.inputs['Base Color'])
    return m


# --------------------------------------------------- shapes ---------------------------------------------------
def _link(name, me):
    o = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(o)
    return o


def smooth(o, angle=40):
    for p in o.data.polygons:
        p.use_smooth = True
    o.data.set_sharp_from_angle(angle=math.radians(angle))
    return o


def set_mat(o, m):
    o.data.materials.clear(); o.data.materials.append(m)
    return o


def sphere(name, r, seg=128, rings=64):
    """A ball standing on z = 0."""
    me = bpy.data.meshes.new(name); bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=rings, radius=r)
    bmesh.ops.translate(bm, verts=bm.verts, vec=(0, 0, r))
    bm.to_mesh(me); bm.free()
    return smooth(_link(name, me), 180)


def lathe(name, profile, verts=96, angle=40):
    """A turned shape from its profile [(radius, z), …], bottom to top (a radius of 0 closes it)."""
    me = bpy.data.meshes.new(name); bm = bmesh.new()
    rings = []
    for r, z in profile:
        if r <= 1e-6:
            rings.append([bm.verts.new((0, 0, z))])
        else:
            rings.append([bm.verts.new((r * math.cos(2 * math.pi * k / verts), r * math.sin(2 * math.pi * k / verts), z)) for k in range(verts)])
    for a, b in zip(rings, rings[1:]):
        if len(a) == 1 and len(b) == 1:
            continue
        for k in range(verts):
            k2 = (k + 1) % verts
            if len(a) == 1:
                bm.faces.new((a[0], b[k2], b[k]))
            elif len(b) == 1:
                bm.faces.new((a[k], a[k2], b[0]))
            else:
                bm.faces.new((a[k], a[k2], b[k2], b[k]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me); bm.free()
    return smooth(_link(name, me), angle)


def arc(cx, cz, r, a0, a1, n=12):
    """Profile points along a circle's arc (degrees, 0 = +radius, 90 = up), for lathe()."""
    return [(cx + r * math.cos(math.radians(a0 + (a1 - a0) * k / n)), cz + r * math.sin(math.radians(a0 + (a1 - a0) * k / n))) for k in range(n + 1)]


def rounded_box(name, w, d, h, r=1.0, seg=4, z=0.0):
    """A box w (x) by d (y) by h (z) with rounded edges, standing on z."""
    me = bpy.data.meshes.new(name); bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    bmesh.ops.scale(bm, verts=bm.verts, vec=(w, d, h))
    bmesh.ops.translate(bm, verts=bm.verts, vec=(0, 0, z + h / 2))
    if r > 0:
        bmesh.ops.bevel(bm, geom=list(bm.edges), offset=min(r, w / 2.01, d / 2.01, h / 2.01), segments=seg, profile=.5, affect='EDGES')
    bm.to_mesh(me); bm.free()
    return smooth(_link(name, me), 50)


def prism(name, outline, h, bevel=1.0, seg=3, z=0.0):
    """A flat cut-out shape: its outline [(x, y), …] (anticlockwise) raised to h, the rims softened."""
    me = bpy.data.meshes.new(name); bm = bmesh.new()
    base = [bm.verts.new((x, y, z)) for x, y in outline]
    f = bm.faces.new(base)
    ext = bmesh.ops.extrude_face_region(bm, geom=[f])
    top = [g for g in ext['geom'] if isinstance(g, bmesh.types.BMVert)]
    bmesh.ops.translate(bm, verts=top, vec=(0, 0, h))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    if bevel > 0:
        rim = [e for e in bm.edges if abs(e.verts[0].co.z - e.verts[1].co.z) < 1e-6]
        bmesh.ops.bevel(bm, geom=rim, offset=min(bevel, h / 2.2), segments=seg, profile=.5, affect='EDGES')
    bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 4])
    bm.to_mesh(me); bm.free()
    return smooth(_link(name, me), 35)


def text_relief(name, text, size, height, font=SERIF_BOLD, bevel=.0):
    """Raised letters as a mesh, centred on the origin, standing on z = 0."""
    cu = bpy.data.curves.new(name, 'FONT'); cu.body = text; cu.size = size
    cu.font = bpy.data.fonts.load(font, check_existing=True)
    cu.align_x = 'CENTER'; cu.align_y = 'CENTER'; cu.extrude = height / 2; cu.bevel_depth = bevel; cu.bevel_resolution = 2
    o = bpy.data.objects.new(name, cu); bpy.context.scene.collection.objects.link(o)
    bpy.context.view_layer.objects.active = o
    for x in bpy.context.scene.objects:
        x.select_set(x is o)
    bpy.ops.object.convert(target='MESH')
    o = bpy.context.view_layer.objects.active
    for v in o.data.vertices:
        v.co.z += height / 2 + bevel
    return smooth(o, 30)


def join(name, parts):
    """Several objects as one mesh (their materials kept in slots)."""
    for x in bpy.context.scene.objects:
        x.select_set(x in parts)
    bpy.context.view_layer.objects.active = parts[0]
    bpy.ops.object.join()
    o = bpy.context.view_layer.objects.active; o.name = name; o.data.name = name
    return o


def child(o, parent):
    o.parent = parent
    return o


def ribbon(name, pts, width, thick, bevel=1.2):
    """A band following a path in the x-z plane [(x, z), …]: `width` deep (along y), `thick` across the path."""
    me = bpy.data.meshes.new(name); bm = bmesh.new()
    rings = []
    for i, (x, z) in enumerate(pts):
        a, b = pts[max(0, i - 1)], pts[min(len(pts) - 1, i + 1)]
        t = Vector((b[0] - a[0], 0, b[1] - a[1])).normalized(); n = Vector((-t.z, 0, t.x))
        c = Vector((x, 0, z))
        rings.append([bm.verts.new(c + n * (sn * thick / 2) + Vector((0, sy * width / 2, 0))) for sn, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))])
    for a, b in zip(rings, rings[1:]):
        for k in range(4):
            bm.faces.new((a[k], a[(k + 1) % 4], b[(k + 1) % 4], b[k]))
    bm.faces.new(rings[0][::-1]); bm.faces.new(rings[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    long = [e for e in bm.edges if abs(e.verts[0].co.y - e.verts[1].co.y) < 1e-6 and len(e.link_faces) == 2 and e.calc_face_angle(0) > .5]
    if bevel > 0:
        bmesh.ops.bevel(bm, geom=long, offset=bevel, segments=3, profile=.5, affect='EDGES')
    bm.to_mesh(me); bm.free()
    return smooth(_link(name, me), 40)


# --------------------------------------------- the series' props ---------------------------------------------
def make_sphere(name='sff-sphere', r=70, tone='cobalt'):
    """The signature sphere: matte cobalt ceramic."""
    return set_mat(sphere(name, r), ceramic(tone, mottle=.13))   # an uneven glaze: without it a rolling sphere only slides


def make_ball(name='sff-ball', r=10, tone='cobalt'):
    """A day, an outcome, a path: the small ceramic ball of the piles and the Galton board."""
    return set_mat(sphere(name, r, seg=64, rings=32), ceramic(tone, mottle=.02))


def ttc_face(path, index):
    """One face of a font collection (.ttc) as a font file Blender can load (it reads only a collection's first face).
    The tables are copied as they are, their offsets rebuilt; written once into Blender's temp folder."""
    import os
    import struct
    out = os.path.join(bpy.app.tempdir or '/tmp', f'{os.path.splitext(os.path.basename(path))[0]}-{index}.ttf')
    if os.path.exists(out):
        return out
    d = open(path, 'rb').read()
    n = struct.unpack('>I', d[8:12])[0]; off = struct.unpack('>%dI' % n, d[12:12 + 4 * n])[index]
    ver, nt = struct.unpack('>IH', d[off:off + 6])
    T = sorted(struct.unpack('>4sIII', d[off + 12 + 16 * i: off + 28 + 16 * i]) for i in range(nt))
    es = max(k for k in range(16) if 2 ** k <= nt); sr = 16 * 2 ** es
    head, recs, body, pos = struct.pack('>IHHHH', ver, nt, sr, es, nt * 16 - sr), b'', b'', 12 + 16 * nt
    for tag, cs, o, ln in T:
        recs += struct.pack('>4sIII', tag, cs, pos + len(body), ln); body += d[o:o + ln] + b'\0' * ((4 - ln % 4) % 4)
    open(out, 'wb').write(head + recs + body)
    return out


# the coin's letters: a bracketed slab serif, heavy (the creator's reference coin, 2026-12-02)
COIN_FONT = ('/System/Library/Fonts/Supplemental/SuperClarendon.ttc', 5)   # Superclarendon Bold


def make_coin(name='sff-coin', r=60, t=7.0, patina=True):
    """The fair coin: pewter-toned nickel, a broad raised rim, a ring of beads just inside it, a heavy slab-serif H on heads
    and T on tails, struck with sloped sides, a reeded edge (no real currency). Lies heads up on z = 0. Parts: one mesh.
    (2026-12-02, the creator: "coin more like the one on ref, but not that old": the reference's letters, beads and rim,
    a satin finish darker in the recesses, without the reference's grime.)"""
    deep = 2.6                                   # the field lies this far below the rim's top on each face
    fz, dish = t - deep, .35                     # (struck a little dished: its middle the deepest)
    R = r - 7.6
    # the cross-section, from the middle of the tails face out to the edge and back in over heads: the field, the rim's
    # steep inner wall, its flat top, a rounded outer corner, the edge (its rings close together for the reeds), and over
    low = [(R * k / 8, deep + dish * (1 - (k / 8) ** 2)) for k in range(9)]
    rim_in = [(r - 7.0, deep - 1.6), (r - 6.3, .35), (r - 5.8, 0)]
    rim_out = [(r - 1.3, 0), (r - .35, .3), (r, 1.1)]
    edge = [(r, 1.1 + (t - 2.2) * k / 10) for k in range(1, 10)]
    top_out = [(r, t - 1.1), (r - .35, t - .3), (r - 1.3, t)]
    top_in = [(r - 5.8, t), (r - 6.3, t - .35), (r - 7.0, fz + 1.6)]
    high = [(R * k / 8, fz - dish * (1 - (k / 8) ** 2)) for k in range(8, -1, -1)]
    prof = low + rim_in + rim_out + edge + top_out + top_in + high
    nk = metal('nickel', '#9C9891', rough=.36, cavity=0.0)
    body = set_mat(lathe(name + '-body', prof, verts=720, angle=30), nk)
    # the reeded edge: 150 grooves, cut into the straight wall only
    for v in body.data.vertices:
        x, y, z = v.co; rr = math.hypot(x, y)
        if rr > r - .01 and 1.0 < z < t - 1.0:
            a = math.atan2(y, x); k = .5 + .5 * math.cos(150 * a); s = (rr - .32 * k) / rr
            v.co.x, v.co.y = x * s, y * s
    parts = [body]
    font = ttc_face(*COIN_FONT)
    for face, letter in ((1, 'H'), (-1, 'T')):
        # struck relief: sloped sides (a straight chamfer, steeper than 45°) up to a flat top, its foot as wide as the chamfer
        cu = bpy.data.curves.new(f'{name}-{letter}', 'FONT'); cu.body = letter; cu.size = r * 1.22
        cu.font = bpy.data.fonts.load(font, check_existing=True)
        cu.align_x = 'CENTER'; cu.align_y = 'CENTER'; cu.extrude = .15; cu.bevel_depth = 1.45; cu.bevel_resolution = 0
        tx = bpy.data.objects.new(f'{name}-{letter}', cu); bpy.context.scene.collection.objects.link(tx)
        bpy.context.view_layer.objects.active = tx
        for x in bpy.context.scene.objects:
            x.select_set(x is tx)
        bpy.ops.object.convert(target='MESH')
        tx = bpy.context.view_layer.objects.active
        # (its foot sits on the field: the widest outline at z 0, only the part above shows)
        bb = [v.co for v in tx.data.vertices]; cy = (max(c.y for c in bb) + min(c.y for c in bb)) / 2
        for v in tx.data.vertices:
            # (a little condensed, so the wide H stays clear of the beads; the T's heavy bar sits a hair low, optically centred)
            v.co.x *= .92; v.co.y -= cy + (1.2 if letter == 'T' else 0)
            v.co.z = (v.co.z + .15) * 1.32
        set_mat(tx, nk)
        ring = []
        n = 72
        for k in range(n):
            a = 2 * math.pi * k / n
            b = sphere(f'{name}-bead', 1.45, seg=12, rings=8); b.location = ((r - 10.4) * math.cos(a), (r - 10.4) * math.sin(a), -1.45 + .55)
            ring.append(b)
        grp = join(f'{name}-face-{letter}', [tx] + ring)
        set_mat(grp, nk)
        # onto the field of its face: heads as built, tails turned over about x (so it reads upright when the coin is flipped
        # about x). A half turn keeps the faces' winding: no flip of the normals (the first coin flipped them, and its T
        # showed its inside)
        for v in grp.data.vertices:
            v.co.z += fz - .2
            if face < 0:
                v.co.y, v.co.z = -v.co.y, t - v.co.z
        parts.append(grp)
    o = join(name, parts)
    o = smooth(o, 30)
    if patina:
        bake_patina(o, t=t, deep=deep)
    return o


def bake_patina(o, t=7.0, deep=2.6, size=1536):
    """The coin's finish as a picture the GLB carries (a glTF material cannot say "darker in its recesses"): its own
    ambient occlusion and its height baked in Cycles, made into one colour map: satin pewter on what stands up (rim,
    beads, letters, a little lighter where a hand would wear them), darker down in the corners round them, faintly mottled."""
    import numpy as np
    sc = bpy.context.scene
    for x in sc.objects:
        x.select_set(x is o)
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=.003)
    bpy.ops.object.mode_set(mode='OBJECT')
    sc.render.engine = 'CYCLES'; sc.cycles.samples = 160; sc.cycles.device = 'CPU'
    if not sc.world:
        sc.world = bpy.data.worlds.new('bake')
    sc.world.light_settings.distance = 3.2
    m = o.data.materials[0]; nt = m.node_tree
    out = next(n for n in nt.nodes if n.type == 'OUTPUT_MATERIAL'); bsdf = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')

    def bake(kind, img):
        node = nt.nodes.new('ShaderNodeTexImage'); node.image = img
        for n in nt.nodes:
            n.select = False
        node.select = True; nt.nodes.active = node
        bpy.ops.object.bake(type=kind, margin=6, use_clear=True)
        nt.nodes.remove(node)
        return np.array(img.pixels[:], dtype=np.float32).reshape(size, size, 4)

    ao_img = bpy.data.images.new('coin-ao', size, size, float_buffer=True); ao_img.colorspace_settings.name = 'Non-Color'
    ao = bake('AO', ao_img)[..., 0]
    # its height off the nearer face's field, through an emission of the object's z
    tc = nt.nodes.new('ShaderNodeTexCoord'); sep = nt.nodes.new('ShaderNodeSeparateXYZ'); em = nt.nodes.new('ShaderNodeEmission')
    mth = nt.nodes.new('ShaderNodeMath'); mth.operation = 'MULTIPLY'; mth.inputs[1].default_value = 1 / t
    nt.links.new(tc.outputs['Object'], sep.inputs['Vector']); nt.links.new(sep.outputs['Z'], mth.inputs[0]); nt.links.new(mth.outputs['Value'], em.inputs['Color'])
    keep = out.inputs['Surface'].links[0].from_socket if out.inputs['Surface'].links else None
    nt.links.new(em.outputs['Emission'], out.inputs['Surface'])
    h_img = bpy.data.images.new('coin-h', size, size, float_buffer=True); h_img.colorspace_settings.name = 'Non-Color'
    z = bake('EMIT', h_img)[..., 0] * t
    if keep:
        nt.links.new(keep, out.inputs['Surface'])
    for n in (tc, sep, em, mth):
        nt.nodes.remove(n)
    up = np.clip((np.abs(z - t / 2) - (t / 2 - deep)) / deep, 0, 1)           # 0 on the field, 1 on the rim's top
    # the bake's own noise smoothed (a 5-tap cross: the islands' margins carry it over the seams)
    a = np.clip(ao, 0, 1); a = (a * 2 + np.roll(a, 1, 0) + np.roll(a, -1, 0) + np.roll(a, 1, 1) + np.roll(a, -1, 1)) / 6
    # a faint mottle in the picture's own space (soft, so the map stays small)
    yy, xx = np.mgrid[0:size, 0:size].astype(np.float32) / size
    mott = 1 + .035 * np.sin(xx * 37.1 + np.sin(yy * 23.3) * 2.1) * np.sin(yy * 29.7 + np.sin(xx * 17.9) * 1.7)
    occ = a ** 1.7
    hi, lo = np.array([.54, .52, .49]), np.array([.21, .195, .175])              # (sRGB: worn pewter on top, its dark down in the corners)
    col = lo + (hi - lo) * occ[..., None]
    col *= (.93 + .1 * up)[..., None] * mott[..., None]
    rgba = np.concatenate([np.clip(col, 0, 1), np.ones((size, size, 1), np.float32)], axis=2)
    # (Blender keeps an image's rows bottom-up, as the bake wrote them)
    img = bpy.data.images.new('sff-coin-finish', size, size, alpha=False); img.pixels[:] = rgba.ravel(); img.pack()
    for n in list(nt.nodes):
        if n.type in ('MIX', 'AMBIENT_OCCLUSION', 'MATH', 'TEX_NOISE', 'MAP_RANGE', 'TEX_COORD'):
            nt.nodes.remove(n)
    node = nt.nodes.new('ShaderNodeTexImage'); node.image = img
    nt.links.new(node.outputs['Color'], bsdf.inputs['Base Color'])
    print('[coin] patina baked', size, 'px; ao mean', float(ao.mean()), flush=True)


def make_peg(name='sff-peg', h=26, r=1.7, head=4.4):
    """A nail of the Galton board: a steel shaft and a flat head."""
    prof = [(0, 0), (r, 0), (r, h - 1.6), (head, h - 1.6), (head, h - .5), (head - .6, h), (0, h)]
    return set_mat(lathe(name, prof, verts=32, angle=30), metal('steel', '#C3C4C4', .3))


def make_pin(name='sff-pin', tone='crimson', h=34, head=7.5):
    """An event pin (19 Oct 1987, a crash day): a steel needle and a lacquered ball head."""
    needle = set_mat(lathe(name + '-needle', [(0, 0), (.9, 3), (.9, h), (0, h)], verts=16), metal('steel', '#C3C4C4', .3))
    ball = set_mat(sphere(name + '-head', head, seg=48, rings=24), lacquer(tone)); ball.location.z = h - head * .5
    return join(name, [needle, ball])


def make_tile(name='sff-tile', w=30, d=13, h=7, tone='stone'):
    """A day as a tile of card: the histogram's brick."""
    return set_mat(rounded_box(name, w, d, h, r=1.1), card(tone))


def make_figure(name='sff-figure', tone='stone', h=58):
    """A person of the crowd (a manager, a trader, a student): a turned figurine, head and body in one piece."""
    k = h / 58
    prof = [(0, 0), (12.5, 0), (13, 1.5), (13, 3.5)] + [(13 - 7.2 * (i / 10) ** .8, 3.5 + 30 * i / 10) for i in range(1, 11)]
    prof += arc(0, 45.5, 9.2, -62, 90, 14)
    return set_mat(lathe(name, [(r * k, z * k) for r, z in prof], verts=64, angle=60), ceramic(tone, mottle=.03))


def make_knob(name='sff-knob', tone='cobalt', r=26, h=13):
    """The slider's thumb (bet size, a mix's weights): a ceramic puck with a dimple."""
    prof = [(0, 0), (r - 2, 0), (r, 2)] + arc(r - 3.2, h - 3.2, 3.2, 0, 90, 6) + [(r * .5, h), (r * .42, h - 1.2), (0, h - 2.2)]
    return set_mat(lathe(name, prof, verts=96, angle=50), ceramic(tone, mottle=.03))


def arrow_outline(length=92, shaft=20, head=52, head_len=38):
    """An arrow pointing +y, centred on its length."""
    y0, y1, yh = -length / 2, length / 2, length / 2 - head_len
    return [(-shaft / 2, y0), (shaft / 2, y0), (shaft / 2, yh), (head / 2, yh), (0, y1), (-head / 2, yh), (-shaft / 2, yh)]


def make_arrow(name='sff-arrow', tone='cobalt', t=7.0, **kw):
    """A push: a chunky arrow cut from card, lying on the page pointing up the page (+y)."""
    return set_mat(prism(name, arrow_outline(**kw), t, bevel=1.1), card(tone))


def make_burst(name='sff-burst', tone='crimson', r=62, points=14, t=6.0):
    """The crash's starburst, cut from card."""
    out = []
    for k in range(points * 2):
        a = math.pi * k / points
        rr = r if k % 2 == 0 else r * .66
        out.append((rr * math.cos(a), rr * math.sin(a)))
    return set_mat(prism(name, out, t, bevel=.9), card(tone))


def make_stamp(name='sff-stamp', w=170, d=72):
    """The fact sheet's rubber stamp: a crimson lacquered mount on its rubber die, a turned handle with a round knob.
    Parts: one mesh, standing on its die; the 2D look prints what it leaves."""
    die = set_mat(rounded_box(name + '-die', w - 4, d - 4, 6, r=.8), rubber())
    mount = set_mat(rounded_box(name + '-mount', w, d, 24, r=3.2, seg=5, z=6), lacquer('burgundy'))
    prof = [(0, 30), (20, 30), (20, 32), (17, 35), (11, 44), (9.5, 58), (10.5, 66)] + arc(0, 92, 27, -74, 90, 22)
    handle = set_mat(lathe(name + '-handle', prof, verts=96, angle=50), lacquer('burgundy'))
    return join(name, [mount, die, handle])


def make_card(name='sff-card', w=560, d=360, t=2.2, tone='slip'):
    """A slip: the formula card, a ledger, the fact sheet. Heavy stock with a soft edge; its print is drawn in 2D."""
    return set_mat(rounded_box(name, w, d, t, r=.7, seg=2), paper(tone, fibres=False))


def s_curve(n=120, x0=-900, x1=900, z0=40, z1=470, k=5.2):
    """The series' mark: one rising S (a logistic) from the floor's level to its plateau."""
    return [(x0 + (x1 - x0) * i / n, z0 + (z1 - z0) / (1 + math.exp(-k * (2 * i / n - 1)))) for i in range(n + 1)]


def make_ribbon(name='sff-ribbon', width=34, thick=9, tone='cobalt'):
    """The sting's S-curve as a real band: a cobalt card ribbon standing on edge above the floor."""
    return set_mat(ribbon(name, s_curve(), width, thick), card(tone, rough=.7))


def make_galton(name='sff-galton', rows=10, pitch=58, row_gap=52, w=640, d=760, t=5):
    """The model as a machine: a Galton board. A card panel pinned at its corners, staggered rows of nails, one ball in at
    the top. Parts: `<name>-board`, `<name>-pegs` (one mesh), `<name>-pins`; the balls are the 2D look's or sff-ball."""
    board = set_mat(rounded_box(name + '-board', w, d, t, r=.8, seg=2), paper('slip', fibres=False))
    pegs = []
    y_top = d / 2 - 120
    for r in range(rows):
        n = r + 3
        for k in range(n):
            p = make_peg(f'{name}-peg'); p.location = ((k - (n - 1) / 2) * pitch, y_top - r * row_gap, t)
            pegs.append(p)
    pg = join(name + '-pegs', pegs)
    pins = []
    for sx in (-1, 1):
        for sy in (-1, 1):
            p = set_mat(lathe(f'{name}-pin', [(0, 0), (7, 0), (8, 1.5), (8, 3)] + arc(0, 3, 8, 0, 90, 8), verts=40), metal('steel', '#B4B5B6', .36))
            p.location = (sx * (w / 2 - 22), sy * (d / 2 - 22), t); pins.append(p)
    pn = join(name + '-pins', pins)
    child(pg, board); child(pn, board)
    return board


# ------------------------------------------- the sunlit alabaster studio -------------------------------------------
# Light from the upper left of the page: az 135 deg from +x (so it travels towards +x, -y), 33 deg above the page
# (a low window sun: a thing's shadow is about one and a half times its height, with a wide soft edge).
SUN_AZ, SUN_EL = 135.0, 33.0


# ---- the desk's things (episode 1 v4): the title's ribbon, the glass lens, the brass rule, the blocks of card ----
def bezier(p0, p1, p2, p3, n):
    out = []
    for i in range(n + 1):
        t = i / n; m = 1 - t
        out.append((m ** 3 * p0[0] + 3 * m * m * t * p1[0] + 3 * m * t * t * p2[0] + t ** 3 * p3[0],
                    m ** 3 * p0[1] + 3 * m * m * t * p1[1] + 3 * m * t * t * p2[1] + t ** 3 * p3[1]))
    return out


def make_swoosh(name='sff-swoosh', ctrl=((-319, -89), (-73, -103), (147, -47), (319, 103)), w0=104, w1=64, twist_at=.72, tone='#0F2F8F', thick=3.0, n=180, cup=.16, roll=.42):
    """A satin ribbon lying on the page along a cubic curve (page units: x right, y up the picture, its middle at the
    origin), w0 wide at its start and w1 at its end. It is cupped across its width (`cup`, a share of the width) and rolls
    a little from side to side along its length (`roll`, radians), so its sheen runs along it as a stripe that wanders;
    at twist_at (0…1 along it) it turns over once, standing on its edge as it does. It rides a few units over the page,
    so it throws a soft shadow."""
    pts = bezier(*ctrl, n)
    me = bpy.data.meshes.new(name); bm = bmesh.new(); rings = []
    K = 9                                            # points across the band
    for i, (x, y) in enumerate(pts):
        u = i / n
        a, b = pts[max(0, i - 1)], pts[min(n, i + 1)]
        t = Vector((b[0] - a[0], b[1] - a[1], 0)).normalized(); nrm = Vector((-t.y, t.x, 0))
        phi = roll * math.sin(u * math.pi * 2.6 + .6)
        if twist_at is not None:
            d = (u - twist_at) / .3
            phi += math.pi * (0.0 if d <= -1 else 1.0 if d >= 1 else .5 + .5 * math.sin(d * math.pi / 2))
        w = w0 + (w1 - w0) * u
        cross = nrm * math.cos(phi) + Vector((0, 0, 1)) * math.sin(phi)
        up = t.cross(cross)
        c = Vector((x, y, abs(math.sin(phi)) * w / 2 + 9 + 6 * math.sin(u * math.pi * 3)))
        top, bot = [], []
        for j in range(K):
            s = j / (K - 1) * 2 - 1                  # −1 … 1 across
            # (the cup flattens while the band stands on edge, or its two sides would cross in the turn)
            p = c + cross * (s * w / 2) + up * (cup * (1 - abs(math.sin(phi))) ** 2 * w * (s * s - .5))
            top.append(bm.verts.new(p + up * (thick / 2))); bot.append(bm.verts.new(p - up * (thick / 2)))
        rings.append(top + bot[::-1])
    R = 2 * K
    for a, b in zip(rings, rings[1:]):
        for k in range(R):
            bm.faces.new((a[k], a[(k + 1) % R], b[(k + 1) % R], b[k]))
    bm.faces.new(rings[0][::-1]); bm.faces.new(rings[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me); bm.free()
    return set_mat(smooth(_link(name, me), 60), satin(tone))


def make_lens(name='sff-lens', r=200, h=22, dome=9):
    """A thick glass lens lying on the page: a disc of radius r with a bevelled rim and a shallow dome on top."""
    prof = [(0, 0), (r - 2, 0), (r, 2), (r, h - 5), (r - 5, h)]
    for k in range(1, 13):                       # the dome, from the rim's shoulder in to the axis
        f = k / 12; rr = (r - 5) * (1 - f)
        prof.append((rr, h + dome * (1 - (rr / (r - 5)) ** 2)))
    o = lathe(name, prof, verts=160, angle=30)
    o['glass'] = 1
    return set_mat(o, glass())


def make_rule(name='sff-rule', w=1100, d=300, h=12, zero=-60, unit=94):
    """The desk's brass rule: a bar w by d, its scale cut into it along the far edge (+y): a tick every tenth of a unit
    (`unit` page units a percent), longer at the halves, longest at the wholes; `zero` is where 0 lies from its middle.
    The numbers are set in the 2D look, so they stay sharp."""
    o = rounded_box(name, w, d, h, r=2.2, seg=3)
    me = bpy.data.meshes.new(name + '-ticks'); bm = bmesh.new()
    k0 = math.ceil((-w / 2 + 8 - zero) / unit * 10); k1 = math.floor((w / 2 - 8 - zero) / unit * 10)
    for k in range(k0, k1 + 1):
        big, mid = k % 10 == 0, k % 5 == 0
        ln, wd = (74, 4.6) if big else (54, 3.6) if mid else (34, 2.6)
        r = bmesh.ops.create_cube(bm, size=1)
        bmesh.ops.scale(bm, verts=r['verts'], vec=(wd, ln, 7.0))
        bmesh.ops.translate(bm, verts=r['verts'], vec=(zero + k * unit / 10, d / 2 - 3 - ln / 2, h))
    bm.to_mesh(me); bm.free()
    cut = _link(name + '-ticks', me)
    mod = o.modifiers.new('ticks', 'BOOLEAN'); mod.operation = 'DIFFERENCE'; mod.object = cut; mod.solver = 'EXACT'
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.modifier_apply(modifier='ticks')
    bpy.data.objects.remove(cut, do_unlink=True)
    return set_mat(smooth(o, 35), brass())


def make_block(name='sff-block', w=170, length=220, up=True, tone='#B9A888', t=46, tip=46):
    """A block of thick card lying on the page, pointed at one end like an arrow's head: the episode 2 teaser's +50%
    (pointing up the picture) and −50% (pointing down). Its middle is at the origin."""
    L = length
    outline = [(-w / 2, -L / 2), (w / 2, -L / 2), (w / 2, L / 2 - tip), (0, L / 2), (-w / 2, L / 2 - tip)] if up else \
              [(-w / 2, L / 2), (-w / 2, -L / 2 + tip), (0, -L / 2), (w / 2, -L / 2 + tip), (w / 2, L / 2)]
    # a broad flat chamfer round the top: each side of it takes the light differently, so the block reads as a solid
    o = prism(name, outline, t, bevel=17, seg=1)
    o.data.set_sharp_from_angle(angle=math.radians(12))
    return set_mat(o, card(tone, rough=.7))


# ------------------------------------------------- the studio -------------------------------------------------
def sun_dir(az=SUN_AZ, el=SUN_EL):
    """The direction the sun's light travels."""
    a, e = math.radians(az), math.radians(el)
    return Vector((-math.cos(a) * math.cos(e), -math.sin(a) * math.cos(e), -math.sin(e)))


def clear_studio():
    for o in [o for o in bpy.context.scene.objects if o.get('studio')]:
        bpy.data.objects.remove(o, do_unlink=True)


def studio(sun=2.95, sky=.43, soft=9.0, softbox=1.0, page=True, page_size=(1920, 1080), desk=False, gobo=None, page_tone='paper', az=SUN_AZ, el=SUN_EL):
    """Sunlit alabaster: a warm window sun from the upper left, a bright room as the sky (so shade stays light and warm
    grey, never black), the alabaster page on z = 0 and, with `desk`, the travertine desk under it. `gobo` (0–1) lays the
    window's soft diagonal shade across the page's far corner, as in the references. Calibrated so that the lit page
    reads as the 2D look's paper (#F3EFE6) under the Standard view."""
    scene = bpy.context.scene
    clear_studio()
    made = []
    if page:
        bpy.ops.mesh.primitive_plane_add(size=1, location=(0, 0, 0))
        pg = bpy.context.active_object; pg.name = 'studio-page'; pg.scale = (page_size[0], page_size[1], 1)
        pg.data.materials.append(paper(page_tone, name=f'sff-page-{page_tone}')); made.append(pg)
    if desk:
        bpy.ops.mesh.primitive_plane_add(size=1, location=(0, 0, -3))
        dk = bpy.context.active_object; dk.name = 'studio-desk'; dk.scale = (9000, 7000, 1)
        dk.data.materials.append(travertine()); made.append(dk)
    data = bpy.data.lights.new('studio-sun', 'SUN'); data.energy = sun; data.color = lin('#FFFDF9')[:3]; data.angle = math.radians(soft)
    so = bpy.data.objects.new('studio-sun', data); scene.collection.objects.link(so)
    so.rotation_euler = sun_dir(az, el).to_track_quat('-Z', 'Y').to_euler(); made.append(so)
    if softbox:
        # what glaze and metal reflect (never seen by the camera, no light on matte things): the bright opening the sun
        # comes through, and a ceiling panel whose edge crosses straight overhead, so a face lying flat has a gradient
        d = -sun_dir(az, el)
        for name, loc, size, strength, face in (('studio-opening', d * 5200, 3400, 2.6 * softbox, d), ('studio-ceiling', Vector((-1500, 1500, 5200)), 5200, .82 * softbox, Vector((0, 0, 1)))):
            bpy.ops.mesh.primitive_plane_add(size=size, location=loc)
            pn = bpy.context.active_object; pn.name = name
            pn.rotation_euler = (-face).to_track_quat('Z', 'Y').to_euler()
            pm = bpy.data.materials.new(name); pm.use_nodes = True; pnt = pm.node_tree; pnt.nodes.clear()
            em = pnt.nodes.new('ShaderNodeEmission'); em.inputs['Strength'].default_value = strength; em.inputs['Color'].default_value = (1, .99, .97, 1)
            out = pnt.nodes.new('ShaderNodeOutputMaterial'); pnt.links.new(em.outputs[0], out.inputs['Surface'])
            pn.data.materials.append(pm)
            pn.visible_camera = False; pn.visible_diffuse = False; pn.visible_shadow = False; pn.visible_transmission = False
            made.append(pn)
    if gobo:
        # the window's edge: a large card far up the light's path, shading the page's far right corner with a wide soft edge
        d = -sun_dir(az, el)
        bpy.ops.mesh.primitive_plane_add(size=1)
        gb = bpy.context.active_object; gb.name = 'studio-gobo'
        along = Vector((math.cos(math.radians(az - 90)), math.sin(math.radians(az - 90)), 0))   # across the light, on the page
        edge = Vector((page_size[0] * (.5 - gobo * .5), page_size[1] * .5, 0))
        gb.location = edge + d * 2600 + along * 3000
        gb.scale = (6000, 6000, 1)
        gb.rotation_euler = d.to_track_quat('Z', 'Y').to_euler()
        gb.visible_camera = False; gb.visible_diffuse = False; gb.visible_glossy = False
        m = bpy.data.materials.new('studio-gobo'); m.use_nodes = True; gb.data.materials.append(m); made.append(gb)
    w = scene.world or bpy.data.worlds.new('sff-world'); scene.world = w
    w.use_nodes = True
    nt = w.node_tree
    bg = next(n for n in nt.nodes if n.type == 'BACKGROUND')
    bg.inputs['Color'].default_value = lin('#EFF1F5'); bg.inputs['Strength'].default_value = sky
    # brighter towards the light, dimmer away from it (a room with one tall opening), the same light overall
    geo = nt.nodes.new('ShaderNodeNewGeometry'); dot = nt.nodes.new('ShaderNodeVectorMath'); dot.operation = 'DOT_PRODUCT'
    dot.inputs[1].default_value = tuple(-sun_dir(az, el))
    nt.links.new(geo.outputs['Incoming'], dot.inputs[0])
    ramp = nt.nodes.new('ShaderNodeMapRange'); ramp.inputs['From Min'].default_value = -1; ramp.inputs['From Max'].default_value = 1
    ramp.inputs['To Min'].default_value = 1.75; ramp.inputs['To Max'].default_value = .42
    nt.links.new(dot.outputs['Value'], ramp.inputs['Value'])
    mul = nt.nodes.new('ShaderNodeMath'); mul.operation = 'MULTIPLY'; mul.inputs[1].default_value = sky
    nt.links.new(ramp.outputs['Result'], mul.inputs[0]); nt.links.new(mul.outputs['Value'], bg.inputs['Strength'])
    for o in made:
        o['studio'] = 1
    return made


def render_setup(samples=96, w=1920, h=1080, transparent=False, view='Standard', exposure=0.0):
    scene = bpy.context.scene
    scene.render.engine = 'CYCLES'
    prefs = bpy.context.preferences.addons['cycles'].preferences
    prefs.compute_device_type = 'METAL'; prefs.get_devices()
    for dev in prefs.devices:
        dev.use = dev.type != 'CPU'
    scene.cycles.device = 'GPU'
    scene.cycles.samples = samples; scene.cycles.use_adaptive_sampling = True; scene.cycles.adaptive_threshold = .01
    scene.cycles.use_denoising = True
    scene.render.film_transparent = transparent
    scene.view_settings.view_transform = view; scene.view_settings.look = 'None'; scene.view_settings.exposure = exposure
    scene.render.image_settings.file_format = 'PNG'; scene.render.image_settings.color_mode = 'RGBA' if transparent else 'RGB'
    scene.render.resolution_x, scene.render.resolution_y = w, h; scene.render.resolution_percentage = 100


def camera(name='camera'):
    scene = bpy.context.scene
    cam = bpy.data.objects.get(name)
    if cam is None:
        cam = bpy.data.objects.new(name, bpy.data.cameras.new(name)); scene.collection.objects.link(cam)
    cam['studio'] = 1
    scene.camera = cam
    return cam


def page_camera(centre=(0, 0), width=1920, pitch=90.0, dist=4000, name='camera'):
    """An orthographic camera on the page: straight down (pitch 90: the page's x is the picture's x, its +y the picture's
    up) or leaning back (pitch < 90, looking up the page: standing things show their height)."""
    cam = camera(name)
    cam.data.type = 'ORTHO'; cam.data.ortho_scale = width
    p = math.radians(pitch)
    look = Vector((0, math.cos(p), -math.sin(p)))
    cam.location = Vector((centre[0], centre[1], 0)) - look * dist
    cam.rotation_euler = look.to_track_quat('-Z', 'Y').to_euler()
    cam.data.clip_start = 10; cam.data.clip_end = dist * 3
    return cam


def lens_camera(eye, target, fov=24, name='camera', fstop=None):
    """A lens camera for hero shots (the sting, a desk shot), with depth of field when `fstop` is given."""
    cam = camera(name)
    cam.data.type = 'PERSP'; cam.data.sensor_fit = 'HORIZONTAL'; cam.data.angle = math.radians(fov)
    cam.location = Vector(eye)
    cam.rotation_euler = (Vector(target) - Vector(eye)).to_track_quat('-Z', 'Y').to_euler()
    cam.data.clip_start = 5; cam.data.clip_end = 60000
    if fstop:
        cam.data.dof.use_dof = True; cam.data.dof.focus_distance = (Vector(target) - Vector(eye)).length; cam.data.dof.aperture_fstop = fstop
        cam.data.sensor_width = 36
    return cam
