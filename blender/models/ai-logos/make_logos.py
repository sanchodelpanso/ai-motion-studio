"""
Raised logos (2026-11-19, the creator: "let's make all logos extruded so they cast shades"): every logo SVG of the AI
app board as a small solid in its own colours, one GLB each, for the tiles of scene 1 (parts/block lays it on the
tile's top). Normalised: 1 unit across its longer side, centred, standing from 0 to 1 high (the part gives it its
size and height); a later shape of a logo stands a hair taller than the one under it, so colours never fight.
  /Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup --python blender/models/ai-logos/make_logos.py
→ scenes/models/ai-logo4-<asset id>.glb (a new number whenever they are rebuilt while the app is open: write the files first, then point parts/block at them)
"""
import os, re
import bpy

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..'))
SRC = os.path.join(ROOT, 'scenes', 'assets', 'i-scaled-an-ai-app-to-a-million-users'); OUT = os.path.join(ROOT, 'scenes', 'models')
latest = {}
for f in os.listdir(SRC):
    if not f.endswith('.svg'): continue
    aid = re.sub(r'-[a-z0-9]{6,10}\.svg$', '', f); p = os.path.join(SRC, f)
    if aid not in latest or os.path.getmtime(p) > os.path.getmtime(latest[aid]): latest[aid] = p
done = 0
for aid, path in sorted(latest.items()):
    for o in list(bpy.data.objects): bpy.data.objects.remove(o, do_unlink=True)
    try: bpy.ops.wm.svg_import(filepath=path)
    except Exception:
        try: bpy.ops.import_curve.svg(filepath=path)
        except Exception as e: print('FAILED', aid, e); continue
    curves = [o for o in bpy.data.objects if o.type == 'CURVE']
    if not curves: print('EMPTY', aid); continue
    # a Simple Icons mark carries its brand colour on the <svg> element, which the importer does not read
    head = re.search(r'<svg[^>]*\sfill="#([0-9a-fA-F]{6})"', open(path, encoding='utf8', errors='ignore').read()[:600])
    lin = lambda v: v / 12.92 if v <= .04045 else ((v + .055) / 1.055) ** 2.4
    root = tuple(lin(int(head.group(1)[i:i + 2], 16) / 255) for i in (0, 2, 4)) + (1.0,) if head else None
    meshes = []
    for i, c in enumerate(curves):
        bpy.ops.object.select_all(action='DESELECT'); c.select_set(True); bpy.context.view_layer.objects.active = c
        c.data.extrude = 0; c.data.fill_mode = 'BOTH' if c.data.dimensions == '2D' else c.data.fill_mode
        bpy.ops.object.convert(target='MESH'); m = bpy.context.active_object
        if not m.data.polygons: bpy.data.objects.remove(m, do_unlink=True); continue
        m['order'] = i; meshes.append(m)
    if not meshes: print('NOFACES', aid); continue
    # one size for the whole logo: its bounds over every shape
    xs = [(m.matrix_world @ v.co).x for m in meshes for v in m.data.vertices]; ys = [(m.matrix_world @ v.co).y for m in meshes for v in m.data.vertices]
    cx, cy, s = (min(xs) + max(xs)) / 2, (min(ys) + max(ys)) / 2, 1 / max(max(xs) - min(xs), max(ys) - min(ys), 1e-9)
    for m in meshes:
        bpy.ops.object.select_all(action='DESELECT'); m.select_set(True); bpy.context.view_layer.objects.active = m
        bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
        for v in m.data.vertices: v.co.x = (v.co.x - cx) * s; v.co.y = (v.co.y - cy) * s; v.co.z = 0
        so = m.modifiers.new('solid', 'SOLIDIFY'); so.thickness = 1 + .05 * m['order']; so.offset = 1
        bpy.ops.object.modifier_apply(modifier='solid')
        # a fresh node material per slot, in the logo's colour (the importer's own materials export as white)
        def clay_paint(col):
            mt = bpy.data.materials.new('logo-paint'); mt.use_nodes = True
            b = next(n for n in mt.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
            b.inputs['Base Color'].default_value = col; b.inputs['Roughness'].default_value = .85
            return mt
        if m.data.materials:
            for i, old in enumerate(list(m.data.materials)): m.data.materials[i] = clay_paint(root or (tuple(old.diffuse_color) if old else (.02, .02, .02, 1)))
        else: m.data.materials.append(clay_paint(root or (.02, .02, .02, 1)))
    bpy.ops.object.select_all(action='DESELECT')
    for m in meshes: m.select_set(True)
    bpy.context.view_layer.objects.active = meshes[0]
    if len(meshes) > 1: bpy.ops.object.join()
    j = bpy.context.active_object; j.name = 'ai-logo'
    for f in j.data.polygons: f.use_smooth = False
    bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, f'ai-logo4-{aid}.glb'), use_selection=True, export_yup=True, export_apply=True)
    done += 1; print('LOGO', aid, len(j.data.polygons))
print('made', done, 'of', len(latest))
