"""
A generated model looked at from four sides, with its own textures and as clay (shape only), for judging it against
the reference picture. Run headless:

  /Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup --python preview.py -- out/boucle-chair.glb out/boucle-chair-views

Writes tex-<az>.png and clay-<az>.png into the folder: azimuths 35, 125, 215 and 305 degrees, 20 degrees above, so one
of them lands near any three-quarter reference view.
"""
import math
import os
import sys

import bpy
from mathutils import Vector

glb, out = sys.argv[sys.argv.index("--") + 1:][:2]
os.makedirs(out, exist_ok=True)

for o in list(bpy.data.objects):
    bpy.data.objects.remove(o, do_unlink=True)
bpy.ops.wm.obj_import(filepath=glb, forward_axis="NEGATIVE_Z", up_axis="Y") if glb.endswith(".obj") else bpy.ops.import_scene.gltf(filepath=glb)
meshes = [o for o in bpy.context.scene.objects if o.type == "MESH"]

# Stand it on the floor at the origin.
pts = [o.matrix_world @ Vector(c) for o in meshes for c in o.bound_box]
lo = Vector((min(p.x for p in pts), min(p.y for p in pts), min(p.z for p in pts)))
hi = Vector((max(p.x for p in pts), max(p.y for p in pts), max(p.z for p in pts)))
shift = Vector(((lo.x + hi.x) / 2, (lo.y + hi.y) / 2, lo.z))
for o in meshes:
    if o.parent is None:
        o.location -= shift
size = hi - lo
radius = size.length / 2
target = Vector((0, 0, size.z / 2))
print(f"PREVIEW size {size.x:.3f} x {size.y:.3f} x {size.z:.3f}, {sum(len(o.data.polygons) for o in meshes)} faces")

scene = bpy.context.scene
scene.render.engine = "BLENDER_EEVEE"
scene.render.resolution_x = scene.render.resolution_y = 640
scene.render.film_transparent = False
scene.view_settings.view_transform = "AgX"

# Light: one of Blender's own studio HDRIs when present, and a soft key from the front left.
world = bpy.data.worlds.new("preview")
scene.world = world
world.use_nodes = True
nodes, links = world.node_tree.nodes, world.node_tree.links
bg = nodes["Background"]
hdri_dir = os.path.join(os.path.dirname(bpy.app.binary_path), "..", "Resources",
                        f"{bpy.app.version[0]}.{bpy.app.version[1]}", "datafiles", "studiolights", "world")
hdri = next((os.path.join(hdri_dir, n) for n in ("interior.exr", "studio.exr", "courtyard.exr")
             if os.path.exists(os.path.join(hdri_dir, n))), None)
if hdri:
    env = nodes.new("ShaderNodeTexEnvironment")
    env.image = bpy.data.images.load(hdri)
    links.new(env.outputs["Color"], bg.inputs["Color"])
    bg.inputs["Strength"].default_value = 0.8
else:
    bg.inputs["Color"].default_value = (0.6, 0.6, 0.6, 1)
key = bpy.data.objects.new("key", bpy.data.lights.new("key", "AREA"))
key.data.energy, key.data.size = 220 * radius ** 2, radius * 2
key.location = (-radius * 2.5, -radius * 2.5, radius * 3)
key.rotation_euler = (target - key.location).to_track_quat("-Z", "Y").to_euler()
scene.collection.objects.link(key)

# A floor that only catches the shadow.
bpy.ops.mesh.primitive_plane_add(size=radius * 20)
floor = bpy.context.object
fm = bpy.data.materials.new("floor")
fm.use_nodes = True
fm.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (0.75, 0.73, 0.70, 1)
floor.data.materials.append(fm)

cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
cam.data.lens = 50
scene.collection.objects.link(cam)
scene.camera = cam
dist = radius / math.sin(math.atan(18 / cam.data.lens)) * 0.85

clay = bpy.data.materials.new("clay")
clay.use_nodes = True
clay.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (0.32, 0.32, 0.32, 1)
clay.node_tree.nodes["Principled BSDF"].inputs["Roughness"].default_value = 0.6

for az in (35, 125, 215, 305):
    a, e = math.radians(az), math.radians(20)
    cam.location = target + Vector((math.sin(a) * math.cos(e), -math.cos(a) * math.cos(e), math.sin(e))) * dist
    cam.rotation_euler = (target - cam.location).to_track_quat("-Z", "Y").to_euler()
    for kind, override in (("tex", None), ("clay", clay)):
        scene.view_layers[0].material_override = override
        scene.render.filepath = os.path.join(out, f"{kind}-{az:03d}.png")
        bpy.ops.render.render(write_still=True)
print("PREVIEW done", out)
