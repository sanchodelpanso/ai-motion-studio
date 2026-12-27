# Moscow 1941: the war table's painted miniatures. x right, -y to the camera, z up; 1 unit = 1 km of the map.
import bpy, bmesh, math
from mathutils import Matrix, Vector
MATS = {}
def lin(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]; return [x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c] + [1]
def mat(name, hexcol, rough=.62):
    m = bpy.data.materials.get(name)
    if not m:
        m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = lin(hexcol); b.inputs['Roughness'].default_value = rough; m.diffuse_color = lin(hexcol)
    return m
class Model:
    """Collects bevelled pieces per (object name, material) and joins them at the end."""
    def __init__(s): s.b = {}
    def add(s, bm, m, name='body', at=(0, 0, 0), rz=0, rx=0, ry=0, smooth=True):
        bm.transform(Matrix.Translation(at) @ Matrix.Rotation(rz, 4, 'Z') @ Matrix.Rotation(ry, 4, 'Y') @ Matrix.Rotation(rx, 4, 'X')); me = bpy.data.meshes.new('p'); bm.normal_update(); bm.to_mesh(me); bm.free()
        for f in me.polygons: f.use_smooth = smooth
        s.b.setdefault(name, []).append((me, m))
    def box(s, w, d, h, m, at=(0, 0, 0), bev=.8, taper=1, taperd=None, **k):
        bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
        for v in bm.verts:
            f = taper if v.co.z > 0 else 1; g = (taper if taperd is None else taperd) if v.co.z > 0 else 1; v.co = Vector((v.co.x * w * f, v.co.y * d * g, (v.co.z + .5) * h))
        if bev: bmesh.ops.bevel(bm, geom=bm.edges[:], offset=min(bev, w * .3, d * .3, h * .3), segments=2, affect='EDGES', profile=.6)
        s.add(bm, m, at=at, smooth=False, **k)
    def cyl(s, r, h, m, at=(0, 0, 0), r2=None, n=24, bev=.5, **k):
        bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=n, radius1=r, radius2=r if r2 is None else r2, depth=h); bmesh.ops.translate(bm, verts=bm.verts, vec=(0, 0, h / 2))
        if bev and (r2 is None or r2 > bev * 2): bmesh.ops.bevel(bm, geom=[e for e in bm.edges if any(len(f.verts) > 4 for f in e.link_faces)], offset=min(bev, r * .3, h * .3), segments=2, affect='EDGES')
        s.add(bm, m, at=at, **k)
    def lathe(s, prof, m, at=(0, 0, 0), n=28, rib=0, ribs=8, twist=0, **k):
        bm = bmesh.new(); H = max(p[1] for p in prof) or 1; rings = []
        for r, z in prof: rings.append([bm.verts.new(((r * (1 + rib * math.cos(ribs * (a := 2 * math.pi * i / n) + twist * z / H))) * math.cos(a), (r * (1 + rib * math.cos(ribs * a + twist * z / H))) * math.sin(a), z)) for i in range(n)])
        for A, B in zip(rings, rings[1:]):
            for i in range(n): bm.faces.new((A[i], A[(i + 1) % n], B[(i + 1) % n], B[i]))
        bm.faces.new(rings[-1]); bm.faces.new(rings[0][::-1]); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=.001); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); s.add(bm, m, at=at, **k)
    def prism(s, pts, d, m, at=(0, 0, 0), bev=.6, **k):
        """pts in x, z; depth along y, centred."""
        bm = bmesh.new(); A = [bm.verts.new((x, -d / 2, z)) for x, z in pts]; B = [bm.verts.new((x, d / 2, z)) for x, z in pts]; n = len(pts); bm.faces.new(A); bm.faces.new(B[::-1])
        for i in range(n): bm.faces.new((A[i], B[i], B[(i + 1) % n], A[(i + 1) % n]))
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        if bev: bmesh.ops.bevel(bm, geom=bm.edges[:], offset=bev, segments=2, affect='EDGES')
        s.add(bm, m, at=at, smooth=False, **k)
    def hip(s, w, d, h, m, at=(0, 0, 0), over=1.2, **k):
        bm = bmesh.new(); w2, d2 = w / 2 + over, d / 2 + over; r = max(0, w2 - d2); V = [bm.verts.new(p) for p in ((-w2, -d2, 0), (w2, -d2, 0), (w2, d2, 0), (-w2, d2, 0), (-r, 0, h), (r + .01, 0, h))]
        for f in ((0, 1, 5, 4), (1, 2, 5), (2, 3, 4, 5), (3, 0, 4), (3, 2, 1, 0)): bm.faces.new([V[i] for i in f])
        s.add(bm, m, at=at, smooth=False, **k)
    def done(s):
        out = []
        for name, parts in s.b.items():
            obs = []
            for me, m in parts:
                me.materials.clear(); me.materials.append(m); o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); obs.append(o)
            bpy.ops.object.select_all(action='DESELECT')
            for o in obs: o.select_set(True)
            bpy.context.view_layer.objects.active = obs[0]
            if len(obs) > 1: bpy.ops.object.join()
            obs[0].name = name; out.append(obs[0])
        return out
def windows(M, w, h, at, m, cols, rows, size=(2, 2.8), skip=0.25, seed=1, frame=None, name='lights', face='front', d=0):
    import random
    R = random.Random(seed)
    for c in range(cols):
        for r in range(rows):
            x = (c + .5) / cols * w - w / 2; z = at[2] + (r + .6) / (rows + .2) * h
            lit = R.random() > skip
            M.box(size[0], .5, size[1], m if lit else frame, at=(at[0] + x, at[1] - .12, z - size[1] / 2), bev=0, name=name if lit else 'body')
