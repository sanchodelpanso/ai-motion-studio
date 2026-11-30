"""A toy model looked at before it goes into the diorama: imported, sized to one unit, lit as in a studio and rendered
from a three-quarter view (and from the side with --side), with its size, faces, materials and textures printed.
  Blender -b -P showcases/photography/v3/models/look.py -- <model.glb> <out.png> [yaw degrees] [--side]"""
import math, sys, bpy
from mathutils import Vector
args = sys.argv[sys.argv.index("--") + 1:]
side = "--side" in args; args = [a for a in args if a != "--side"]
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene; sc.render.engine = "CYCLES"; sc.cycles.samples = 48; sc.cycles.device = "GPU"; sc.cycles.use_denoising = True
p = bpy.context.preferences.addons["cycles"].preferences; p.compute_device_type = "METAL"; p.get_devices()
for d in p.devices: d.use = True
bpy.ops.import_scene.gltf(filepath=args[0])
ms = [o for o in bpy.data.objects if o.type == "MESH"]
pts = [o.matrix_world @ Vector(c) for o in ms for c in o.bound_box]
lo = Vector([min(v[i] for v in pts) for i in range(3)]); hi = Vector([max(v[i] for v in pts) for i in range(3)])
print("SIZE", [round(v, 4) for v in (hi - lo)])
k = 1 / max(hi - lo); mid = (lo + hi) / 2
root = bpy.data.objects.new("root", None); sc.collection.objects.link(root)
for o in bpy.data.objects:
    if o.parent is None and o is not root and o.type not in ("CAMERA", "LIGHT"):
        o.parent = root
root.scale = (k, k, k); root.location = -mid * k
bpy.context.view_layer.update()
w = bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True; w.node_tree.nodes["Background"].inputs["Color"].default_value = (.55, .56, .58, 1)
for name, e, rot in (("key", 3.2, (.9, .1, .7)), ("fill", 1.0, (1.0, 0, -2.2))):
    sun = bpy.data.lights.new(name, "SUN"); sun.energy = e; sun.angle = .5
    so = bpy.data.objects.new(name, sun); sc.collection.objects.link(so); so.rotation_euler = rot
floor = bpy.data.meshes.new("floor"); floor.from_pydata([(-9, -9, 0), (9, -9, 0), (9, 9, 0), (-9, 9, 0)], [], [(0, 1, 2, 3)])
fo = bpy.data.objects.new("floor", floor); sc.collection.objects.link(fo); fo.location = (0, 0, -(hi.z - lo.z) * k / 2)
cam = bpy.data.cameras.new("c"); co = bpy.data.objects.new("c", cam); sc.collection.objects.link(co); sc.camera = co
sc.render.resolution_x, sc.render.resolution_y = 1400, 800
cam.lens = 85
yaw = math.radians(float(args[2])) if len(args) > 2 else 0
d = Vector((math.sin(yaw + (.0 if side else .7)), -math.cos(yaw + (.0 if side else .7)), .06 if side else .32)).normalized()
co.location = d * 3.6; co.rotation_euler = (-d).to_track_quat("-Z", "Y").to_euler()
print("FACES", sum(len(o.data.polygons) for o in ms), "objects", len(ms))
for m in {m for o in ms for m in o.data.materials if m}:
    imgs = [(n.image.name, tuple(n.image.size)) for n in m.node_tree.nodes if n.type == "TEX_IMAGE" and n.image]
    print("MAT", m.name, imgs)
sc.render.filepath = args[1]; bpy.ops.render.render(write_still=True)
