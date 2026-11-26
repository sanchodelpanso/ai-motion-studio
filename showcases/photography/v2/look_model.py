"""A generated model checked by eye: imported, framed from three sides in a plain studio, rendered to one PNG.
  Blender -b -P showcases/photography/v2/look_model.py -- <model.glb> <out.png> [yaw degrees]"""
import math, sys, bpy
from mathutils import Vector
args = sys.argv[sys.argv.index("--") + 1:]
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene; sc.render.engine = "CYCLES"; sc.cycles.samples = 24; sc.cycles.device = "GPU"
p = bpy.context.preferences.addons["cycles"].preferences; p.compute_device_type = "METAL"; p.get_devices()
for d in p.devices: d.use = True
bpy.ops.import_scene.gltf(filepath=args[0])
ms = [o for o in bpy.data.objects if o.type == "MESH"]
pts = [o.matrix_world @ Vector(c) for o in ms for c in o.bound_box]
lo = Vector([min(v[i] for v in pts) for i in range(3)]); hi = Vector([max(v[i] for v in pts) for i in range(3)])
print("SIZE", [round(v, 4) for v in (hi - lo)])
# every model to one size, its middle at the origin (models come in metres, centimetres or anything)
k = 1 / max(hi - lo); mid = (lo + hi) / 2
root = bpy.data.objects.new("root", None); sc.collection.objects.link(root)
for o in bpy.data.objects:
    if o.parent is None and o is not root and o.type not in ("CAMERA", "LIGHT"):
        o.parent = root
root.scale = (k, k, k); root.location = -mid * k
bpy.context.view_layer.update()
c = Vector((0, 0, 0)); r = 1.0
w = bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True; w.node_tree.nodes["Background"].inputs["Color"].default_value = (.8, .8, .82, 1)
sun = bpy.data.lights.new("s", "SUN"); sun.energy = 3; so = bpy.data.objects.new("s", sun); sc.collection.objects.link(so); so.rotation_euler = (.7, .2, .8)
cam = bpy.data.cameras.new("c"); co = bpy.data.objects.new("c", cam); sc.collection.objects.link(co); sc.camera = co
sc.render.resolution_x, sc.render.resolution_y = 1200, 400
cam.type = "ORTHO"; cam.ortho_scale = r * 3.2
yaw = math.radians(float(args[2])) if len(args) > 2 else 0
d = Vector((math.sin(yaw + .6), -math.cos(yaw + .6), .45)).normalized()
co.location = c + d * r * 3; co.rotation_euler = (-d).to_track_quat("-Z", "Y").to_euler()
print("FACES", sum(len(o.data.polygons) for o in ms), "mats", [m.name for o in ms for m in o.data.materials])
sc.render.filepath = args[1]; bpy.ops.render.render(write_still=True)
