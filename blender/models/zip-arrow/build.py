"""The note's twisted paper arrow (how-zip-works, scenes the-note and reading-it-back; creator's comment 57 and its
picture). A strip of orange paper with real thickness, standing off the mat in an arch from the ←13,5 tile back to
"to", turning over near the top as the picture's does (its outer edge one unbroken curve, the strip standing on edge
for a moment, the lighter face up after the turn), ending in a plain flat triangle head with its tip on the mat.

Units are the page's (the look's 1600 × 900 drawing), origin at the arrow's source (x1, y) on the mat:
  Blender X = page x - x1,  Blender -Y = page y - y,  Blender Z = height off the mat.
glTF's +Y up turns that into the stage's own frame (x, up, z = page y), so the look places it with pdAt(c, x1, y).
Every vertex carries how far along the arrow it is in uv.x (0 at the source, 1 the head), for laying it out.

  /Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup --python blender/models/zip-arrow/build.py -- <out.glb> [preview-dir]
"""
import math
import os
import sys

import bmesh
import bpy
from mathutils import Vector

ARGS = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
OUT = ARGS[0] if ARGS else os.path.join(os.path.dirname(os.path.abspath(__file__)), 'zip-arrow.glb')
PREV = ARGS[1] if len(ARGS) > 1 else None

# the call in m04/m05: zmArrowStrip(c, nx, U0.cx + 70, top + 2, top - 88, 150, { W: 44 }) → span -822, drop -90
D, DY, RISE, W, H = -822.0, -90.0, 150.0, 44.0, 110.0
TH = 2.2                      # the paper's thickness
TURN_AT, TURN_LEN = .56, .3  # where along it the strip turns over, and over how much of it
N = 240

BH, TE = RISE * 1.33, math.pi * .9
CE, SE, SX = 1 - math.cos(TE), math.sin(TE), (-1 if D < 0 else 1)
LEAN = BH * .08


def page(th):
    f = th / TE
    return (D * (1 - math.cos(th)) / CE - SX * LEAN * math.sin(th), DY * f - BH * (math.sin(th) - f * SE))


def lift(t):
    return 3 + H * math.sin(math.pi * t * .9) ** .85


def turn(t):
    x = min(1.0, max(0.0, (t - (TURN_AT - TURN_LEN / 2)) / TURN_LEN))
    return math.pi * x * x * (3 - 2 * x)


def at(t):
    px, py = page(TE * t)
    return Vector((px, -py, lift(t)))


UP = Vector((0, 0, 1))
C = [at(i / N) for i in range(N + 1)]
MID = (C[0] + C[-1]) / 2


def frame(i):
    T = (C[min(N, i + 1)] - C[max(0, i - 1)]).normalized()
    Nv = T.cross(UP).normalized()
    if Nv.dot(MID - C[i]) < 0:
        Nv = -Nv
    return T, Nv


# ── the strip: per section the edge E it turns about (the arch line itself, one unbroken curve) and its free edge F ──
# It turns a real half turn about that edge: before the turn it lies inside the line with its deep face up, then stands on
# edge for a moment (shaded as it faces away from the light) and lies down outside the line with its light face up.
UPSIGN = None
rows = []
for i in range(N + 1):
    t = i / N
    T, Nv = frame(i)
    f = turn(t)
    # (the line it turns about drifts slowly across the strip's width over most of the arch: the strip starts and ends
    # centred on the path, no step where it turns)
    x = min(1.0, max(0.0, (t - .28) / .68))
    E = C[i] + Nv * W * (-.5 + x * x * (3 - 2 * x))
    A = Nv * math.cos(f) + UP * math.sin(f)
    F = E + A * W
    if UPSIGN is None:
        UPSIGN = 1 if A.cross(T).dot(UP) > 0 else -1
    n_up = A.cross(T).normalized() * UPSIGN   # the deep face's side, all along (down once it has turned over)
    rows.append((t, T, E, F, n_up, f))

bm = bmesh.new()
uv = bm.loops.layers.uv.new('UVMap')
mats = {'deep': 0, 'light': 1, 'edge': 2}


def quad(ps, ts, want, mat):
    vs = [bm.verts.new(p) for p in ps]
    fc = bm.faces.new(vs)
    fc.normal_update()
    if fc.normal.dot(want) < 0:
        fc.normal_flip()
    fc.material_index = mat
    fc.smooth = True
    by = {v: tt for v, tt in zip(vs, ts)}
    for lp in fc.loops:
        lp[uv].uv = (by[lp.vert], 0.0)
    return fc


def layer(get, want_of, mat_of):
    """one long face of the strip as its own vertex row (so its normals smooth along it, never round a corner)"""
    prev = None
    for k, (t, T, E, F, n, f) in enumerate(rows):
        a, b = get(E, F, n)
        if prev is not None:
            pa, pb, pt = prev
            quad([pa, a, b, pb], [pt, t, t, pt], want_of(k), mat_of(t))
        prev = (a, b, t)


face_side = lambda t: 'deep'
other_side = lambda t: 'light'
layer(lambda E, F, n: (E, F), lambda k: rows[k][4], lambda t: mats[face_side(t)])
layer(lambda E, F, n: (E - n * TH, F - n * TH), lambda k: -rows[k][4], lambda t: mats[other_side(t)])
layer(lambda E, F, n: (E, E - n * TH), lambda k: -(rows[k][3] - rows[k][2]).normalized(), lambda t: mats['edge'])
layer(lambda E, F, n: (F, F - n * TH), lambda k: (rows[k][3] - rows[k][2]).normalized(), lambda t: mats['edge'])

# ── the head: a flat triangle of the same paper, centred on the strip's end, its tip down on the mat ──
t, T, E, F, n, f = rows[-1]
mid = (E + F) / 2
side = (F - E).normalized()
flat = Vector((T.x, T.y, 0)).normalized()
HW, HL = W * 1.3, W * 2.4
bA, bB = mid + side * HW, mid - side * HW
tip = mid + flat * HL
tip.z = 1.5
top_n = (bB - bA).cross(tip - bA).normalized()
if top_n.z < 0:
    top_n = -top_n
tri_top = [bA, bB, tip]
tri_bot = [p - top_n * TH for p in tri_top]
for ps, want, m in ((tri_top, top_n, 'light'), (tri_bot, -top_n, 'deep')):
    vs = [bm.verts.new(p) for p in ps]
    fc = bm.faces.new(vs)
    fc.normal_update()
    if fc.normal.dot(want) < 0:
        fc.normal_flip()
    fc.material_index = mats[m]
    for lp in fc.loops:
        lp[uv].uv = (1.0, 0.0)
for a, b in ((0, 1), (1, 2), (2, 0)):
    p, q = tri_top[a], tri_top[b]
    out_n = ((p + q) / 2 - sum(tri_top, Vector()) / 3).normalized()
    quad([p, q, tri_bot[b], tri_bot[a]], [1, 1, 1, 1], out_n, mats['edge'])

# ── what casts its shadow: the same strip lying flat along the path, and the head (the look draws it never, only its
# shadow): one even soft band on the mat, as under the picture's arrow, not one squeezed where the strip stands on edge ──
sb = bmesh.new()
suv = sb.loops.layers.uv.new('UVMap')
prev = None
for i in range(N + 1):
    t = i / N
    T, Nv = frame(i)
    a, b = C[i] - Nv * (W / 2), C[i] + Nv * (W / 2)
    a = sb.verts.new(a)
    b = sb.verts.new(b)
    if prev:
        fc = sb.faces.new([prev[0], a, b, prev[1]])
        for lp, tt in zip(fc.loops, [prev[2], t, t, prev[2]]):
            lp[suv].uv = (tt, 0.0)
    prev = (a, b, t)
fc = sb.faces.new([sb.verts.new(p) for p in tri_top])
for lp in fc.loops:
    lp[suv].uv = (1.0, 0.0)

bpy.ops.wm.read_factory_settings(use_empty=True)
me = bpy.data.meshes.new('zip-arrow')
bm.to_mesh(me)
bm.free()
ob = bpy.data.objects.new('zip-arrow', me)
bpy.context.scene.collection.objects.link(ob)
sme = bpy.data.meshes.new('zip-arrow-shadow')
sb.to_mesh(sme)
sb.free()
sob = bpy.data.objects.new('zip-arrow-shadow', sme)
sme.materials.append(bpy.data.materials.new('shadow'))
bpy.context.scene.collection.objects.link(sob)
for name, col in (('deep', '#B4582C'), ('light', '#E8975F'), ('edge', '#F2C49A')):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    bsdf = m.node_tree.nodes.get('Principled BSDF')
    h = col.lstrip('#')
    rgb = [(int(h[i:i + 2], 16) / 255) ** 2.2 for i in (0, 2, 4)]
    bsdf.inputs['Base Color'].default_value = (*rgb, 1)
    bsdf.inputs['Roughness'].default_value = .85
    me.materials.append(m)

os.makedirs(os.path.dirname(os.path.abspath(OUT)), exist_ok=True)
bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', export_yup=True, export_texcoords=True, export_normals=True, export_materials='EXPORT')
print('wrote', OUT, len(me.vertices), 'verts')

if PREV:
    # two Cycles stills to judge the shape: as the stage sees it (from above) and from the side, on a dark mat
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    sob.visible_camera = False
    sc.cycles.samples = 48
    sc.render.resolution_x, sc.render.resolution_y = 1200, 600
    bpy.ops.mesh.primitive_plane_add(size=4000, location=(D / 2, 0, 0))
    mat = bpy.data.materials.new('mat')
    mat.use_nodes = True
    mat.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (.025, .035, .045, 1)
    bpy.context.object.data.materials.append(mat)
    sun = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN'))
    sun.data.energy = 3.2
    sun.data.angle = .25
    sun.rotation_euler = (math.radians(35), math.radians(-25), math.radians(20))
    sc.collection.objects.link(sun)
    sc.world = bpy.data.worlds.new('w')
    sc.world.use_nodes = True
    sc.world.node_tree.nodes['Background'].inputs['Strength'].default_value = .6
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam'))
    sc.collection.objects.link(cam)
    sc.camera = cam
    centre = Vector((D / 2, 60, 40))
    for name, loc in (('top', centre + Vector((0, 0, 1500))), ('side', centre + Vector((250, -1100, 650)))):
        cam.location = loc
        cam.rotation_euler = (centre - loc).to_track_quat('-Z', 'Y').to_euler()
        cam.data.lens = 50
        cam.data.clip_end = 20000
        sc.render.filepath = os.path.join(PREV, f'zip-arrow-{name}.png')
        bpy.ops.render.render(write_still=True)
