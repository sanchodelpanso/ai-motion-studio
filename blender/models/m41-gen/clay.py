"""A generated model (two million faces, baked texture) made into a light matte-clay one for the map: one welded skin, reduced, every face given
the nearest colour of a short palette by the generator's own texture. Front = +x, base at z 0, centred.
  Blender -b --factory-startup -P clay.py -- <kremlin|tank|train>  → scenes/models/m41p-<name>-<stamp>.glb, latest.json, <name>-clay.png"""
import bpy, sys, os, json, math, time, colorsys, numpy as np
from mathutils import Matrix, Vector
from mathutils.kdtree import KDTree
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(os.path.join(HERE, '../../..')); N = sys.argv[sys.argv.index('--') + 1]
lin = lambda h: tuple((c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4) for c in (int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)))
bpy.ops.wm.read_factory_settings(use_empty=True)
def mat(name, hexc, rough=.85, metal=0):
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (*lin(hexc), 1); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal; return m
def bring(path):
    was = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=path); ms = [o for o in bpy.data.objects if o not in was and o.type == 'MESH']; bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in ms]; bpy.context.view_layer.objects.active = ms[0]
    if len(ms) > 1: bpy.ops.object.join()
    o = bpy.context.view_layer.objects.active; mw = o.matrix_world.copy(); o.parent = None; o.matrix_world = mw; bpy.ops.object.transform_apply(location=True, rotation=True, scale=True); return o
def co(me): v = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', v); return v.reshape(-1, 3)
def place(o, yaw, length):
    o.data.transform(Matrix.Rotation(yaw, 4, 'Z')); v = co(o.data); a, b = v.min(0), v.max(0); k = length / (b[0] - a[0]); o.data.transform(Matrix.Scale(k, 4) @ Matrix.Translation((-(a[0] + b[0]) / 2, -(a[1] + b[1]) / 2, -a[2]))); print('SIZE', ((b - a) * k).round(1)); return o
def skin(o, voxel, faces):
    lo = o.copy(); lo.data = o.data.copy(); bpy.context.scene.collection.objects.link(lo); bpy.ops.object.select_all(action='DESELECT'); lo.select_set(True); bpy.context.view_layer.objects.active = lo
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.remove_doubles(threshold=1e-4); bpy.ops.object.mode_set(mode='OBJECT')
    m = lo.modifiers.new('r', 'REMESH'); m.mode = 'VOXEL'; m.voxel_size = voxel; bpy.ops.object.modifier_apply(modifier='r'); m = lo.modifiers.new('d', 'DECIMATE'); m.ratio = min(1, faces / (2 * len(lo.data.polygons))); bpy.ops.object.modifier_apply(modifier='d')
    bpy.ops.object.shade_smooth(); lo.data.set_sharp_from_angle(angle=math.radians(32)); lo.data.materials.clear(); print('FACES', len(lo.data.polygons)); return lo
def colours(hi):                                                # the texture's colour at a sample of the full mesh's faces
    me = hi.data; nt = me.materials[0].node_tree; img = max((n.image for n in nt.nodes if n.type == 'TEX_IMAGE' and n.image and n.image.colorspace_settings.name == 'sRGB'), key=lambda i: i.size[0]); W, H = img.size; px = np.empty(W * H * 4, np.float32); img.pixels.foreach_get(px); px = px.reshape(H, W, 4)
    n = len(me.polygons); ls = np.empty(n, np.int32); me.polygons.foreach_get('loop_start', ls); uv = np.empty(len(me.loops) * 2, np.float32); me.uv_layers[0].data.foreach_get('uv', uv); uv = uv.reshape(-1, 2); c = np.empty(n * 3, np.float32); me.polygons.foreach_get('center', c); c = c.reshape(-1, 3)
    s = np.arange(0, n, max(1, n // 400000)); q = (uv[ls[s]] + uv[ls[s] + 1] + uv[ls[s] + 2]) / 3; rgb = px[np.clip((q[:, 1] * H).astype(int), 0, H - 1), np.clip((q[:, 0] * W).astype(int), 0, W - 1), :3]; t = KDTree(len(s))
    for i, p in enumerate(c[s]): t.insert(p, i)
    t.balance(); return t, rgb
def classify(lo, hi, rule, mats):
    t, rgb = colours(hi); lo.data.materials.clear(); [lo.data.materials.append(m) for m in mats]; me = lo.data; n = len(me.polygons); k = np.empty(n, np.int32)
    for i, p in enumerate(me.polygons): k[i] = rule(np.median([rgb[j] for _, j, _ in t.find_n(p.center, 5)], axis=0), p)
    nb = {}                                                     # a face alone among another colour takes its neighbours'
    for e, p in ((e, p.index) for p in me.polygons for e in p.edge_keys): nb.setdefault(e, []).append(p)
    for _ in range(3):
        votes = [[] for _ in range(n)]
        for a in nb.values():
            if len(a) == 2: votes[a[0]].append(k[a[1]]); votes[a[1]].append(k[a[0]])
        k = np.array([max(set(v), key=v.count) if v and v.count(max(set(v), key=v.count)) >= 2 and max(set(v), key=v.count) != k[i] and v.count(k[i]) == 0 else k[i] for i, v in enumerate(votes)], np.int32)
    me.polygons.foreach_set('material_index', k); me.update(); print('SHARES', np.bincount(k, minlength=len(mats)) / n)
hsv = lambda c: colorsys.rgb_to_hsv(*[float(x) for x in c])
if N == 'kremlin':
    hi = place(bring(os.path.join(HERE, 'kremlin-raw.glb')), math.pi / 2, 150); lo = skin(hi, .42, 46000); lo.name = 'kremlin'
    def rule(c, p):
        h, s, v = hsv(c)
        if .19 < h < .6 and s > .045: return 1
        if s < .26 and v > .5: return 2
        if v < .28: return 3
        return 0
    classify(lo, hi, rule, [mat('kred', '#B5493B'), mat('kgreen', '#76997F'), mat('ktrim', '#EFE9DC'), mat('kdark', '#5B4339')]); bpy.data.objects.remove(hi); out = [lo]
if N == 'tank':
    hi = place(bring(os.path.join(HERE, 'tank-raw.glb')), -math.pi / 2, 64); lo = skin(hi, .3, 11000); bpy.data.objects.remove(hi); lo.name = 'body'; lo.data.materials.append(mat('clay', '#938A7B')); zt = float(os.environ.get('ZT', 21.5))
    v = co(lo.data)
    for z in range(8, 34, 1):
        q = v[(abs(v[:, 2] - z) < .5) & (v[:, 0] < 20)]; print('SLICE', z, (q.max(0) - q.min(0)).round(1)[:2] if len(q) else '')
    tu = lo.copy(); tu.data = lo.data.copy(); tu.name = 'turret'; bpy.context.scene.collection.objects.link(tu)
    for o, inner in ((lo, False), (tu, True)):
        bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.bisect(plane_co=(0, 0, zt), plane_no=(0, 0, 1), clear_inner=inner, clear_outer=not inner, use_fill=True); bpy.ops.object.mode_set(mode='OBJECT')
    v = co(tu.data); hull = v[v[:, 2] < zt + 1]; cx = float((hull[:, 0].min() + hull[:, 0].max()) / 2); tu.data.transform(Matrix.Translation((-cx, 0, 0))); tu.location.x = cx; print('RING', cx); out = [lo, tu]
if N == 'train':
    I = os.path.join(ROOT, 'interior/models'); out = []
    for nm, L, x, f, vx in (('engine', 42, 46, 5200, .3), ('tender', 24, 11.5, 1500, .3)):
        hi = place(bring(f'{I}/gen-{nm}/model.glb'), 0, L); lo = skin(hi, vx, f); bpy.data.objects.remove(hi); lo.name = nm; lo.data.transform(Matrix.Translation((x, 0, 0))); lo.data.materials.append(mat('loco' if nm == 'engine' else 'tender', '#5A5955' if nm == 'engine' else '#6B675F')); out.append(lo)
    glb = os.path.join(ROOT, json.load(open(os.path.join(ROOT, 'sculta/models/m41p-wagon/latest.json')))['glb'].lstrip('/'))
    for k, x in enumerate((-17, -48)):
        was = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=glb)
        for o in [o for o in bpy.data.objects if o not in was and o.type == 'MESH']:
            mw = o.matrix_world.copy(); o.parent = None; o.matrix_world = Matrix.Translation((x, 0, 0)) @ mw; o.name = f'w{k}-{o.name}'; out.append(o)
            if k and o.data.materials and o.data.materials[0].name.startswith('wagon') and 'roof' not in o.data.materials[0].name: o.data.materials[0] = mat('wagon2', '#8F8672')
    bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in out]; bpy.context.view_layer.objects.active = out[0]; bpy.ops.object.join(); o = out[0]; o.name = 'train'; bpy.ops.object.transform_apply(location=True, rotation=True, scale=True); v = co(o.data); print('TRAIN', v.min(0), v.max(0)); out = [o]
st = hex(int(time.time()))[2:]; f = f'scenes/models/m41p-{N}-{st}.glb'; bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in out]; bpy.ops.export_scene.gltf(filepath=os.path.join(ROOT, f), export_format='GLB', use_selection=True, export_yup=True, export_apply=True)
for q in os.listdir(os.path.join(ROOT, 'scenes/models')):
    if q.startswith(f'm41p-{N}-') and st not in q: os.remove(os.path.join(ROOT, 'scenes/models', q))
json.dump({'glb': '/' + f}, open(os.path.join(HERE, f'{N}-latest.json'), 'w')); print('WROTE', f, os.path.getsize(os.path.join(ROOT, f)))
